import { useMemo, useState } from "react";
import type { CatalogSnapshot, PlanStateV1 } from "@/domain/enchanting/types";
import { buildCardContent, cardHeight, cardWidth, renderBuildCard, type CardResult } from "./card-renderer";
import { SharePanel } from "./share-panel";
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
  const card = useMemo(() => buildCardContent(state, result, catalog, name), [state, result, catalog, name]);
  const headline = card.title + (card.custom ? " (" + card.itemName + ")" : "") + " · " +
    card.total + (card.total === 1 ? " level" : " levels");
  return (
    <SharePanel
      nativeTitle={card.title}
      post={{
        kind: "build", url, title: "My Minecraft anvil build · " + headline,
        text: card.text, shortText: headline + ". Try my Minecraft Java build on AnvilPilot!",
      }}
      media={{
        filename: "anvilpilot-" + card.itemId,
        story: {
          kind: "build", itemId: card.itemId, gear: card.itemName, title: card.title,
          version: card.version, enchantments: card.enchantments, levels: card.total, peak: card.peak, url,
        },
        card(surface) {
          surface.width = cardWidth;
          surface.height = cardHeight(card);
          renderBuildCard(surface, card);
        },
      }}
      onComplete={action => onAction(action === "native" ? "card_native" : action === "copy" ? "card_copy" : "card_download")}
    >
      <label className={styles.name}>
        <span>Build name <small>(optional)</small></span>
        <input type="text" autoComplete="off" placeholder={card.itemName} maxLength={24}
          value={name} onChange={event => setName(event.currentTarget.value)} />
        <small>{url
          ? "Only the image and post show this name."
          : "This plan is too long for a link. You can still save the image."}</small>
      </label>
    </SharePanel>
  );
}
