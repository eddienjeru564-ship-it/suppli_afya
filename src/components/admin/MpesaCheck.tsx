"use client";

import { useActionState, useState } from "react";
import { checkMpesa, testMpesa, type ActionState } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { AdminField, adminInput } from "./StatefulForm";

/** Send a KES 1 prompt and read back what Safaricom says: the go-live test for Daraja. */
export function MpesaCheck({ ready }: { ready: boolean }) {
  const [sent, send, sending] = useActionState<(ActionState & { checkout?: string }) | null, FormData>(testMpesa, null);
  const [result, check, checking] = useActionState<ActionState, FormData>(checkMpesa, null);
  const [phone, setPhone] = useState("");
  return (
    <div className="grid gap-3">
      <form action={send} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <AdminField label="Send a KES 1 test prompt to">
          <input name="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" className={adminInput} disabled={!ready} />
        </AdminField>
        <Button type="submit" disabled={!ready || sending}>
          {sending ? "Sending…" : "Send test prompt"}
        </Button>
      </form>
      {sent?.message && (
        <p role={sent.ok ? "status" : "alert"} className={sent.ok ? "text-[0.9rem] text-forest" : "text-[0.9rem] text-clay"}>
          {sent.message}
        </p>
      )}
      {sent?.checkout && (
        <form action={check} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="checkout" value={sent.checkout} />
          <Button type="submit" variant="secondary" disabled={checking}>
            {checking ? "Checking…" : "Check result"}
          </Button>
          {result?.message && (
            <span role={result.ok ? "status" : "alert"} className={result.ok ? "text-[0.9rem] text-forest" : "text-[0.9rem] text-clay"}>
              {result.message}
            </span>
          )}
        </form>
      )}
    </div>
  );
}
