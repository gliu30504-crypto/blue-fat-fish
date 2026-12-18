import { parseCatalog, type Card, type CatalogItem } from "./catalog.ts";
import { settings, type Settings } from "./compose.ts";

export function hasChanges(card: Card, draft: Settings | undefined) {
  return (
    !!draft && (Object.keys(card.design) as (keyof Settings)[]).some((k) => card.design[k] !== draft[k])
  );
}

/** A portable working copy never inherits redistribution clearance. The rendering
 * and its hash may have changed. Human-readable credits travel in CREDITS.txt. */
export function workingItem(card: Card, index: number, draft?: Settings): CatalogItem {
  if (!Number.isInteger(index) || index < 0 || index >= 128) throw Error("序号超出素材包范围");
  const id = "work-" + String(index + 1).padStart(3, "0");
  const design = settings(draft ?? card.design);
  const title =
    hasChanges(card, draft) && design.caption ? design.caption.replace(/\n/g, " ") : card.title;
  return parseCatalog({
    version: 1,
    items: [
      {
        id,
        file: id + ".png",
        title,
        alt: card.alt,
        kind: card.kind,
        design,
        source: card.source,
        mood: card.mood,
        tags: card.tags,
        rights: { state: "review" },
      },
    ],
  })[0];
}
