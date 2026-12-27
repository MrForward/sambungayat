import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { QE_API, QE_LIST, getJson, parseSura, pickVersion } from "./lib/quranenc";

// Fetches translations marked `provider: "quranenc"` in data/translations.json into git-ignored data/raw/qe.<key>.json.
// Never commit the output (IslamHouse: no full texts in repositories). `--missing-only` skips files already on disk,
// `--refresh` always refetches (use before a release, see docs/developer-guide.md).
const cfg = JSON.parse(await readFile("data/translations.json", "utf8")) as Record<string, { provider?: string; key?: string }>;
const keys = [...new Set(Object.values(cfg).filter((e) => e.provider === "quranenc").map((e) => e.key as string))];
const missingOnly = process.argv.includes("--missing-only");
// A truncated file (killed mid-write) counts as missing, so --missing-only refetches it.
const valid = (f: string) =>
  readFile(f, "utf8").then(
    (s) => Array.isArray((JSON.parse(s) as { suras?: unknown }).suras),
    () => false,
  );

if (keys.length) {
  const meta = JSON.parse(await readFile("data/raw/meta.json", "utf8")) as { data: { surahs: { references: { numberOfAyahs: number }[] } } };
  const counts = meta.data.surahs.references.map((r) => r.numberOfAyahs);
  await mkdir("data/raw", { recursive: true });
  for (const key of keys) {
    const out = `data/raw/qe.${key}.json`;
    if (missingOnly && (await valid(out))) continue;
    const before = pickVersion(await getJson(QE_LIST), key);
    const suras: string[][] = [];
    for (let n = 1; n <= 114; n++) {
      suras.push(parseSura(await getJson(`${QE_API}/translation/sura/${key}/${n}`), n, counts[n - 1]!));
      await new Promise((r) => setTimeout(r, 1000)); // rate limit is undocumented: 1 request per second
    }
    const after = pickVersion(await getJson(QE_LIST), key);
    if (after.version !== before.version) throw new Error(`${key}: version changed during fetch (${before.version} -> ${after.version}), rerun`);
    await writeFile(`${out}.tmp`, JSON.stringify({ key, version: after.version, title: after.title, fetchedAt: new Date().toISOString(), suras }));
    await rename(`${out}.tmp`, out); // atomic: never leave a half-written file behind
    console.log(`saved ${out} (version ${after.version})`);
  }
}
