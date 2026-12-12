"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownIcon, EditIcon, ResetIcon, SpinnerIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { loadoutPresets } from "@/content/loadout-presets";
import {
  DEFAULT_GAME_VERSION,
  SUPPORTED_GAME_VERSIONS,
  isSupportedGameVersion,
} from "@/data/java/catalog";
import type { SolveResult } from "@/domain/enchanting/types";
import {
  clearSavedPlan,
  createDefaultPlannerDrafts,
  loadSavedPlan,
  savePlan,
  type PlannerDraftsV2,
} from "@/lib/local-storage";
import {
  decodePlanState,
  encodePlanState,
  planStateToSolveRequest,
  type PlanStateV1,
} from "@/lib/share-state";
import {
  createProductAnalyticsParams,
  consumeGuideAttribution,
  isMeaningfulDraftAction,
  productResultEventName,
  trackProductEvent,
  trackSharingEvent,
  type SharingSource,
  withoutGuideAttribution,
  type GuideAttribution,
} from "@/lib/product-analytics";
import type { CatalogSnapshot } from "@/workers/protocol";
import { EnchantmentSolverClient } from "@/workers/worker-client";
import { CalculateButton } from "./calculate-button";
import { getExamplePlan, type ExamplePlan } from "./example-plans";
import { copyText } from "../sharing/clipboard";
import { canPlayRelay } from "../sharing/relay";
import { buildUrl, useSharing } from "../sharing/use-sharing";
import { SharingDialog } from "../sharing/sharing-dialog";
import { InventoryPlanner } from "./inventory-planner";
import { OptimizationMode } from "./optimization-mode";
import { formatStepsForClipboard } from "./planner-format";
import { PlannerTabs, type PlannerMode } from "./planner-tabs";
import { PlanPreview } from "./plan-preview";
import { QuickPlanner } from "./quick-planner";
import { ResultSteps } from "./result-steps";
import { ResultSummary } from "./result-summary";

function attributionForPlan(
  attribution: GuideAttribution | undefined,
  state: PlanStateV1,
): GuideAttribution | undefined {
  if (!attribution?.preset_id) return attribution;
  const preset = loadoutPresets.find((candidate) => candidate.id === attribution.preset_id);
  if (!preset || state.plannerMode !== "quick" || state.targetItemId !== preset.state.targetItemId) return;
  const signature = (enchantments: typeof state.enchantments) =>
    enchantments.map(({ enchantmentId, level }) => `${enchantmentId}:${level}`).sort().join(",");
  return signature(state.enchantments) === signature(preset.state.enchantments) ? attribution : undefined;
}

function replaceDraft(current: PlannerDraftsV2, state: PlanStateV1): PlannerDraftsV2 {
  return state.plannerMode === "quick"
    ? { ...current, plannerMode: "quick", quick: state }
    : { ...current, plannerMode: "inventory", inventory: state };
}

function detachSharedPlan() {
  const { hash, pathname, search } = window.location;
  if (hash.startsWith("#plan=")) {
    window.history.replaceState(null, "", `${pathname}${withoutGuideAttribution(search)}`);
  }
}

