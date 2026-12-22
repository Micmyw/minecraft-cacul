import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDownIcon, CopyIcon, ExpandIcon, ShareIcon } from "@/components/icons";
import { trackSocialShare } from "@/lib/product-analytics";
import { copyText } from "./clipboard";
import { canSharePng, downloadPng, pngFile, type ShareMedia } from "./share-media";
import { SocialIcon } from "./social-icon";
import { renderStory } from "./story-poster";
import { prepareSocialPost, socialLink, type SocialPost, type SocialTarget } from "./social-targets";
import styles from "./share-panel.module.css";

const destinations = {
  discord: ["Discord", "#9da7ff"], whatsapp: ["WhatsApp", "#66e49a"],
  reddit: ["Reddit", "#ff875a"], x: ["X", "#f6f5ff"],
  instagram: ["Instagram", "#ff8eb5"], tiktok: ["TikTok", "#74f5e7"],
  telegram: ["Telegram", "#77ccff"], facebook: ["Facebook", "#76adff"],
  messenger: ["Messenger", "#ba99ff"], bluesky: ["Bluesky", "#67b8ff"],
  threads: ["Threads", "#f7f4ff"], line: ["LINE", "#73e46f"],
  wechat: ["WeChat", "#86eb87"], weibo: ["Weibo", "#ff886e"],
} satisfies Record<SocialTarget, [string, string]>;

const platforms = Object.keys(destinations) as SocialTarget[];
const firstRow = platforms.slice(0, 4);
type Completion = "copy" | "native" | "save_card";
type Feedback = { message: string; manual?: string; error?: boolean; forPost: string; image?: boolean; fallback?: SocialTarget };

