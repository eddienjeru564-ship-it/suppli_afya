"use client";

import { useState } from "react";

/**
 * "Is it worth it?": arithmetic on the visitor's own number, nothing else. How many extra orders a
 * month cover the monthly price at their typical order size. It promises no results.
 */
export function WorthIt({ monthly }: { monthly: number }) {
  const [order, setOrder] = useState("");
  const value = Number(order.replace(/[^\d]/g, ""));
  const n = value > 0 ? Math.ceil(monthly / value) : 0;
  const fmt = (v: number) => `KES ${v.toLocaleString("en-KE")}`;

  return (
    <div className="mx-auto mt-10 max-w-[36rem] rounded-[1.5rem] bg-paper/80 p-6 ring-1 ring-ink/[0.07] sm:p-7">
      <h3 className="font-display text-[1.35rem] leading-tight text-ink">Is it worth it for you?</h3>
      <label className="mt-4 block text-[0.92rem] font-medium text-ink-soft">
        What does a typical customer order come to?
        <span className="mt-2 flex items-center gap-2 rounded-xl bg-cream px-4 ring-1 ring-ink/12 focus-within:ring-2 focus-within:ring-forest">
          <span className="text-[0.95rem] font-semibold text-ink-mute">KES</span>
          <input
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            inputMode="numeric"
            placeholder="4,000"
            aria-label="A typical order, in KES"
            className="h-12 min-w-0 flex-1 bg-transparent text-[1.05rem] text-ink outline-none placeholder:text-ink-mute"
          />
        </span>
      </label>
      <p aria-live="polite" className="mt-4 min-h-[3em] text-[0.98rem] leading-relaxed text-ink">
        {n > 0 ? (
          <>
            Suppli Afya is {fmt(monthly)} a month. At {fmt(value)} an order,{" "}
            <b>{n === 1 ? "one extra order a month" : `${n} extra orders a month`}</b> {n === 1 ? "covers" : "cover"} it. For example,{" "}
            {n === 1 ? "a customer who reorders" : "customers who reorder"} on time instead of forgetting.
          </>
        ) : (
          <span className="text-ink-soft">Type an amount to see how many extra orders a month cover the {fmt(monthly)} monthly price.</span>
        )}
      </p>
    </div>
  );
}
