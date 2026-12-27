import { afterEach, describe, expect, it, vi } from "vitest";
import { loadTranslation, translationCredit } from "../../src/lib/quran/translation";

afterEach(() => vi.unstubAllGlobals());

const stubFetch = () => {
  const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ["x"] });
  vi.stubGlobal("fetch", f);
  return f;
};

describe("translation data base", () => {
  it("uses tr/<lang>/ without a page-provided base", async () => {
    const f = stubFetch();
    await loadTranslation("fr", 1);
    expect(f).toHaveBeenCalledWith("/data/v1/tr/fr/001.json");
    expect(translationCredit()).toBeUndefined();
  });

  it("uses the versioned QuranEnc directory and credit from <html> when present", async () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { trBase: "/data/v1/q/k/1.2.3/", trCredit: "T - version 1.2.3. Source: QuranEnc.com" } },
    });
    const f = stubFetch();
    await loadTranslation("ms", 2);
    expect(f).toHaveBeenCalledWith("/data/v1/q/k/1.2.3/002.json");
    expect(translationCredit()).toBe("T - version 1.2.3. Source: QuranEnc.com");
  });
});
