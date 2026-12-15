import clsx from "clsx";
import type { ReactNode } from "react";
import { PhoneStatus } from "@/components/site/Screens";

/**
 * A phone on large screens; on small screens the content renders as a plain card. The demo's two
 * phones (the customer's and Kate's WhatsApp) share it, so they read as the same kind of device:
 * one bezel, one camera, one status bar. `light` puts white status text over a dark header.
 */
export function PhoneFrame({
  children,
  className,
  light,
  surface = "bg-cream",
  flush,
}: {
  children: ReactNode;
  className?: string;
  light?: boolean;
  surface?: string;
  /** The screen runs under the status bar (WhatsApp's header does), rather than starting below it. */
  flush?: boolean;
}) {
  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-[1.75rem] lg:h-[46rem] lg:w-[24rem] lg:rounded-[3.2rem] lg:border-[10px] lg:border-[#0b1711] lg:shadow-[0_50px_100px_-30px_rgb(0_0_0/0.6),0_0_0_1px_rgb(255_255_255/0.06),inset_0_0_0_1px_rgb(255_255_255/0.04)]",
        surface,
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-2.5 z-20 hidden h-[1.55rem] w-[6.25rem] -translate-x-1/2 rounded-full bg-[#0b1711] lg:block" />
      <PhoneStatus light={light} className="hidden lg:flex" />
      <div className={clsx("h-full", !flush && "lg:pt-7")}>{children}</div>
    </div>
  );
}
