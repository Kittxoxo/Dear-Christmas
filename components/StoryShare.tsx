"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { displayName, normalizeName, slugify, validateRecipientName } from "@/lib/names";

/**
 * NGL-style Instagram Story sharing of the project (links to the homepage):
 *  1. we copy the person's link,
 *  2. we hand the 9:16 story image to the phone's share sheet (pick Instagram → Story),
 *  3. they add Instagram's Link sticker and paste.
 * Websites can't add the link sticker themselves (Instagram doesn't allow it), so step 3 is manual.
 */
type Mode = "choose" | "name" | "tree" | "project";

export default function StoryShare({
  label,
  className = "btn-primary",
  open: controlledOpen,
  onClose,
  tree,
}: {
  label?: string;
  className?: string;
  open?: boolean;
  onClose?: () => void;
  /** When shown on someone's tree page, that tree is offered first. */
  tree?: { slug: string; name: string; count: number };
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

  const [mode, setMode] = useState<Mode>("choose");
  const [mine, setMine] = useState<{ slug: string; name: string; count: number } | null>(tree ?? null);
  const [nameInput, setNameInput] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const sharingTree = mode === "tree" && mine;
  const link = sharingTree ? `${origin}/tree/${mine.slug}` : `${origin}/`;
  const prettyLink = link.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const imgUrl = sharingTree ? `/api/story?tree=${mine.slug}&v=${mine.count}` : "/api/story";
  const fileName = sharingTree ? `unsent-letters-${mine.slug}.png` : "project-unsent-letters-story.png";
  const ready = mode === "tree" || mode === "project";

  const close = () => {
    setInternalOpen(false);
    onClose?.();
  };

  const pickName = (e: FormEvent) => {
    e.preventDefault();
    const v = validateRecipientName(nameInput);
    if (!v.ok) return setNameError(v.error);
    setMine({ slug: slugify(normalizeName(v.value)), name: displayName(v.value), count: 0 });
    setMode("tree");
  };

  useEffect(() => {
    setInInstagram(/Instagram|FBAN|FBAV/i.test(navigator.userAgent));
  }, []);

  // Prepare the image as soon as the panel opens, so tapping "Share" opens the share sheet instantly
  // (phones block the share sheet if we wait for a download after the tap).
  useEffect(() => {
    if (open) {
      setMode("choose");
      setMine(tree ?? null);
      setNameInput("");
      setNameError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || !ready) return;
    setShared(false);
    setFile(null);
    setImgReady(false);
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
    return () => {
      cancelled = true;
    };
  }, [open, ready, imgUrl, fileName]);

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
            {mode === "choose" && (
              <>
                <p className="eyebrow">Share on your story</p>
                <h2 className="mt-1 pr-8 font-serif text-2xl font-semibold italic text-forest">What do you want to share?</h2>
                <div className="mt-5 grid gap-3">
                  <button
                    type="button"
                    onClick={() => setMode(tree ? "tree" : "name")}
                    className="rounded-2xl border-2 border-forest/15 bg-white/70 p-4 text-left transition hover:border-forest/40 hover:bg-white"
                  >
                    <span className="block font-serif text-lg font-semibold text-forest">{tree ? `Share ${tree.name.split(" ")[0]}'s tree` : "Share my own tree"}</span>
                    <span className="mt-0.5 block font-sans text-sm text-ink/65">
                      Friends who tap your link land on {tree ? "this" : "your"} tree and can hang an anonymous letter on it.
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("project")}
                    className="rounded-2xl border-2 border-forest/15 bg-white/70 p-4 text-left transition hover:border-forest/40 hover:bg-white"
                  >
                    <span className="block font-serif text-lg font-semibold text-forest">Share Project: Unsent Letters</span>
                    <span className="mt-0.5 block font-sans text-sm text-ink/65">Invite friends to write letters to anyone in the School of Computing.</span>
                  </button>
                  {tree && (
                    <button type="button" onClick={() => setMode("name")} className="font-sans text-sm font-semibold text-berry hover:underline">
                      Share a different tree (like your own)
                    </button>
                  )}
                </div>
              </>
            )}

            {mode === "name" && (
              <form onSubmit={pickName}>
                <p className="eyebrow">Your tree</p>
                <h2 className="mt-1 pr-8 font-serif text-2xl font-semibold italic text-forest">What&apos;s your name?</h2>
                <p className="mt-2 font-sans text-sm text-ink/65">
                  Use the name people know you by. Your tree gets its own link, even before the first letter arrives.
                </p>
                <input
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameError(null);
                  }}
                  placeholder="e.g. Juan Dela Cruz"
                  maxLength={40}
                  autoFocus
                  className="field mt-4"
                  aria-label="Your name"
                />
                {nameError && <p className="mt-2 font-sans text-sm text-berry">{nameError}</p>}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => setMode("choose")} className="font-sans text-sm font-semibold text-ink/60 hover:underline">
                    ← Back
                  </button>
                  <button type="submit" className="btn-primary px-5 py-2.5">
                    Make my story
                  </button>
                </div>
              </form>
            )}

            {ready && (
              <>
            <p className="eyebrow">Share on your story</p>
            <h2 className="mt-1 pr-8 font-serif text-2xl font-semibold italic text-forest">
              {sharingTree ? `Share ${mine.name.split(" ")[0]}'s tree` : "Share Project: Unsent Letters"}
            </h2>
            <button type="button" onClick={() => setMode("choose")} className="mt-1 font-sans text-xs font-semibold text-berry hover:underline">
              ← Change what to share
            </button>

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
                  <strong className="text-forest">3.</strong> Tap the <strong>sticker</strong> icon → <strong>LINK</strong> → paste, and place it in the empty space under the tree.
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
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
