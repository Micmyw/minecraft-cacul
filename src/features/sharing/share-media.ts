import type { StoryContent } from "./story-poster";

export type ShareMedia = {
  filename: string;
  story: StoryContent;
  card?: (canvas: HTMLCanvasElement) => void;
};

export function canSharePng() {
  if (typeof navigator === "undefined" || !navigator.share || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([], "card.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

// Some phones lose transient user activation during canvas.toBlob. Encode only
// on demand, before opening the system sheet or requesting clipboard access.
export function pngFile(media: ShareMedia, preview: HTMLCanvasElement | null, story: boolean) {
  const canvas = preview ?? document.createElement("canvas");
  if (!preview) {
    if (story || !media.card) throw new Error("No image");
    media.card(canvas);
  }
  if (canvas.dataset.result === "unavailable" || !canvas.getContext("2d")) throw new Error("Canvas unavailable");
  const data = canvas.toDataURL("image/png");
  if (!data.startsWith("data:image/png;base64,")) throw new Error("PNG unavailable");
  const binary = atob(data.slice(data.indexOf(",") + 1));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new File([bytes], media.filename + (story ? "-story" : "") + ".png", { type: "image/png" });
}

export function downloadPng(file: File) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(file);
  try {
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}
