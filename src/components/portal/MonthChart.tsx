"use client";

import clsx from "clsx";
import { useState } from "react";

export interface ChartMonth {
  key: string;
  short: string; // "Dec"
  long: string; // "December 2026"
  paid: number;
  orders: number;
}

const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

/**
 * Money paid to the distributor, month by month (six months). One series, so one colour and no
 * legend. Tap or hover a month to read it in the line above the bars; the current month is read
 * out to start. Screen readers get the same figures as a table.
 */
export function MonthChart({ months }: { months: ChartMonth[] }) {
  const [sel, setSel] = useState(months.length - 1);
  const max = Math.max(1, ...months.map((m) => m.paid));
  const m = months[sel];
  const empty = months.every((x) => x.paid === 0);

  return (
    <div>
      <div aria-live="polite" className="min-h-[3.25rem]">
        <div className="text-[0.82rem] font-medium text-ink-mute">{m.long}</div>
        <div className="mt-0.5 text-[1.05rem] font-semibold tabular-nums text-ink">
          {kes(m.paid)} <span className="text-[0.88rem] font-medium text-ink-soft">paid · {m.orders} {m.orders === 1 ? "order" : "orders"}</span>
        </div>
      </div>

      <div aria-hidden className="relative mt-4 h-40">
        {/* Recessive guides at the top and middle; the baseline is the bars' own edge. */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-ink/[0.08]" />
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-ink/[0.08]" />
        <div className="absolute inset-x-0 bottom-0 border-t border-ink/15" />
        {empty && (
          <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-[0.88rem] leading-snug text-ink-mute">
            When you mark orders as paid, each month&apos;s total shows here.
          </p>
        )}
        <div className="relative flex h-full items-end gap-[2px]">
          {months.map((x, i) => (
            <button
              key={x.key}
              type="button"
              tabIndex={-1}
              onClick={() => setSel(i)}
              onMouseEnter={() => setSel(i)}
              className="group flex h-full min-w-0 flex-1 items-end justify-center px-1.5 sm:px-3"
            >
              <span
                className={clsx(
                  "block w-full max-w-11 rounded-t-[4px] transition-[height,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  i === sel ? "bg-forest" : "bg-forest/35 group-hover:bg-forest/55",
                )}
                style={{ height: x.paid > 0 ? `max(${(x.paid / max) * 100}%, 4px)` : "2px" }}
              />
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 flex gap-[2px]">
        {months.map((x, i) => (
          <span key={x.key} className={clsx("flex-1 text-center text-[0.75rem] tabular-nums", i === sel ? "font-semibold text-ink" : "text-ink-mute")}>
            {x.short}
          </span>
        ))}
      </div>

      {/* Keyboard and screen readers: the same months, one control each. */}
      <div className="sr-only">
        <table>
          <caption>Money paid to you each month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Paid</th>
              <th scope="col">Orders</th>
            </tr>
          </thead>
          <tbody>
            {months.map((x) => (
              <tr key={x.key}>
                <th scope="row">{x.long}</th>
                <td>{kes(x.paid)}</td>
                <td>{x.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
