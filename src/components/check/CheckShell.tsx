import Link from "next/link";
import type { Distributor } from "@/config/distributors";
import { PoweredBy } from "@/components/brand/Logo";
import { HealthCheck } from "./HealthCheck";

/** A distributor's page, as a customer sees it from their link or QR card: who they are, then the assessment. */
export function CheckShell({ distributor }: { distributor: Distributor }) {
  return (
    <div className="min-h-dvh bg-cream">
      {distributor.demo && (
        <header className="bg-forest px-4 py-2 text-center text-[0.8rem] text-cream/85">
          You&apos;re viewing a demo link.{" "}
          <Link href="/" className="-my-3 inline-block py-3 font-semibold text-cream underline underline-offset-2">
            Back to Suppli Afya
          </Link>
        </header>
      )}
      <main>
        {/* Each step shows its own question as the visible heading; this names the page for screen readers. */}
        <h1 className="sr-only">{distributor.name}: find where to start</h1>
        <HealthCheck distributor={distributor} mode="page" />
      </main>
      <footer className="mx-auto flex max-w-xl items-center justify-between px-5 pb-8 pt-4 text-[0.75rem] text-ink-mute sm:px-8">
        <PoweredBy className="h-11" />
        <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-ink">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
