"use client";

import { useEffect, useRef, useState } from "react";
import { EmptyIcon, ResetIcon, SpinnerIcon } from "@/components/icons";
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
  withoutGuideAttribution,
  type GuideAttribution,
} from "@/lib/product-analytics";
import type { CatalogSnapshot } from "@/workers/protocol";
import { EnchantmentSolverClient } from "@/workers/worker-client";
import { CalculateButton } from "./calculate-button";
import type { ExamplePlan } from "./example-plans";
import { InventoryPlanner } from "./inventory-planner";
import { OptimizationMode } from "./optimization-mode";
import { formatStepsForClipboard } from "./planner-format";
import { PlannerTabs, type PlannerMode } from "./planner-tabs";
import { QuickPlanner } from "./quick-planner";
import { ResultSteps } from "./result-steps";
import { ResultSummary } from "./result-summary";

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Clipboard access is unavailable.");
}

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

export function CalculatorShell() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [drafts, setDrafts] = useState<PlannerDraftsV2>(createDefaultPlannerDrafts);
  const [hydrated, setHydrated] = useState(false);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const clientRef = useRef<EnchantmentSolverClient | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const startedModesRef = useRef(new Set<PlannerMode>());
  const attributionRef = useRef<Partial<Record<PlannerMode, GuideAttribution>>>({});
  const state: PlanStateV1 =
    drafts.plannerMode === "quick" ? drafts.quick : drafts.inventory;

  useEffect(() => {
    const client = new EnchantmentSolverClient();
    clientRef.current = client;
    let disposed = false;
    void client.getCatalog().then((nextCatalog) => {
      if (disposed) return;
      setCatalog(nextCatalog);
      const restoreHash = () => {
        const attribution = consumeGuideAttribution(window.location.search, document.referrer);
        const cleanSearch = withoutGuideAttribution(window.location.search);
        if (cleanSearch !== window.location.search) {
          window.history.replaceState(null, "", `${window.location.pathname}${cleanSearch}${window.location.hash}`);
        }
        const encoded = window.location.hash.startsWith("#plan=")
          ? window.location.hash.slice(6)
          : null;
        if (encoded) {
          const decoded = decodePlanState(encoded, nextCatalog);
          if (decoded.ok) {
            attributionRef.current = {
              [decoded.state.plannerMode]: attributionForPlan(attribution, decoded.state),
            };
            const existing =
              loadSavedPlan(nextCatalog) ?? createDefaultPlannerDrafts();
            setDrafts(
              decoded.state.plannerMode === "quick"
                ? { ...existing, plannerMode: "quick", quick: decoded.state }
                : { ...existing, plannerMode: "inventory", inventory: decoded.state },
            );
            setError("");
          } else {
            attributionRef.current = {};
            setDrafts(createDefaultPlannerDrafts());
            setError(decoded.error);
          }
        } else {
          const restored = loadSavedPlan(nextCatalog) ?? createDefaultPlannerDrafts();
          attributionRef.current = { [restored.plannerMode]: attribution };
          setDrafts(restored);
        }
        setResult(null);
        setHydrated(true);
      };
      restoreHash();
      window.addEventListener("hashchange", restoreHash);
      (client as EnchantmentSolverClient & { removeHashListener?: () => void }).removeHashListener = () =>
        window.removeEventListener("hashchange", restoreHash);
    });
    return () => {
      disposed = true;
      (client as EnchantmentSolverClient & { removeHashListener?: () => void }).removeHashListener?.();
      client.terminate();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const saved = savePlan(drafts);
    if (!saved.ok) {
      queueMicrotask(() => setError(saved.error));
    }
  }, [drafts, hydrated]);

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
    clientRef.current?.cancelActive();
    setCalculating(false);
    setProgress(0);
    setResult(null);
    setMessage("");
    setError("");
    setDrafts((current) =>
      nextState.plannerMode === "quick"
        ? { ...current, plannerMode: "quick", quick: nextState }
        : { ...current, plannerMode: "inventory", inventory: nextState },
    );
  };

  const loadExample = (example: ExamplePlan) => {
    delete attributionRef.current.quick;
    const nextState = {
      ...example.state,
      gameVersion: state.gameVersion ?? DEFAULT_GAME_VERSION,
      enchantments: example.state.enchantments.map((enchantment) => ({
        ...enchantment,
      })),
    };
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
    clientRef.current?.cancelActive();
    setCalculating(false);
    setProgress(0);
    setResult(null);
    setError("");
    setDrafts((current) => ({ ...current, plannerMode: mode }));
  };

  const calculate = async () => {
    if (!clientRef.current) return;
    const attribution = attributionRef.current[state.plannerMode];
    if (attribution) markPlannerStarted(state);
    setCalculating(true);
    setProgress(0);
    setMessage("");
    setError("");
    try {
      const nextResult = await clientRef.current.solve(
        planStateToSolveRequest(state),
        (event) => setProgress(event.progress),
      );
      setResult(nextResult);
      trackProductEvent(
        productResultEventName(nextResult),
        createProductAnalyticsParams(state, nextResult, attribution),
      );
      requestAnimationFrame(() => {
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
      if (!(caught instanceof DOMException && caught.name === "AbortError")) {
        setError(
          caught instanceof Error
            ? caught.message
            : "The calculation stopped unexpectedly. Try again.",
        );
      }
    } finally {
      setCalculating(false);
    }
  };

  const cancel = () => {
    clientRef.current?.cancelActive();
    setCalculating(false);
    setError("");
    setMessage("Calculation cancelled. Your inputs are unchanged.");
  };

  const copyShareLink = async () => {
    setMessage("");
    setError("");
    try {
      const encoded = encodePlanState(state);
      const cleanSearch = withoutGuideAttribution(window.location.search);
      const path = `${window.location.pathname}${cleanSearch}#plan=${encoded}`;
      const url = `${window.location.origin}${path}`;
      window.history.replaceState(null, "", path);
      await copyText(url);
      setMessage("Share link copied.");
      trackProductEvent("share_link", createProductAnalyticsParams(state, result, attributionRef.current[state.plannerMode]));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not copy the share link.");
    }
  };

  const copySteps = async () => {
    if (!result || !catalog || result.status === "invalid-input") return;
    setMessage("");
    setError("");
    const steps = result.status === "success" ? result.steps : result.blockingSteps;
    const text = formatStepsForClipboard(steps, catalog);
    try {
      await copyText(text);
      setMessage("Steps copied.");
      trackProductEvent("copy_steps", createProductAnalyticsParams(state, result, attributionRef.current[state.plannerMode]));
    } catch {
      setError("Could not copy the steps. Check clipboard permission and try again.");
    }
  };

  const startOver = () => {
    delete attributionRef.current[state.plannerMode];
    const empty = createDefaultPlannerDrafts();
    updateState(
      drafts.plannerMode === "quick" ? empty.quick : empty.inventory,
    );
    window.history.replaceState(null, "", `${window.location.pathname}${withoutGuideAttribution(window.location.search)}`);
    setMessage("Started a new plan.");
  };

  if (!catalog) {
    return <div className="calculator-loading" role="status" aria-live="polite">Loading the Java {DEFAULT_GAME_VERSION} catalog…</div>;
  }

  const calculateDisabled =
    state.plannerMode === "quick"
      ? !state.targetItemId || state.enchantments.length === 0
      : !state.target.itemId || state.sacrifices.length === 0;
  const showGoalAndReview = state.plannerMode === "quick" || (
    Boolean(state.target.itemId) &&
    state.sacrifices.length > 0 &&
    state.sacrifices.every((ingredient) => ingredient.enchantments.length > 0)
  );
  const shownSteps =
    result?.status === "success"
      ? result.steps
      : result?.status === "no-legal-plan"
        ? result.blockingSteps
        : [];

  return (
    <div className="calculator-shell">
      <div className="calculator-toolbar">
        <PlannerTabs value={drafts.plannerMode} onChange={changeMode} />
        <button
          type="button"
          className="text-button"
          onClick={() => {
            const cleared = clearSavedPlan();
            if (cleared.ok) {
              setError("");
              setMessage("Saved plan cleared. Your current inputs remain open.");
            } else {
              setMessage("");
              setError(cleared.error);
            }
          }}
        >
          <ResetIcon size={16} />
          Clear Saved Plan
        </button>
      </div>
      <div className="calculator-grid">
        <div className="input-panel">
          <div className="form-section">
            <label className="field-label" htmlFor="java-ruleset">Java ruleset</label>
            <select
              id="java-ruleset"
              value={state.gameVersion ?? DEFAULT_GAME_VERSION}
              onChange={(event) => {
                const gameVersion = event.target.value;
                if (!isSupportedGameVersion(gameVersion)) return;
                updateState({ ...state, gameVersion });
                window.history.replaceState(null, "", `${window.location.pathname}${withoutGuideAttribution(window.location.search)}`);
              }}
            >
              {SUPPORTED_GAME_VERSIONS.map((gameVersion) => (
                <option key={gameVersion} value={gameVersion}>Java {gameVersion}</option>
              ))}
            </select>
            <p className="field-hint">The selected version applies to this plan. Restored plans keep their original ruleset.</p>
          </div>
          {state.plannerMode === "quick" ? (
            <QuickPlanner
              state={state}
              catalog={catalog}
              onChange={updateState}
              onLoadExample={loadExample}
            />
          ) : (
            <InventoryPlanner state={state} catalog={catalog} onChange={updateState} />
          )}
          {showGoalAndReview && (
            <>
              <div className="form-section optimization-section">
                <div className="section-heading"><span>{state.plannerMode === "quick" ? "03" : "05"}</span><div><h3>Choose optimization goal</h3><p>Both modes use stable tie-breakers, so the same plan returns the same order.</p></div></div>
                <OptimizationMode
                  value={state.optimizeMode}
                  onChange={(optimizeMode) => updateState({ ...state, optimizeMode } as PlanStateV1)}
                />
              </div>
              {state.plannerMode === "inventory" && (
                <div className="review-stage">
                  <span>06</span>
                  <div><strong>Review and calculate</strong><small>{state.sacrifices.length} of 32 materials entered</small></div>
                </div>
              )}
              <CalculateButton
                disabled={calculateDisabled}
                calculating={calculating}
                progress={progress}
                onCalculate={() => void calculate()}
                onCancel={cancel}
              />
              <p className="privacy-note">Calculation stays in this browser. No plan is sent to a server.</p>
            </>
          )}
        </div>

        <div
          className="result-panel"
          aria-busy={calculating}
          ref={resultRef}
          tabIndex={-1}
        >
          <div className="result-panel-header">
            <span>ANVIL WORK ORDER / JAVA {state.gameVersion ?? DEFAULT_GAME_VERSION}</span>
            <h2>Calculation results</h2>
          </div>
          {error && <div className="inline-alert" role="alert">{error}</div>}
          {message && <div className="inline-message" role="status">{message}</div>}
          {calculating ? (
            <div className="calculating-state" role="status" aria-live="polite">
              <span className="anvil-pulse" aria-hidden="true"><SpinnerIcon size={34} /></span>
              <h3>Searching valid anvil orders…</h3>
              <p>Checking compatibility, level cost, and prior-work penalties in your browser.</p>
            </div>
          ) : result ? (
            <>
              <ResultSummary
                result={result}
                optimizeMode={state.optimizeMode}
                onCopyLink={() => void copyShareLink()}
                onCopySteps={() => void copySteps()}
                onStartOver={startOver}
              />
              {shownSteps.length > 0 && <ResultSteps steps={shownSteps} catalog={catalog} />}
            </>
          ) : (
            <div className="empty-result">
              <span className="empty-result-icon" aria-hidden="true"><EmptyIcon size={72} /></span>
              <h3>Your steps will appear here</h3>
              <p>
                {state.plannerMode === "quick"
                  ? "Choose an item and its target enchantments, then calculate a slot-by-slot work order."
                  : "Enter the target gear and books you actually have, then calculate a slot-by-slot work order."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
