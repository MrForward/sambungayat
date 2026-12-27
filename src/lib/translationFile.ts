import { readFileSync } from "node:fs";
import { DEFAULT_LANG, type Lang } from "./i18n/core";
import { qeBase, qeSource } from "./qeSources";

/** Build-time: ayah texts for one surah in `lang` (undefined for Indonesian, which is inside the surah file). */
export function trTexts(lang: Lang, surah: number): string[] | undefined {
  if (lang === DEFAULT_LANG) return undefined;
  const qe = qeSource(lang);
  const dir = qe ? `public${qeBase(qe)}` : `public/data/v1/tr/${lang}/`;
  return JSON.parse(readFileSync(`${dir}${String(surah).padStart(3, "0")}.json`, "utf8")) as string[];
}
