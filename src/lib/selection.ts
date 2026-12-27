// The frame and colour picked in the hero, shared with The Lab further down the page.
import { useSyncExternalStore } from "react";
import type { FrameId } from "@/components/glasses/frames";

export interface Selection {
  frame: FrameId;
  colour: string;
}

let current: Selection = { frame: "atlas", colour: "silver" };
const listeners = new Set<() => void>();

export function setSelection(next: Selection) {
  if (next.frame === current.frame && next.colour === current.colour) return;
  current = next;
  listeners.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
const get = () => current;

export function useSelection(): Selection {
  return useSyncExternalStore(subscribe, get, get);
}