function FormatIcon({ story = false }: { story?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" width={18} height={18} fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
    {story ? <><rect x="4.5" y="1.5" width="11" height="17" rx="2" /><path d="M8 15.5h4" /></> :
      <><rect x="1.5" y="3.5" width="17" height="13" rx="2" /><path d="M2 14l5-5 4 4 3-3 4 4" /></>}
  </svg>;
}

function TargetButton({ target, disabled, onClick, story, active }: {
  target: SocialTarget; disabled: boolean; onClick: () => void; story: boolean; active: boolean;
}) {
  const [label, color] = destinations[target];
  const paste = ["discord", "wechat", "messenger", "instagram", "tiktok"].includes(target);
  const hint = story ? "Prepare a story for " : paste ? "Copy a post for " : "Open ";
  return (
    <button type="button" disabled={disabled} title={hint + label} onClick={onClick}
      style={{ "--brand": color } as CSSProperties} data-active={active}>
      <span className={styles.mark}><SocialIcon target={target} size={24} /></span>
      {label}
    </button>
  );
}

export function SharePanel({ post, media, children, onComplete, nativeTitle }: {
  post: SocialPost;
  media?: ShareMedia;
  nativeTitle?: string;
  children?: ReactNode;
  onComplete?: (action: Completion) => void;
}) {
  const { kind, url, text, title } = post;
  const challenge = kind === "challenge";
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState(kind === "build");
  const [zoomed, setZoomed] = useState(false);
  const [story, setStory] = useState(false);
  const [destination, setDestination] = useState<SocialTarget>();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Feedback>();
  const response = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const feedback = notice?.forPost === text ? notice : undefined;
  const message = text + "\n" + url;
  const native = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const copyImage = typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function" &&
    (typeof ClipboardItem.supports !== "function" || ClipboardItem.supports("image/png"));

  useLayoutEffect(() => {
    const surface = canvas.current;
    if (!surface || !media) return;
    let active = true;
    const paint = () => {
      if (!active) return;
      try {
        if (!surface.getContext("2d")) throw new Error("Canvas unavailable");
        if (story) {
          const link = destination ? socialLink(url, destination) : url;
          const scannable = renderStory(surface, { ...media.story, url: link });
          surface.dataset.result = scannable ? "ready" : "no-code";
        } else {
          media.card?.(surface);
          surface.dataset.result = "ready";
        }
      } catch {
        surface.dataset.result = "unavailable";
      }
    };
    paint();
    if (document.fonts?.status === "loading") void document.fonts.ready.then(paint);
    return () => { active = false; };
  }, [media, story, destination, preview, url]);

  useLayoutEffect(() => {
    if (feedback) response.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  }, [feedback]);

  function inform(message: string, options?: Partial<Feedback>) {
    setNotice({ message, forPost: text, ...options });
  }

  async function shareText(action: "copy" | "copy_link" | "native", target?: SocialTarget, value = message) {
    const image = !!target && target === destination;
    setPending(true);
    setNotice(undefined);
    try {
      if (action === "native") {
        await navigator.share({ title: nativeTitle ?? title, text, url });
        inform("Opened the share sheet.");
      } else {
        await copyText(value);
        inform(target ? "Copied. Paste the post into " + destinations[target][0] + "." :
          action === "copy_link" ? "Link copied." : challenge ? "Score and challenge link copied." :
          kind === "table" ? "Post and setup link copied." : "Post and build link copied.", { image });
      }
      trackSocialShare(kind, target ?? (action === "native" ? "system" : "clipboard"), action);
      if (action !== "copy_link") onComplete?.(action);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      inform(challenge ? "Select the invitation below and copy it manually." :
        "Select the text below and copy it manually.", { manual: value, error: true, image });
    } finally {
      setPending(false);
    }
  }

  async function shareImage(action: "download" | "copy_image" | "native_image") {
    if (!media) return;
    const image = preview;
    setPending(true);
    setNotice(undefined);
    try {
      const file = pngFile(media, canvas.current, story);
      if (action === "download") {
        downloadPng(file);
        inform(story ? "Story download started." : challenge ?
          "Download started. Friends can scan the QR code to play." : "PNG download started.", { image });
        trackSocialShare(kind, destination ?? "download", story ? "save_story" : "save_card");
        if (!story) onComplete?.("save_card");
      } else if (action === "copy_image") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
        inform("Image copied. Paste it into a chat or post.", { image });
        trackSocialShare(kind, destination ?? "clipboard", action);
      } else {
        if (!navigator.canShare({ files: [file] })) throw new Error("Unsupported file");
        await navigator.share({ files: [file] });
        inform("Opened the image share sheet.", { image });
        trackSocialShare(kind, destination ?? "system", action);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      inform(action === "download" ? "Could not create the image. Try another browser." :
        "Your browser blocked the image. Save it and attach it manually.", { error: true, image });
    } finally {
      setPending(false);
    }
  }

  function selectFormat(vertical: boolean, target?: SocialTarget) {
    setZoomed(false);
    setPreview(true);
    setDestination(target);
    setStory(vertical);
    setNotice(undefined);
    if (target || !preview) requestAnimationFrame(() => {
      artwork.current?.focus({ preventScroll: true });
      artwork.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
    });
  }

  function choose(target: SocialTarget) {
    const prepared = prepareSocialPost(post, target);
    if (!prepared.message) {
      inform("This link can’t be shared here. Try copying the post.", { error: true });
      return;
    }
    if (media && (target === "instagram" || target === "tiktok")) {
      selectFormat(true, target);
      return;
    }
    setDestination(undefined);
    if (!prepared.href) {
      void shareText("copy", target, prepared.message);
      return;
    }
    // Keep the post out of outbound-link analytics and only leave the site
    // on a deliberate button press. A blocked window may also return null.
    try {
      window.open(prepared.href, "_blank", "noopener,noreferrer");
      trackSocialShare(kind, target, "open");
      inform(destinations[target][0] + " didn’t open?", { fallback: target });
    } catch {
      inform("Copy the text below and paste it into " + destinations[target][0] + ".", { manual: prepared.message, error: true });
    }
  }

  const download = (
    <button type="button" disabled={pending} aria-label={!story && !challenge ? "Download PNG" : undefined} onClick={() => void shareImage("download")}>
      <ArrowDownIcon size={17} />{story ? "Save story" : challenge ? "Save QR card" : <span>Download<span className={styles.full}> PNG</span></span>}
    </button>
  );
  const caption = destination && prepareSocialPost(post, destination).message;
  const fallback = feedback?.fallback;
  const status = (
    <div className={styles.status} ref={response} role="status" data-error={feedback?.error}>
      {feedback?.message}
      {fallback && <button type="button" onClick={() => void shareText("copy", fallback, prepareSocialPost(post, fallback).message)}>
        Copy for {destinations[fallback][0]}
      </button>}
      {feedback?.manual && <textarea readOnly rows={4}
        aria-label={challenge ? "Challenge invitation" : kind === "build" ? "Post and build link" : "Share text"} value={feedback.manual}
        onFocus={event => event.currentTarget.select()} />}
    </div>
  );

  return (
    <div data-clarity-mask="true" data-kind={kind} className={styles.panel}>
      {media && preview && (
        <div className={styles.artwork} ref={artwork} tabIndex={-1} data-story={story}>
          {media.card && <div className={styles.formats} role="group" aria-label="Image format">
            <button type="button" aria-pressed={!story} disabled={pending} onClick={() => selectFormat(false)}>
              <FormatIcon /> {challenge ? "QR card" : "Card"}
            </button>
            <button type="button" aria-pressed={story} disabled={pending} onClick={() => selectFormat(true, destination)}>
              <FormatIcon story /> Story <small>9:16</small>
            </button>
          </div>}
          <div className={styles.surface} data-zoomed={zoomed}>
            <canvas ref={canvas} role="img" aria-label={text} />
            {story && <button className={styles.zoom} type="button" aria-pressed={zoomed}
              aria-label={zoomed ? "Shrink story" : "Enlarge story"} onClick={() => setZoomed(!zoomed)}>
              <span>{zoomed ? "−" : <ExpandIcon size={20} />}</span>
            </button>}
            {url && <span className={styles.noCode}>Too long for a QR code. Include the link with your image.</span>}
            <span className={styles.unavailable}>Image unavailable in this browser.</span>
          </div>
          {destination && <div className={styles.instructions}>
            Save the story for {destinations[destination][0]}. Copy the caption to add your link.
          </div>}
          <div className={styles.actions}>
            {download}
            {caption && <button type="button" disabled={pending}
              onClick={() => void shareText("copy", destination, caption)}><CopyIcon size={16} />Copy caption</button>}
            {!caption && copyImage && <button type="button" disabled={pending}
              aria-label="Copy image" onClick={() => void shareImage("copy_image")}><CopyIcon size={16} />Copy image</button>}
            {canSharePng() && <button type="button" disabled={pending}
              aria-label="Share image" onClick={() => void shareImage("native_image")}><ShareIcon size={16} />Share image</button>}
          </div>
          {feedback?.image && status}
        </div>
      )}
      <div className={styles.controls}>
        {children}
        {url && <>
          <div className={styles.choices}>
            {!challenge && <strong>Share to</strong>}
            <div className={styles.targets} data-expanded={expanded} role="group" aria-label="Share to a platform">
              {firstRow.map(target => <TargetButton key={target} target={target} disabled={pending}
                onClick={() => choose(target)} story={false} active={false} />)}
              <button type="button" aria-expanded={expanded} aria-label={expanded ? "Fewer platforms" : "More platforms"}
                onClick={() => {
                  setNotice(undefined);
                  setExpanded(!expanded);
                }}>
                <span className={styles.mark}><svg width="26" height="24" viewBox="0 0 26 24" fill="currentColor" aria-hidden="true">
                  <path d={expanded ? "M4 11h18v3H4z" : "M2 10h5v5H2zM11 10h5v5h-5zM20 10h5v5h-5z"} />
                </svg></span>
                {expanded ? "Less" : "More"}
              </button>
              {expanded && platforms.slice(firstRow.length).map(target => (
                <TargetButton key={target} target={target} disabled={pending} onClick={() => choose(target)}
                  story={!!media && (target === "instagram" || target === "tiktok")} active={target === destination} />
              ))}
            </div>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={pending} onClick={() => void shareText("copy")}>
              <CopyIcon size={17} />{challenge ? "Copy challenge" : "Copy post"}
            </button>
            {kind === "build" && <button type="button" disabled={pending} onClick={() => void shareText("copy_link", undefined, url)}>
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 6l2-2a3 3 0 014 4l-4 4a3 3 0 01-4 0M8 14l-2 2a3 3 0 01-4-4l4-4a3 3 0 014 0M7 13l6-6" />
              </svg>Copy link
            </button>}
            {challenge && media && !preview && download}
            {native && <button type="button" disabled={pending} onClick={() => void shareText("native")}>
              <ShareIcon size={17} />Share
            </button>}
          </div>
        </>}
        {kind !== "build" && media && <button type="button" className={styles.toggle} aria-expanded={preview}
          onClick={() => {
            if (!preview) return selectFormat(true);
            setPreview(false);
            setStory(false);
            setDestination(undefined);
            setNotice(undefined);
          }}>
          <FormatIcon story />{preview ? "Hide preview" : "Make a story · 9:16"}
        </button>}
        {!feedback?.image && status}
      </div>
    </div>
  );
}
