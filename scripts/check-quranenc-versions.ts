import { readFile } from "node:fs/promises";
import { QE_LIST, getJson, pickVersion } from "./lib/quranenc";

// Compares the version in each local data/raw/qe.<key>.json with the latest on QuranEnc. Exit 1 when behind or missing.
const cfg = JSON.parse(await readFile("data/translations.json", "utf8")) as Record<string, { provider?: string; key?: string }>;
const keys = [...new Set(Object.values(cfg).filter((e) => e.provider === "quranenc").map((e) => e.key as string))];
let behind = false;
if (keys.length) {
  const list = await getJson(QE_LIST);
  for (const key of keys) {
    const latest = pickVersion(list, key).version;
    let local = "(missing)";
    try {
      local = (JSON.parse(await readFile(`data/raw/qe.${key}.json`, "utf8")) as { version: string }).version;
    } catch {
      /* not fetched yet */
    }
    const ok = local === latest;
    if (!ok) behind = true;
    console.log(`${ok ? "ok    " : "BEHIND"} ${key}: local ${local}, latest ${latest}`);
  }
}
if (behind) process.exit(1);
