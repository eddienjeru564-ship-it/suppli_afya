/**
 * Re-mounts on every portal tab change, so each new page fades up as the tab pill slides across.
 * CSS only (see .portal-enter in globals.css); off for anyone who asks for reduced motion.
 */
export default function PortalTemplate({ children }: { children: React.ReactNode }) {
  return <div className="portal-enter">{children}</div>;
}
