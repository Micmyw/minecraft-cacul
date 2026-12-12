import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDownIcon, CopyIcon, ShareIcon } from "@/components/icons";
import type { CatalogSnapshot, PlanStateV1 } from "@/domain/enchanting/types";
import { buildCardContent, cardHeight, cardWidth, renderBuildCard, type CardResult } from "./card-renderer";
import { copyText } from "./clipboard";
import styles from "./build-card.module.css";

type CardAction = "card_copy" | "card_download" | "card_native";

export function BuildCard({ state, result, catalog, url, onAction }: {
  state: PlanStateV1;
  result: CardResult;
  catalog: CatalogSnapshot;
  url: string;
  onAction: (action: CardAction) => void;
}) {
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [manual, setManual] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useMemo(() => buildCardContent(state, result, catalog, name), [state, result, catalog, name]);
  const post = `${card.text}\n${url}`;
  const native = url && typeof navigator !== "undefined" && typeof navigator.share === "function";

  useLayoutEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    renderBuildCard(target, card);
    // A direct visit may open the dialog before the site's fonts have loaded.
    void document.fonts?.ready.then(() => {
      if (active) renderBuildCard(target, card);
    });
    return () => { active = false; };
  }, [card]);

  async function perform(action: CardAction) {
    setFeedback("");
    setManual(false);
    setPending(true);
    try {
      if (action === "card_download") {
        const target = canvas.current;
        if (!target?.getContext("2d")) throw new Error("No image");
        const anchor = document.createElement("a");
        anchor.href = target.toDataURL("image/png");
        if (!anchor.href.startsWith("data:image/png;")) throw new Error("PNG unavailable");
        anchor.download = `anvilpilot-${card.itemId}.png`;
        anchor.click();
        setFeedback("PNG download started.");
      } else if (action === "card_copy") {
        await copyText(post);
        setFeedback("Post and build link copied.");
      } else {
        await navigator.share({ title: card.title, text: card.text, url });
        setFeedback("Post sent to the share sheet.");
      }
      onAction(action);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (action === "card_download") {
        setFeedback("Could not create the image. Try another browser.");
      } else {
        setFeedback("Select the post below and copy it manually.");
        setManual(true);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.editor} data-clarity-mask="true">
      <canvas
        ref={canvas}
        width={cardWidth}
        height={cardHeight(card)}
        role="img"
        aria-label={card.text}
        className={styles.preview}
      />
      <label className={styles.name}>
        <span>Build name <small>(optional)</small></span>
        <input
          type="text"
          autoComplete="off"
          placeholder={card.itemName}
          maxLength={24}
          value={name}
          disabled={pending}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setManual(false);
            setFeedback("");
          }}
        />
      </label>
      <p className={styles.note}>
        {url
          ? "The post includes a link to your plan. Your custom name appears only on the card and in the post."
          : "This plan is too long for a link. You can still download the card."}
      </p>
      <div className={styles.buttons}>
        <button type="button" disabled={pending} onClick={() => void perform("card_download")}>
          <ArrowDownIcon size={17} />Download PNG
        </button>
        {url && (
          <button type="button" disabled={pending} onClick={() => void perform("card_copy")}>
            <CopyIcon size={17} />Copy post
          </button>
        )}
        {native && (
          <button type="button" disabled={pending} onClick={() => void perform("card_native")}>
            <ShareIcon size={17} />Share
          </button>
        )}
      </div>
      <div role="status" className={styles.feedback}>{feedback}</div>
      {manual && (
        <textarea
          readOnly
          aria-label="Post and build link"
          rows={5}
          value={post}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
