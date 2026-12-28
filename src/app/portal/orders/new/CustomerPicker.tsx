"use client";

import { useMemo, useState } from "react";
import { inputClass } from "@/components/ui/Field";
import { prettyPhone } from "@/components/portal/ui";

type C = { id: string; name: string; phone: string | null };

const local = (p: string | null) => (p ? `0${p.slice(3)}` : "");

/**
 * Find a customer by typing part of their name or number. Before anything is typed, the
 * people ordered for most recently come first, since repeat orders are the common case.
 */
export function CustomerPicker({ customers, recentIds, value, onChange }: { customers: C[]; recentIds: string[]; value: string; onChange: (id: string) => void }) {
  const [q, setQ] = useState("");
  const chosen = customers.find((c) => c.id === value);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) {
      const recent = recentIds.map((id) => customers.find((c) => c.id === id)).filter((c): c is C => Boolean(c));
      return recent.length ? recent.slice(0, 3) : customers.slice(0, 5);
    }
    const digits = s.replace(/\D/g, "");
    return customers
      .filter((c) => c.name.toLowerCase().includes(s) || (digits.length >= 3 && local(c.phone).includes(digits.replace(/^254/, "0"))))
      .slice(0, 6);
  }, [q, customers, recentIds]);

  if (chosen)
    return (
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-cream px-4 py-3">
        <span className="min-w-0">
          <span className="block truncate font-semibold text-ink">{chosen.name}</span>
          {chosen.phone && <span className="block text-[0.82rem] text-ink-mute">{prettyPhone(chosen.phone)}</span>}
        </span>
        <button type="button" onClick={() => onChange("")} className="-my-2 min-h-11 shrink-0 px-1 text-[0.88rem] font-semibold text-forest underline underline-offset-2">
          Change
        </button>
      </div>
    );

  return (
    <div className="mt-3">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Type a name or number"
        aria-label="Find a customer"
        autoComplete="off"
        enterKeyHint="search"
        className={inputClass + " mt-0"}
      />
      <div className="mt-2 text-[0.75rem] font-semibold text-ink-mute">{q.trim() ? (shown.length ? "Matches" : "") : recentIds.length ? "Recent" : "Customers"}</div>
      {shown.length > 0 ? (
        <ul className="mt-1 divide-y divide-ink/10 overflow-hidden rounded-xl border border-ink/10">
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onChange(c.id)} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-cream/70">
                <span className="truncate text-ink">{c.name}</span>
                {c.phone && <span className="shrink-0 text-[0.82rem] tabular-nums text-ink-mute">{prettyPhone(c.phone)}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[0.88rem] text-ink-soft">Nobody by that name yet. Switch to New customer to add them.</p>
      )}
    </div>
  );
}
