"use client";

import { useEffect, useRef, useState } from "react";

type Kind = "ask" | "tree";

/**
 * NGL-style Instagram Story sharing:
 *  1. we copy the person's link,
 *  2. we hand the 9:16 story image to the phone's share sheet (pick Instagram → Story),
 *  3. they add Instagram's Link sticker and paste.
 * Websites can't add the link sticker themselves (Instagram doesn't allow it), so step 3 is manual.
 */
export default function StoryShare({
  slug,
  name,
  kind,
  count = 0,
  label,
  className = "btn-primary",
  open: controlledOpen,
  onClose,
}: {
  slug: string;
  name: string;
  kind: Kind;
  count?: number;
  label?: string;
  className?: string;
  open?: boolean;
  onClose?: () => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const [file, setFile] = useState<File | null>(null);
  const [imgReady, setImgReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [inInstagram, setInInstagram] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/${kind === "tree" ? "tree" : "to"}/${slug}`;
  const prettyLink = link.replace(/^https?:\/\//, "");
  const imgUrl = `/api/story/${slug}?type=${kind}&v=${count}`;
  const fileName = `unsent-letters-${slug}.png`;

  const close = () => {
    setInternalOpen(false);
    onClose?.();
  };

  useEffect(() => {
    setInInstagram(/Instagram|FBAN|FBAV/i.test(navigator.userAgent));
  }, []);

  // Prepare the image as soon as the panel opens, so tapping "Share" opens the share sheet instantly
  // (phones block the share sheet if we wait for a download after the tap).
  useEffect(() => {
    if (!open) return;
    setShared(false);
    closeRef.current?.focus();
    let cancelled = false;
    fetch(imgUrl)
      .then((r) => r.blob())
      .then((blob) => {
        if (cancelled) return;
        const f = new File([blob], fileName, { type: "image/png" });
        setFile(f);
        setCanShareFiles(typeof navigator.canShare === "function" && navigator.canShare({ files: [f] }));
      })
      .catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, imgUrl]);

  const copyLink = () => {
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).then(done, () => fallbackCopy() && done());
    } else if (fallbackCopy()) done();
  };

  const fallbackCopy = () => {
    const ta = document.createElement("textarea");
    ta.value = link;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  };

  const saveImage = () => {
    const a = document.createElement("a");
    a.href = file ? URL.createObjectURL(file) : imgUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const shareToStory = () => {
    copyLink(); // copied first, so it's ready to paste into the Link sticker
    if (file && canShareFiles) {
      navigator.share({ files: [file] }).then(
        () => setShared(true),
        () => {
          /* user closed the share sheet */
        },
      );
    } else {
      saveImage();
      setShared(true);
    }
  };

  return (
    <>
      {controlledOpen === undefined && (
        <button type="button" onClick={() => setInternalOpen(true)} className={className}>
          {label ?? "Share on IG Story"}
        </button>
      )}

      {open && (
        <div
          className="fade-in fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-forest-night/75 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Share on your Instagram story"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div className="rise relative my-auto w-full max-w-md rounded-[28px] bg-cream p-5 text-ink shadow-card sm:p-6">
            <button
              ref={closeRef}
              onClick={close}
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-xl text-forest hover:bg-forest/10"
              aria-label="Close"
            >
              ×
            </button>
            <p className="eyebrow">Share on your story</p>
            <h2 className="mt-1 pr-8 font-serif text-2xl font-semibold italic text-forest">
              {kind === "ask" ? `Get letters for ${name.split(" ")[0]}` : `Show off ${name.split(" ")[0]}'s tree`}
            </h2>

            <div className="mt-4 flex gap-4">
              <div className="relative aspect-[9/16] w-28 shrink-0 overflow-hidden rounded-2xl bg-forest shadow-card sm:w-32">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgUrl} alt="Your story image" className={`h-full w-full object-cover transition-opacity ${imgReady ? "opacity-100" : "opacity-0"}`} onLoad={() => setImgReady(true)} />
                {!imgReady && <div className="absolute inset-0 grid place-items-center font-sans text-xs text-cream/70">Making it…</div>}
              </div>
              <ol className="space-y-2.5 font-sans text-sm text-ink/80">
                <li>
                  <strong className="text-forest">1.</strong> Tap <strong>Share to Story</strong>. We&apos;ll copy your link too.
                </li>
                <li>
                  <strong className="text-forest">2.</strong> Pick <strong>Instagram → Story</strong>. (Or open Instagram and add the saved image.)
                </li>
                <li>
                  <strong className="text-forest">3.</strong> Tap the <strong>sticker</strong> icon → <strong>LINK</strong> → paste, and place it on “tap the link here”.
                </li>
              </ol>
            </div>

            {inInstagram && (
              <p className="mt-4 rounded-2xl bg-gold/15 px-4 py-3 font-sans text-xs text-ink/80">
                You&apos;re inside Instagram&apos;s browser, which can&apos;t share images. Tap <strong>⋯</strong> at the top and choose <strong>Open in browser</strong>, then try again.
              </p>
            )}

            <div className="mt-5 grid gap-2">
              <button type="button" onClick={shareToStory} disabled={!file} className="btn-primary w-full">
                {file ? (canShareFiles ? "Share to Story" : "Save image & copy link") : "Getting your image ready…"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={copyLink} className="btn-ghost w-full px-3 py-2.5 text-sm">
                  {copied ? "Link copied!" : "Copy link"}
                </button>
                <button type="button" onClick={saveImage} disabled={!file} className="btn-ghost w-full px-3 py-2.5 text-sm">
                  Save image
                </button>
              </div>
            </div>

            <div className="mt-4 truncate rounded-xl bg-forest/5 px-3 py-2 text-center font-mono text-xs text-forest">{prettyLink}</div>
            {shared && <p className="fade-in mt-3 text-center font-sans text-sm font-semibold text-forest">Your link is copied. Paste it into Instagram&apos;s Link sticker.</p>}
          </div>
        </div>
      )}
    </>
  );
}
