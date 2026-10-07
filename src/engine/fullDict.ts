import type { FullDictData } from "../types";

/**
 * Lazy loader for the generated full dictionary (CC-CEDICT + Unihan).
 * Fetched once per session from /fullDict.json (~10 MB); the bundle never
 * contains it, and nothing breaks while it loads — callers wait on the
 * promise. Tests inject a disk loader (node:fs never enters the browser
 * bundle).
 */

let cached: Promise<FullDictData> | null = null;
let overrideLoader: (() => Promise<FullDictData>) | null = null;

export function setFullDictLoaderForTests(loader: () => Promise<FullDictData>): void {
  overrideLoader = loader;
}

export function loadFullDict(): Promise<FullDictData> {
  if (cached) return cached;
  cached = (overrideLoader
    ? overrideLoader()
    : fetch(`${import.meta.env.BASE_URL}fullDict.json`).then(async (res) => {
        if (!res.ok) throw new Error(`fullDict.json HTTP ${res.status}`);
        return (await res.json()) as FullDictData;
      })
  ).catch((err) => {
    cached = null; // allow retry
    throw err;
  });
  return cached;
}

/** Frees the cache (tests, HMR). */
export function resetFullDictCache(): void {
  cached = null;
}
