import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Company dashboard", template: "%s · Suppli Afya dashboard" },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return children;
}
