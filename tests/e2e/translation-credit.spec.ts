import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// QuranEnc (IslamHouse) terms: credit with the version where the translation is read; text stays unmodified.
type Src = { key: string; version: string; title: string };
const sources = JSON.parse(readFileSync("data/raw/qe.sources.json", "utf8")) as Record<string, Src>;

test.describe("QuranEnc credit line", () => {
  for (const [lang, word] of [
    ["ms", "Sumber: QuranEnc.com"],
    ["ru", "QuranEnc.com"],
  ] as const) {
    test(`${lang} surah page shows title, version, source and verbatim text`, async ({ page }) => {
      const src = sources[lang]!;
      const verses = JSON.parse(readFileSync(`public/data/v1/q/${src.key}/${src.version}/001.json`, "utf8")) as string[];
      await page.goto(`/${lang}/surah/al-fatihah`);
      await expect(page.locator("html")).toHaveAttribute("data-tr-base", `/data/v1/q/${src.key}/${src.version}/`);
      const credit = page.locator("main p", { hasText: src.title });
      await expect(credit).toContainText(src.version);
      await expect(credit).toContainText(word);
      await expect(page.locator(".reader-translation").first()).toHaveText(verses[0]!);
    });
  }

  test("home sample shows the credit with its translation (ms)", async ({ page }) => {
    await page.goto("/ms");
    const src = sources.ms!;
    await expect(page.locator("[data-sample] [data-tr]").first()).toContainText(`versi ${src.version}`, { useInnerText: false });
  });

  test("quiz answer feedback shows the credit (ms)", async ({ page }) => {
    await page.goto("/ms/kuis?mode=sambung&scope=juz:30&n=5&d=mudah&seed=credit");
    await page.locator("button.opt").first().click();
    await expect(page.getByRole("status").filter({ hasText: "QuranEnc.com" })).toBeVisible();
  });

  test("a language still on AlQuran.cloud keeps its edition line and has no QuranEnc data", async ({ page }) => {
    await page.goto("/en/surah/al-fatihah");
    await expect(page.locator("html")).not.toHaveAttribute("data-tr-base", /.+/);
    await expect(page.locator("main")).toContainText("AlQuran.cloud");
  });

  test("no horizontal overflow at 360px for ms and ru", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const lang of ["ms", "ru"]) {
      await page.goto(`/${lang}/surah/al-baqarah`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over).toBeLessThanOrEqual(0);
    }
  });
});
