import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="container-x flex min-h-dvh flex-col items-start justify-center py-24">
      {/* not-found can't export metadata; React places this in the head. */}
      <title>Page not found · Suppli Afya</title>
      <h1 className="display-lg max-w-[16ch] text-ink">We couldn&apos;t find that page</h1>
      <p className="lede mt-5 max-w-md">If someone sent you a distributor link, check it with them. It may have a small typo.</p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row [&>a]:whitespace-nowrap">
        <ButtonLink href="/" arrow>
          Go to the home page
        </ButtonLink>
        <ButtonLink href="/check" variant="secondary">
          Try the assessment
        </ButtonLink>
      </div>
    </main>
  );
}
