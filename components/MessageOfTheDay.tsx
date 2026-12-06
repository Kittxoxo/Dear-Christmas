"use client";

import { useState } from "react";
import { DAILY_MESSAGES, messageForDate } from "@/lib/quotes";

export default function MessageOfTheDay() {
  const [index, setIndex] = useState(() => messageForDate().index);
  return (
    <div className="card relative overflow-hidden px-6 py-10 text-center sm:px-12">
      <div className="pointer-events-none absolute -left-6 -top-6 text-7xl opacity-10" aria-hidden="true">
        ❄
      </div>
      <div className="pointer-events-none absolute -bottom-8 -right-4 text-8xl opacity-10" aria-hidden="true">
        ❄
      </div>
      <p className="eyebrow">Christmas message of the day</p>
      <p key={index} suppressHydrationWarning className="rise mx-auto mt-4 max-w-2xl font-serif text-2xl italic leading-snug text-forest sm:text-3xl">
        “{DAILY_MESSAGES[index]}”
      </p>
      <button
        type="button"
        onClick={() => setIndex((i) => (i + 1) % DAILY_MESSAGES.length)}
        className="mt-6 font-sans text-sm font-semibold text-berry underline-offset-4 hover:underline"
      >
        Another little reminder ↻
      </button>
    </div>
  );
}
