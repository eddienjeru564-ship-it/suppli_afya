import type { Metadata } from "next";
import { Suspense } from "react";
import { faqPage, graph, organization, software, website } from "@/config/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ } from "@/components/site/faq-data";
import { Nav } from "@/components/site/Nav";
import { Hero } from "@/components/site/Hero";
import { Problem } from "@/components/site/Problem";
import { Demo } from "@/components/site/Demo";
import { Understand } from "@/components/site/Understand";
import { Workspace } from "@/components/site/Workspace";
import { YourPage } from "@/components/site/YourPage";
import { Faq } from "@/components/site/Faq";
import { Pricing } from "@/components/site/Pricing";
import { Footer } from "@/components/site/Footer";
import { MobileCta } from "@/components/site/MobileCta";

/**
 * One story, in order of what matters (docs/POSITIONING.md): the hero → where WhatsApp sales get
 * lost → try it as a customer (answers → suggestions → WhatsApp → the distributor gets the
 * enquiry) → the customer understands what they're choosing → how customers find your page (link
 * and QR cards) → every enquiry lands on the morning follow-up list → the founding offer and how
 * to start → common questions. Pricing comes before the questions so the
 * answers about the setup fee and stopping are read with the price already in mind.
 */
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <JsonLd data={graph(organization(), website(), software(), faqPage(FAQ))} />
      <Nav />
      <main>
        <Hero />
        {/* Each boundary hydrates on its own, so the phone gets breaks between them instead of one long freeze. */}
        <Suspense>
          <Problem />
        </Suspense>
        <Suspense>
          <Demo />
        </Suspense>
        <Understand />
        <Suspense>
          <YourPage />
        </Suspense>
        <Suspense>
          <Workspace />
        </Suspense>
        <Suspense>
          <Pricing />
        </Suspense>
        <Suspense>
          <Faq />
        </Suspense>
      </main>
      <Footer />
      <Suspense>
        <MobileCta />
      </Suspense>
    </>
  );
}
