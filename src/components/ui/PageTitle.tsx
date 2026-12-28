"use client";

import { useEffect } from "react";

/**
 * Sets the tab title where a page can't export metadata (not-found.tsx). Next streams the layout's
 * default title in after the page, so the title is set again whenever something replaces it.
 */
export function PageTitle({ title }: { title: string }) {
  useEffect(() => {
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const watch = new MutationObserver(apply);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [title]);
  return null;
}
