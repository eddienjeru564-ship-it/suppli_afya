"use client";

import { useEffect } from "react";

/**
 * Sets the tab title where a page can't export metadata (not-found.tsx). A plain <title> there
 * would come second, after the layout's default title, and browsers show the first one.
 */
export function PageTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
