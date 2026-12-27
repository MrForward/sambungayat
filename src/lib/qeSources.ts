import { readFileSync } from "node:fs";
import type { Lang } from "./i18n/core";

export type QeSource = { key: string; version: string; title: string; source: string; url: string };

let all: Record<string, QeSource> | undefined;

/** Build-time: the QuranEnc edition this page language ships (data/raw/qe.sources.json), if any. */
export function qeSource(lang: Lang): QeSource | undefined {
  if (!all) {
    try {
      all = JSON.parse(readFileSync("data/raw/qe.sources.json", "utf8")) as Record<string, QeSource>;
    } catch {
      all = {};
    }
  }
  return all[lang];
}

/** Public data directory of one QuranEnc edition and version (immutable per version). */
export const qeBase = (s: QeSource) => `/data/v1/q/${s.key}/${s.version}/`;
