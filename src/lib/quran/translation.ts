import type { Lang } from "../i18n/core";
import { DEFAULT_LANG } from "../i18n/core";

const pad = (n: number) => String(n).padStart(3, "0");
const cache = new Map<string, Promise<string[]>>();

/** Data directory for `lang`: QuranEnc languages carry theirs (with the version) on <html>, others use tr/. */
const base = (lang: Lang) =>
  (typeof document !== "undefined" && document.documentElement.dataset.trBase) || `/data/v1/tr/${lang}/`;

/** Credit line to show under a translation of this page (QuranEnc languages only). */
export const translationCredit = (): string | undefined =>
  typeof document !== "undefined" ? document.documentElement.dataset.trCredit : undefined;

/** Ayah texts of one surah in a non-default language (Indonesian ships inside the surah files). */
export function loadTranslation(lang: Lang, surah: number): Promise<string[]> {
  const url = `${base(lang)}${pad(surah)}.json`;
  const key = url;
  let p = cache.get(key);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`translation ${url}: ${r.status}`);
      return r.json() as Promise<string[]>;
    });
    cache.set(key, p);
    p.catch(() => cache.delete(key)); // allow retry
  }
  return p;
}

/** One ayah's translation, or undefined for the default language or when it cannot be loaded. */
export async function translationOf(lang: Lang, s: number, a: number): Promise<string | undefined> {
  if (lang === DEFAULT_LANG) return undefined;
  try {
    return (await loadTranslation(lang, s))[a - 1];
  } catch {
    return undefined;
  }
}
