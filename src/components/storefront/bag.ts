"use client";

import { useSyncExternalStore } from "react";

export type BagLine = { id: string; quantity: number };

const KEY = "melt-culture-bag-v1";
const EMPTY: BagLine[] = [];
const listeners = new Set<() => void>();
let cache: BagLine[] | null = null;

function read(): BagLine[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(parsed)
      ? parsed.filter((l) => l && typeof l.id === "string" && Number.isInteger(l.quantity) && l.quantity > 0)
      : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(next: BagLine[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: bag still works for this session */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const MAX = 20;
export const bag = {
  add(id: string, quantity = 1) {
    const lines = read();
    const found = lines.find((l) => l.id === id);
    write(
      found
        ? lines.map((l) => (l.id === id ? { ...l, quantity: Math.min(MAX, l.quantity + quantity) } : l))
        : [...lines, { id, quantity: Math.min(MAX, quantity) }],
    );
  },
  setQuantity(id: string, quantity: number) {
    write(quantity < 1 ? read().filter((l) => l.id !== id) : read().map((l) => (l.id === id ? { ...l, quantity: Math.min(MAX, quantity) } : l)));
  },
  remove: (id: string) => write(read().filter((l) => l.id !== id)),
  clear: () => write([]),
};

export const BAG_OPEN_EVENT = "mc:bag-open";
export const openBag = () => window.dispatchEvent(new Event(BAG_OPEN_EVENT));

export function useBag(): BagLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
