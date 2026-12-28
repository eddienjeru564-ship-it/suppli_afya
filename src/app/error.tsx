"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PageTitle } from "@/components/ui/PageTitle";

/** When a public page fails to load. Same layout as the 404 page; nothing here blames the visitor. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Try again by itself when the connection comes back.
  useEffect(() => {
    window.addEventListener("online", reset);
    return () => window.removeEventListener("online", reset);
  }, [reset]);

  return (
    <main role="alert" className="container-x flex min-h-dvh flex-col items-start justify-center py-24">
      <PageTitle title="Something went wrong · Suppli Afya" />
      <h1 className="display-lg max-w-[16ch] text-ink">This page didn&apos;t load</h1>
      <p className="lede mt-5 max-w-md">
        Something went wrong on our side, or the connection dropped. Try again in a moment.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row [&>*]:whitespace-nowrap">
        <Button type="button" onClick={reset} arrow>
          Try again
        </Button>
        <ButtonLink href="/" variant="secondary">
          Go to the home page
        </ButtonLink>
      </div>
      {error.digest && <p className="mt-6 text-[0.75rem] text-ink-mute">Reference: {error.digest}</p>}
    </main>
  );
}
