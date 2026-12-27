import { describe, expect, it } from "vitest";
import { getJson, parseSura, pickVersion, type FetchLike } from "../../scripts/lib/quranenc";

const res = (status: number, body = "{}", retryAfter?: string) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (n: string) => (n === "retry-after" ? (retryAfter ?? null) : null) },
  text: async () => body,
});

describe("quranenc helpers", () => {
  it("picks version and title, fails on unknown key", () => {
    const list = { translations: [{ key: "a", version: "1.0.2", title: "A title" }] };
    expect(pickVersion(list, "a")).toEqual({ version: "1.0.2", title: "A title" });
    expect(() => pickVersion(list, "b")).toThrow();
    expect(() => pickVersion({}, "a")).toThrow();
    expect(() => pickVersion({ translations: [{ key: "a", version: "../x", title: "T" }] }, "a")).toThrow(/version/);
    expect(() => pickVersion(list, "../a")).toThrow(/bad/);
  });

  it("parses a sura verbatim and rejects bad data", () => {
    const rows = [
      { sura: "1", aya: "1", translation: " one " },
      { sura: "1", aya: "2", translation: "two" },
    ];
    expect(parseSura({ result: rows }, 1, 2)).toEqual([" one ", "two"]);
    expect(() => parseSura({ result: rows }, 1, 3)).toThrow(/expected 3/);
    expect(() => parseSura({ result: [rows[1], rows[0]] }, 1, 2)).toThrow(/numbering/);
    expect(() => parseSura({ result: [rows[0], { ...rows[1], translation: " " }] }, 1, 2)).toThrow(/empty/);
  });

  it("retries 429 honoring Retry-After, stops on 404", async () => {
    const waits: number[] = [];
    const seq = [res(429, "{}", "2"), res(200, '{"ok":1}')];
    const f: FetchLike = async () => seq.shift()!;
    expect(await getJson("u", { fetchImpl: f, sleep: async (ms) => void waits.push(ms) })).toEqual({ ok: 1 });
    expect(waits).toEqual([2000]);
    let calls = 0;
    const f404: FetchLike = async () => (calls++, res(404));
    await expect(getJson("u", { fetchImpl: f404, sleep: async () => {} })).rejects.toThrow(/404/);
    expect(calls).toBe(1);
  });
});
