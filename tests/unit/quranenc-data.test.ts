import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Runs on the built data (npm test builds first). With no QuranEnc entry configured it only checks the empty index.
const cfg = JSON.parse(readFileSync("data/translations.json", "utf8")) as Record<string, { provider?: string; key?: string }>;
const sources = JSON.parse(readFileSync("data/raw/qe.sources.json", "utf8")) as Record<
  string,
  { key: string; version: string; title: string; source: string; url: string }
>;

describe("QuranEnc build output", () => {
  it("lists exactly the configured QuranEnc languages", () => {
    const want = Object.entries(cfg).filter(([, e]) => e.provider === "quranenc").map(([l]) => l).sort();
    expect(Object.keys(sources).sort()).toEqual(want);
  });

  for (const [lang, src] of Object.entries(sources)) {
    it(`${lang}: credit data and a surah file`, () => {
      expect(src.source).toBe("QuranEnc.com");
      expect(src.url).toBe(`https://quranenc.com/en/browse/${src.key}`);
      expect(src.version).toMatch(/^\d+\.\d+\.\d+$/);
      const first = JSON.parse(readFileSync(`public/data/v1/q/${src.key}/${src.version}/001.json`, "utf8")) as string[];
      expect(first).toHaveLength(7);
      expect(first.every((t) => t.trim().length > 0)).toBe(true);
    });
  }
});
