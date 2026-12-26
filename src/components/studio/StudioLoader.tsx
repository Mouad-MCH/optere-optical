"use client";

import dynamic from "next/dynamic";

// Three.js reads `window`, so the studio only renders in the browser.
const Studio = dynamic(() => import("./Studio"), { ssr: false });

export function StudioLoader() {
  return <Studio />;
}