export function CalculatorShell() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [drafts, setDrafts] = useState<PlannerDraftsV2>(createDefaultPlannerDrafts);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [replacement, setReplacement] = useState<{ previous: PlanStateV1; current: PlanStateV1 }>();
  const [imported, setImported] = useState<{ previous: PlanStateV1; current: PlanStateV1 }>();
  const [origins, setOrigins] = useState<Partial<Record<PlannerMode, SharingSource>>>({});
  const { active, open, close, restoreSharing } = useSharing();
  const [error, setError] = useState("");
  const clientRef = useRef<EnchantmentSolverClient | null>(null);
  const runIdRef = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const startedModesRef = useRef(new Set<PlannerMode>());
  const attributionRef = useRef<Partial<Record<PlannerMode, GuideAttribution>>>({});
  const state: PlanStateV1 =
    drafts.plannerMode === "quick" ? drafts.quick : drafts.inventory;

  const invalidateCalculation = useCallback(() => {
    runIdRef.current++;
    clientRef.current?.cancelActive();
    setCalculating(false);
    setProgress(0);
    setResult(null);
    setMessage("");
    setError("");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = window.setTimeout(handleLoadFailure, 15_000);

    function dispose() {
      if (signal.aborted) return;
      controller.abort();
      window.clearTimeout(timeout);
      runIdRef.current++;
      clientRef.current?.terminate();
      clientRef.current = null;
    }

    function handleLoadFailure() {
      if (signal.aborted) return;
      dispose();
      setError("Could not load the enchantment catalog. Your saved plans are unchanged.");
    }

    async function initialize() {
      const client = new EnchantmentSolverClient();
      clientRef.current = client;
      const nextCatalog = await client.getCatalog();
      if (signal.aborted) return;
      window.clearTimeout(timeout);
      const saved = loadSavedPlan(nextCatalog) ?? createDefaultPlannerDrafts();
      setDrafts(saved);

      function restoreFromUrl(initial: boolean) {
        const { pathname, search, hash } = window.location;
        const shared = hash.startsWith("#plan=");
        const preview = restoreSharing(hash, nextCatalog);
        if (!initial && !shared && !preview) return;
        const attribution = consumeGuideAttribution(search, document.referrer);
        const cleanSearch = withoutGuideAttribution(search);
        if (cleanSearch !== search) {
          window.history.replaceState(null, "", `${pathname}${cleanSearch}${hash}`);
        }
        if (preview) return;
        if (!shared) {
          attributionRef.current = { [saved.plannerMode]: attribution };
          return;
        }
        const decoded = decodePlanState(hash.slice(6), nextCatalog);
        if (!decoded.ok) {
          setError(decoded.error);
          return;
        }
        if (!initial) invalidateCalculation();
        setOrigins(current => ({ ...current, [decoded.state.plannerMode]: undefined }));
        attributionRef.current = {
          [decoded.state.plannerMode]: attributionForPlan(attribution, decoded.state),
        };
        setDrafts((current) => replaceDraft(current, decoded.state));
      }

      restoreFromUrl(true);
      window.addEventListener("hashchange", () => restoreFromUrl(false), { signal });
      setCatalog(nextCatalog);
    }

    void initialize().catch(handleLoadFailure);
    return dispose;
  }, [invalidateCalculation, loadAttempt, restoreSharing]);

  useEffect(() => {
    if (!catalog) return;
    const saved = savePlan(drafts);
    if (!saved.ok) {
      queueMicrotask(() => setError(saved.error));
    }
  }, [catalog, drafts]);

  const markPlannerStarted = (nextState: PlanStateV1) => {
    if (startedModesRef.current.has(nextState.plannerMode)) return;
    startedModesRef.current.add(nextState.plannerMode);
    trackProductEvent(
      "calculator_start",
      createProductAnalyticsParams(nextState, null, attributionRef.current[nextState.plannerMode]),
    );
  };

  const updateState = (nextState: PlanStateV1) => {
    if (isMeaningfulDraftAction(state, nextState)) {
      markPlannerStarted(nextState);
    }
    detachSharedPlan();
    invalidateCalculation();
    setDrafts((current) => replaceDraft(current, nextState));
  };

  const loadExample = (example: ExamplePlan) => {
    delete attributionRef.current.quick;
    setOrigins(current => ({ ...current, quick: undefined }));
    const nextState = {
      ...example.state,
      gameVersion: state.gameVersion ?? DEFAULT_GAME_VERSION,
      enchantments: example.state.enchantments.map((enchantment) => ({
        ...enchantment,
      })),
    };
    if (state.plannerMode === "quick" && state.enchantments.length) {
      setReplacement({ previous: state, current: nextState });
    }
    markPlannerStarted(nextState);
    updateState(nextState);
    trackProductEvent("example_loaded", {
      ...createProductAnalyticsParams(nextState),
      example_type: example.id,
    });
  };

  const changeMode = (mode: PlannerMode) => {
    if (mode === drafts.plannerMode) return;
    const nextState = mode === "quick" ? drafts.quick : drafts.inventory;
    trackProductEvent(
      "planner_mode_change",
      createProductAnalyticsParams(nextState, null, attributionRef.current[nextState.plannerMode]),
    );
    detachSharedPlan();
    invalidateCalculation();
    setDrafts((current) => ({ ...current, plannerMode: mode }));
  };

  const calculate = async () => {
    if (!clientRef.current) return;
    // A worker message or a scheduled focus change can outlive its input draft.
    const runId = ++runIdRef.current;
    const attribution = attributionRef.current[state.plannerMode];
    if (attribution) markPlannerStarted(state);
    setCalculating(true);
    setProgress(0);
    setMessage("");
    setError("");
    try {
      const nextResult = await clientRef.current.solve(
        planStateToSolveRequest(state),
        (event) => {
          if (runId === runIdRef.current) setProgress(event.progress);
        },
      );
      if (runId !== runIdRef.current) return;
      setResult(nextResult);
      trackProductEvent(
        productResultEventName(nextResult),
        createProductAnalyticsParams(state, nextResult, attribution),
      );
      requestAnimationFrame(() => {
        if (runId !== runIdRef.current) return;
        resultRef.current?.focus({ preventScroll: true });
        const reduceMotion =
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultRef.current?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      });
    } catch (caught) {
      if (runId !== runIdRef.current) return;
      if (!(caught instanceof DOMException && caught.name === "AbortError")) {
        setError(
          caught instanceof Error
            ? caught.message
            : "The calculation stopped unexpectedly. Try again.",
        );
      }
    } finally {
      if (runId === runIdRef.current) setCalculating(false);
    }
  };

  const cancel = () => {
    invalidateCalculation();
    setMessage("Calculation cancelled. Your inputs are unchanged.");
  };

  const copyShareLink = async () => {
    const runId = runIdRef.current;
    setMessage("");
    setError("");
    try {
      const encoded = encodePlanState(state);
      const cleanSearch = withoutGuideAttribution(window.location.search);
      const path = `${window.location.pathname}${cleanSearch}#plan=${encoded}`;
      const url = `${window.location.origin}${path}`;
      await copyText(url);
      if (runId !== runIdRef.current) return;
      window.history.replaceState(null, "", path);
      setMessage("Share link copied.");
      trackProductEvent("share_link", createProductAnalyticsParams(state, result, attributionRef.current[state.plannerMode]));
    } catch (caught) {
      if (runId !== runIdRef.current) return;
      setError(caught instanceof DOMException || !(caught instanceof Error)
        ? "Could not copy the share link. Check clipboard permission and try again."
        : caught.message);
    }
  };

  const copySteps = async () => {
    if (!result || !catalog || result.status === "invalid-input") return;
    const runId = runIdRef.current;
    setMessage("");
    setError("");
    const steps = result.status === "success" ? result.steps : result.blockingSteps;
    const bookIds = state.plannerMode === "inventory" ? state.sacrifices.map((book) => book.id) : [];
    const text = (result.status === "no-legal-plan" ? "Blocked order — do not follow in Survival.\n\n" : "")
      + formatStepsForClipboard(steps, catalog, bookIds);
    try {
      await copyText(text);
      if (runId !== runIdRef.current) return;
      setMessage("Steps copied.");
      trackProductEvent("copy_steps", createProductAnalyticsParams(state, result, attributionRef.current[state.plannerMode]));
    } catch {
      if (runId !== runIdRef.current) return;
      setError("Could not copy the steps. Check clipboard permission and try again.");
    }
  };

  const focusInputs = () => {
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLSelectElement>("#quick-target, #inventory-target");
      target?.focus({ preventScroll: true });
      document.getElementById("calculator")?.scrollIntoView?.({ block: "start" });
    });
  };

  const editAsInventory = () => {
    if (state.plannerMode !== "quick" || !state.enchantments.length) return;
    const { inventory } = drafts;
    if ((inventory.target.itemId || inventory.target.priorWork || inventory.sacrifices.length) &&
        !window.confirm("Replace your current Inventory Plan with these books? Your Quick Plan stays saved.")) return;
    const { target, sacrifices } = planStateToSolveRequest(state);
    const next = {
      ...inventory, target, sacrifices, gameVersion: state.gameVersion, optimizeMode: state.optimizeMode,
    };
    delete attributionRef.current.inventory;
    setOrigins(current => ({ ...current, inventory: current.quick }));
    updateState(next);
    trackProductEvent("planner_mode_change", createProductAnalyticsParams(next));
    markPlannerStarted(next);
    focusInputs();
  };

  const startOver = () => {
    delete attributionRef.current[state.plannerMode];
    setOrigins(current => ({ ...current, [state.plannerMode]: undefined }));
    const empty = createDefaultPlannerDrafts();
    updateState({ ...empty[state.plannerMode], gameVersion: state.gameVersion });
    focusInputs();
  };

  if (!catalog) {
    if (error) {
      return (
        <div className="calculator-loading" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => {
            setError("");
            setLoadAttempt((current) => current + 1);
          }}>Try again</button>
        </div>
      );
    }
    return <div className="calculator-loading" role="status" aria-live="polite">Loading the Java {DEFAULT_GAME_VERSION} catalog…</div>;
  }

  const calculateDisabled = state.plannerMode === "quick"
    ? !state.targetItemId || !state.enchantments.length
    : !state.target.itemId || !state.sacrifices.length || state.sacrifices.some((book) => !book.enchantments.length);
  const shownSteps = result?.status === "success"
    ? result.steps
    : result?.status === "no-legal-plan" ? result.blockingSteps : [];
  const version = state.gameVersion ?? DEFAULT_GAME_VERSION;
  const targetId = state.plannerMode === "quick" ? state.targetItemId : state.target.itemId;
  const gear = catalog.items.find((item) => item.id === targetId);
  const bookCount = state.plannerMode === "quick" ? state.enchantments.length : state.sacrifices.length;
  const source = origins[state.plannerMode] ?? "calculator";
  const playable = canPlayRelay(state, catalog);
  const play = () => {
    const plan = playable ? state : { ...getExamplePlan("fortune_pickaxe").state, gameVersion: version };
    open({ kind: "challenge", plan: { ...plan, optimizeMode: "least-total-levels" }, source: playable ? source : "calculator" });
  };
  const copyHelp = async () => {
    const url = buildUrl(state);
    if (!url) {
      setError("This build is too large for a short link. Try Copy Share Link.");
      return;
    }
    const runId = runIdRef.current;
    setMessage("");
    setError("");
    try {
      const text = `I can't find a Survival order for my ${gear?.name ?? "item"} with ${bookCount} ${bookCount === 1 ? "book" : "books"} in Minecraft Java ${version}. What should I change?\n${url}`;
      await copyText(text);
      if (runId !== runIdRef.current) return;
      setMessage("Help request and build link copied.");
      trackSharingEvent("help_copy", source);
    } catch {
      if (runId === runIdRef.current) setError("Could not copy your request. Check clipboard permission and try again.");
    }
  };
  const actions = (
    <div className="plan-actions">
      <OptimizationMode
        value={state.optimizeMode}
        onChange={(optimizeMode) => {
          updateState({ ...state, optimizeMode });
          if (result) requestAnimationFrame(() => {
            document.querySelector<HTMLInputElement>(".optimization-mode input:checked")?.focus();
          });
        }}
      />
      <CalculateButton
        disabled={calculateDisabled}
        calculating={calculating}
        progress={progress}
        onCalculate={() => void calculate()}
        onCancel={cancel}
      />
      <p className="privacy-note">Calculated privately in your browser</p>
    </div>
  );

  return (
    <>
    <div className="calculator-grid">
      <div className="input-panel">
        <div className="calculator-toolbar">
          <PlannerTabs value={drafts.plannerMode} onChange={changeMode} />
          <div className="java-picker">
            <GearPixel itemId="grass" size={21} />
            <select
              aria-label="Java ruleset"
              id="java-ruleset"
              value={version}
              onChange={(event) => {
                const gameVersion = event.target.value;
                if (isSupportedGameVersion(gameVersion)) updateState({ ...state, gameVersion });
              }}
            >
              {SUPPORTED_GAME_VERSIONS.map((gameVersion) => (
                <option key={gameVersion} value={gameVersion}>Java {gameVersion}</option>
              ))}
            </select>
          </div>
        </div>
        {imported?.current === state && (
          <div className="selection-note example-undo">
            <span role="status">Build loaded.</span>
            <button type="button" onClick={() => {
              updateState(imported.previous);
              setOrigins(current => ({ ...current, [state.plannerMode]: undefined }));
              setImported(undefined);
            }}>
              <ResetIcon size={16} /> Restore previous plan
            </button>
          </div>
        )}
        {replacement?.current === state && !result && !calculating && (
          <div className="selection-note example-undo">
            <span>Loaded a quick build.</span>
            <button type="button" onClick={() => {
              updateState(replacement.previous);
              setReplacement(undefined);
            }}>
              <ResetIcon size={16} /> Restore previous plan
            </button>
          </div>
        )}
        {state.plannerMode === "quick" ? (
          <QuickPlanner
            state={state}
            catalog={catalog}
            onChange={updateState}
            onLoadExample={loadExample}
            onChallenge={play}
          />
        ) : (
          <InventoryPlanner state={state} catalog={catalog} onChange={updateState} />
        )}
        <div className="draft-actions">
          {state.plannerMode === "quick" && !calculateDisabled && (
            <button type="button" onClick={editAsInventory}>
              <EditIcon size={16} /> Edit as Inventory Plan
            </button>
          )}
          <button
            type="button"
            title="Clear both drafts from this browser and keep the current inputs open"
            onClick={() => {
              const cleared = clearSavedPlan();
              if (cleared.ok) {
                detachSharedPlan();
                setError("");
                setMessage("Saved plan cleared. Your current inputs remain open.");
              } else {
                setMessage("");
                setError(cleared.error);
              }
            }}
          >
            <ResetIcon size={16} /> Clear Saved Plan
          </button>
        </div>
        {result && !calculating && actions}
        {!calculateDisabled && !result && !calculating && (
          <button type="button" className="jump-to-plan" onClick={() => {
            resultRef.current?.focus({ preventScroll: true });
            resultRef.current?.scrollIntoView({ block: "start" });
          }}>
            Review {bookCount} {bookCount === 1 ? "book" : "books"}
            <ArrowDownIcon size={17} />
          </button>
        )}
      </div>

      <div
        className={`result-panel${result && !calculating ? " has-result" : ""}`}
        aria-busy={calculating}
        ref={resultRef}
        tabIndex={-1}
      >
        <div className="result-panel-header">
          {result && gear && !calculating
            ? <h2><GearPixel itemId={gear.id} size={30} /> {gear.name}</h2>
            : <h2><GearPixel itemId="anvil" size={28} /> Anvil order</h2>}
          {result && !calculating && (
            <button type="button" className="edit-inputs" onClick={focusInputs}><EditIcon size={15} /> Edit plan</button>
          )}
        </div>
        {error && <div className="inline-alert" role="alert">{error}</div>}
        {message && <div className="inline-message" role="status">{message}</div>}
        {calculating ? (
          <div className="calculating-state">
            <SpinnerIcon size={38} />
            <h3>Searching valid anvil orders…</h3>
          </div>
        ) : result ? (
          <>
            <ResultSummary
              result={result}
              optimizeMode={state.optimizeMode}
              onCopyLink={() => void copyShareLink()}
              onCopySteps={() => void copySteps()}
              onStartOver={startOver}
              onCard={result.status === "success" ? () => open({
                kind: "card", plan: state, result, url: buildUrl(state), source,
              }) : undefined}
              onChallenge={playable ? play : undefined}
              onHelp={() => void copyHelp()}
            />
            {shownSteps.length > 0 && (
              <ResultSteps
                steps={shownSteps}
                catalog={catalog}
                diagnostic={result.status === "no-legal-plan"}
                bookIds={state.plannerMode === "inventory" ? state.sacrifices.map((book) => book.id) : []}
              />
            )}
          </>
        ) : (
          <PlanPreview state={state} catalog={catalog} />
        )}
        {(!result || calculating) && actions}
      </div>
    </div>
    {active && (
      <SharingDialog
        key={active.key}
        view={active.view}
        catalog={catalog}
        onClose={close}
        onOpen={open}
        onUse={(plan, solution, origin) => {
          close();
          delete attributionRef.current[plan.plannerMode];
          setImported({ previous: drafts[plan.plannerMode], current: plan });
          setOrigins(current => ({ ...current, [plan.plannerMode]: origin }));
          setReplacement(undefined);
          updateState(plan);
          markPlannerStarted(plan);
          if (solution) setResult(solution);
          focusInputs();
        }}
      />
    )}
    </>
  );
}
