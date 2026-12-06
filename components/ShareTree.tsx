"use client";

import { useEffect, useRef, useState } from "react";
import { SHARE_MESSAGE } from "@/lib/constants";

export default function ShareTree({ url, name }: { url: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setIsMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => panelRef.current && !panelRef.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const text = `${SHARE_MESSAGE} 🎄 ${name}'s Christmas tree on Project: Unsent Letters`;
  const fbAppId = process.env.NEXT_PUBLIC_FB_APP_ID;
  const enc = encodeURIComponent;

  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`;
  const messenger = isMobile
    ? `fb-messenger://share/?link=${enc(url)}${fbAppId ? `&app_id=${enc(fbAppId)}` : ""}`
    : fbAppId
      ? `https://www.facebook.com/dialog/send?app_id=${enc(fbAppId)}&link=${enc(url)}&redirect_uri=${enc(url)}`
      : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: `${name}'s Christmas Tree`, text, url });
    } catch {
      /* user cancelled */
    }
  };

  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left font-sans text-sm font-semibold text-forest transition hover:bg-forest/5";

  return (
    <div ref={panelRef} className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn bg-cream/10 text-cream ring-1 ring-cream/30 hover:bg-cream/20">
        More ways to share
      </button>
      {open && (
        <div className="fade-in absolute bottom-full left-1/2 z-40 mb-3 w-72 -translate-x-1/2 rounded-2xl border border-[#E8DCC3] bg-[#FFFCF5] p-2 text-left shadow-card">
          <p className="px-3 pb-2 pt-1 font-sans text-xs text-ink/60">Anyone with this link can see the approved letters on this tree. Senders always stay anonymous.</p>
          <button type="button" onClick={copy} className={item}>
            <span className="text-lg" aria-hidden="true">🔗</span>
            {copied ? "Link copied!" : "Copy link"}
          </button>
          <a href={facebook} target="_blank" rel="noopener noreferrer" className={item}>
            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#1877F2] text-xs font-bold text-white" aria-hidden="true">f</span>
            Share on Facebook
          </a>
          {messenger ? (
            <a href={messenger} target={isMobile ? undefined : "_blank"} rel="noopener noreferrer" className={item}>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-[#00B2FF] to-[#A033FF] text-xs text-white" aria-hidden="true">✉</span>
              Send in Messenger
            </a>
          ) : (
            <button type="button" onClick={copy} className={item} title="Copy the link, then paste it in Messenger">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-[#00B2FF] to-[#A033FF] text-xs text-white" aria-hidden="true">✉</span>
              {copied ? "Copied! Paste it in Messenger" : "Copy for Messenger"}
            </button>
          )}
          {canNative && (
            <button type="button" onClick={nativeShare} className={item}>
              <span className="text-lg" aria-hidden="true">📤</span>
              More ways to share…
            </button>
          )}
          <div className="mt-1 truncate rounded-xl bg-forest/5 px-3 py-2 font-mono text-[11px] text-ink/60">{url}</div>
        </div>
      )}
    </div>
  );
}
