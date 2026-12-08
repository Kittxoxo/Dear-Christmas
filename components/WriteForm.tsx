"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { LETTER_MAX, LETTER_MIN } from "@/lib/constants";
import { fetchJson } from "@/lib/fetch-json";
import { writerHint } from "@/lib/moderation";
import { normalizeName, validateRecipientName } from "@/lib/names";
import type { OrnamentColor, OrnamentType } from "@/lib/ornaments";
import { OrnamentIcon } from "./Ornament";
import SearchBox, { type TreeResult } from "./SearchBox";


interface Success {
  recipient: { name: string; slug: string };
  ornament: { type: OrnamentType; color: OrnamentColor; seed: number };
}

/** Random ID kept in this browser so the council can link letters from the same device (see privacy note). */
function deviceId(): string | null {
  try {
    const key = "pul-device";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = newToken();
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return null; // private mode / storage blocked
  }
}

function newToken() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // RFC4122 v4 fallback
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export default function WriteForm({ initialTo = "" }: { initialTo?: string }) {
  const [to, setTo] = useState(initialTo);
  const [picked, setPicked] = useState<TreeResult | null>(null);
  const [suggestions, setSuggestions] = useState<TreeResult[]>([]);
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [signMode, setSignMode] = useState<"anonymous" | "name">("anonymous");
  const [signName, setSignName] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [phase, setPhase] = useState<"sending" | "done">("sending");
  const token = useRef<string>("");
  const startedAt = useRef<number>(0);
  const inFlight = useRef(false);

  useEffect(() => {
    token.current = newToken();
    startedAt.current = Date.now();
  }, []);

  const nameCheck = validateRecipientName(to);
  const trimmed = content.trim();
  const contentError =
    trimmed.length < LETTER_MIN ? `Write at least ${LETTER_MIN} characters.` : trimmed.length > LETTER_MAX ? `Please keep it under ${LETTER_MAX} characters.` : null;
  const hint = useMemo(() => writerHint(`${to}\n${content}\n${signMode === "name" ? signName : ""}`), [to, content, signMode, signName]);
  const signCheck = signMode === "name" ? validateRecipientName(signName) : ({ ok: true, value: "" } as const);
  const remaining = LETTER_MAX - content.length;
  const canSend = nameCheck.ok && !contentError && signCheck.ok && !submitting;

  // "Did you mean…?" — an existing tree whose name is close but not identical.
  const nearMatch = useMemo(() => {
    if (!nameCheck.ok || picked) return null;
    const n = normalizeName(to);
    const exact = suggestions.find((s) => normalizeName(s.name) === n);
    if (exact) return null;
    return suggestions[0] ?? null;
  }, [suggestions, to, picked, nameCheck.ok]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!canSend || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setServerError(null);
    try {
      const { ok, data } = await fetchJson<{ recipient: Success["recipient"]; ornament: Success["ornament"] }>("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: to,
          category: null,
          content,
          clientToken: token.current,
          deviceId: deviceId(),
          signoff: signMode === "name" ? signName.trim() : "",
          startedAt: startedAt.current,
          website,
        }),
      });
      if (!ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setPhase("sending");
      setSuccess({ recipient: data.recipient, ornament: data.ornament });
      setTimeout(() => setPhase("done"), 2700);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError((err as Error).message);
      inFlight.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSuccess(null);
    setTo("");
    setPicked(null);
    setContent("");
    setSignMode("anonymous");
    setSignName("");
    setTouched(false);
    token.current = newToken();
    startedAt.current = Date.now();
    inFlight.current = false;
  };

  if (success) {
    return (
      <div className="mx-auto max-w-xl text-center">
        {phase === "sending" ? (
          <div className="relative mx-auto h-72 w-72" aria-live="polite" aria-label="Sending your letter">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/snoopy/mailing.png" alt="" width={420} height={301} className="mailing-bob mx-auto mt-10 w-64" />
            <p className="font-hand text-3xl text-forest">Sending with love…</p>
          </div>
        ) : (
          <div className="rise card px-6 py-10 sm:px-10">
            <div className="mx-auto w-fit animate-[drop_1s_cubic-bezier(.34,1.56,.64,1)_both]">
              <OrnamentIcon {...success.ornament} uid="success" size={92} />
            </div>
            <h2 className="mt-4 font-serif text-3xl font-semibold italic text-forest sm:text-4xl">Your letter has found its way to {success.recipient.name}&apos;s Christmas tree!</h2>
            <p className="mt-4 font-sans text-ink/70">Thank you for sharing a little kindness this Christmas.</p>
            <p className="mx-auto mt-4 max-w-md rounded-2xl bg-forest/5 px-4 py-3 font-sans text-sm text-forest">
              This is your ornament. It will hang on the tree as soon as the council&apos;s elves give it a quick look. That keeps every tree kind and safe.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={`/tree/${success.recipient.slug}`} className="btn-forest">
                Visit {success.recipient.name.split(" ")[0]}&apos;s tree
              </Link>
              <button type="button" onClick={reset} className="btn-ghost">
                Write another letter
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      {/* Honeypot: hidden from people and screen readers */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
        </label>
      </div>

      <div className="card overflow-visible p-5 sm:p-8">
        {/* 1. Recipient */}
        <label htmlFor="recipient" className="block">
          <span className="eyebrow">1 · Who is this letter for?</span>
          <span className="mt-1 block font-sans text-sm text-ink/60">Use the name everyone knows them by. If their tree already exists, pick it from the list.</span>
        </label>
        <div className="mt-3">
          <SearchBox
            mode="pick"
            size="md"
            initial={initialTo}
            inputId="recipient"
            placeholder="e.g. Alex Dela Cruz"
            onChange={(v) => {
              setTo(v);
              setPicked(null);
            }}
            onPick={(r) => {
              setTo(r.name);
              setPicked(r);
            }}
            showAllResults={(_q, r) => setSuggestions(r)}
          />
        </div>
        <div className="mt-2 min-h-[1.5rem] font-sans text-sm">
          {touched && !nameCheck.ok ? (
            <p className="text-berry">{nameCheck.error}</p>
          ) : picked ? (
            <p className="text-forest">Adding an ornament to {picked.name}&apos;s tree ({picked.count} already hanging)</p>
          ) : nearMatch ? (
            <p className="text-ink/70">
              Did you mean{" "}
              <button
                type="button"
                className="font-semibold text-berry underline underline-offset-2"
                onClick={() => {
                  setTo(nearMatch.name);
                  setPicked(nearMatch);
                }}
              >
                {nearMatch.name}
              </button>
              ? Otherwise a new tree will be planted for “{to.trim()}”.
            </p>
          ) : nameCheck.ok ? (
            <p className="text-ink/50">A brand-new tree will be planted for “{to.trim()}”.</p>
          ) : null}
        </div>

        {/* 2. Letter */}
        <div className="mt-7">
          <label htmlFor="letter" className="eyebrow">
            2 · Your letter
          </label>
          <div className="relative mt-3 overflow-hidden rounded-[20px] border border-[#E2D2AF] shadow-inner">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#B3282D_0_14px,#FFFAF0_14px_22px,#2F6B4F_22px_36px,#FFFAF0_36px_44px)]" />
            <p className="stationery pl-[68px] pr-5 pt-5 font-hand text-[28px] leading-9 text-forest">Dear {to.trim() || "…"},</p>
            <textarea
              id="letter"
              value={content}
              onChange={(e) => setContent(e.target.value.slice(0, LETTER_MAX + 50))}
              onBlur={() => setTouched(true)}
              rows={10}
              maxLength={LETTER_MAX}
              placeholder="Thank you for… / I just wanted you to know… / Merry Christmas! You made this year brighter by…"
              className="stationery block min-h-[360px] w-full resize-y border-0 pb-6 pl-[68px] pr-5 pt-0 font-hand text-[24px] leading-9 text-ink placeholder:text-ink/30 focus:outline-none focus:ring-0"
              aria-describedby="letter-help letter-count"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-2 font-sans text-sm">
            <p id="letter-help" className={touched && contentError ? "text-berry" : "text-ink/50"}>
              {touched && contentError ? contentError : "Be kind, be honest. Please leave out phone numbers and socials."}
            </p>
            <p id="letter-count" className={`tabular-nums ${remaining < 50 ? "font-semibold text-berry" : "text-ink/50"}`} aria-live="polite">
              {content.length} / {LETTER_MAX}
            </p>
          </div>
          {hint && <p className="fade-in mt-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 font-sans text-sm text-ink/80">{hint}</p>}
        </div>

        {/* 3. Sign-off */}
        <fieldset className="mt-7">
          <legend className="eyebrow">3 · How do you want to sign it?</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(
              [
                ["anonymous", "Stay anonymous", "Signed “someone who wanted you to know”"],
                ["name", "Sign with a name", "Your name, a nickname, or initials"],
              ] as const
            ).map(([value, title, sub]) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3 transition ${
                  signMode === value ? "border-forest bg-forest/5" : "border-[#E2D2AF] bg-white/60 hover:border-forest/30"
                }`}
              >
                <input type="radio" name="signoff" value={value} checked={signMode === value} onChange={() => setSignMode(value)} className="mt-1 h-4 w-4 accent-[#1F4D3A]" />
                <span>
                  <span className="block font-sans text-sm font-bold text-forest">{title}</span>
                  <span className="block font-sans text-xs text-ink/55">{sub}</span>
                </span>
              </label>
            ))}
          </div>
          {signMode === "name" && (
            <div className="fade-in mt-3">
              <input
                value={signName}
                onChange={(e) => setSignName(e.target.value)}
                maxLength={40}
                placeholder="e.g. your blockmate, Ate Joy, J.D."
                className="field"
                aria-label="Name to sign your letter with"
              />
              {touched && !signCheck.ok && <p className="mt-1 font-sans text-sm text-berry">{signCheck.error}</p>}
            </div>
          )}
          <p className="mt-3 text-right font-hand text-2xl text-berry">
            — {signMode === "name" && signName.trim() ? signName.trim() : "someone who wanted you to know"} ♡
          </p>
        </fieldset>

        {/* Anonymity + send */}
        <div className="mt-8 flex flex-col items-center gap-4 border-t border-dashed border-[#E2D2AF] pt-6 sm:flex-row sm:justify-between">
          <p className="font-sans text-sm text-ink/70">
            <span>
              {signMode === "name" ? (
                <>Your letter will be signed with the name you chose. Nothing else about you is shown.</>
              ) : (
                <>
                  Your letter is <strong>anonymous</strong>. We never ask for your name, and no one sees who wrote it.
                </>
              )}
            </span>
          </p>
          <button type="submit" disabled={submitting || (touched && !canSend)} className="btn-primary w-full shrink-0 sm:w-auto">
            {submitting ? "Wrapping it up…" : "Send my letter"}
          </button>
        </div>
        {serverError && <p className="fade-in mt-4 rounded-2xl bg-berry/10 px-4 py-3 text-center font-sans text-sm font-semibold text-berry">{serverError}</p>}
      </div>
    </form>
  );
}
