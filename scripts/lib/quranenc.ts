// QuranEnc (IslamHouse) API helpers. Pure where possible so tests can inject fetch/sleep.
// Terms: no modification of the text, credit the source and version (docs/data-licenses.md).
export const QE_API = "https://quranenc.com/api/v1";
// `?all=1` is not in the public docs: without it the list omits editions published only through the sura API
// (malay_basumayyah, russian_rwwad, russian_aboadel), which is how IslamHouse gave them to us (checked 2026-12-27).
export const QE_LIST = `${QE_API}/translations/list?all=1`;

export type QeListItem = { key: string; version: string; title: string; language_iso_code?: string };
export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; headers: { get(n: string): string | null }; text(): Promise<string> }>;

type Deps = { fetchImpl?: FetchLike; sleep?: (ms: number) => Promise<void> };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** GET json with backoff on 429/5xx (honors Retry-After). Other statuses fail at once. */
export async function getJson(url: string, deps: Deps = {}, attempts = 4): Promise<unknown> {
  const doFetch: FetchLike = deps.fetchImpl ?? ((u) => fetch(u, { signal: AbortSignal.timeout(60_000) }));
  const sleep = deps.sleep ?? wait;
  let last = "";
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await doFetch(url);
      if (res.ok) return JSON.parse(await res.text()) as unknown;
      last = `HTTP ${res.status}`;
      if (res.status !== 429 && res.status < 500) break;
      const ra = Number(res.headers.get("retry-after"));
      if (i < attempts) await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 1000 * 2 ** i);
    } catch (err) {
      last = String(err);
      if (i < attempts) await sleep(1000 * 2 ** i);
    }
  }
  throw new Error(`giving up on ${url}: ${last}`);
}

/** Latest version and title of one translation key from /translations/list. */
export function pickVersion(list: unknown, key: string): { version: string; title: string } {
  const items = (list as { translations?: QeListItem[] } | null)?.translations;
  if (!Array.isArray(items)) throw new Error("unexpected /translations/list shape");
  const it = items.find((x) => x.key === key);
  if (!/^[a-z0-9_]+$/.test(key)) throw new Error(`bad QuranEnc key: ${key}`);
  if (!it || !it.version || !it.title) throw new Error(`QuranEnc key not found or incomplete: ${key}`);
  // The version becomes a directory name and a URL segment: accept dotted digits only.
  if (!/^\d+(\.\d+)*$/.test(String(it.version))) throw new Error(`${key}: unexpected version ${String(it.version)}`);
  return { version: String(it.version), title: String(it.title) };
}

/** Ayah texts of one surah, stored verbatim; checks count, numbering and empty text. */
export function parseSura(json: unknown, surah: number, expected: number): string[] {
  const rows = (json as { result?: { sura: string; aya: string; translation: unknown }[] } | null)?.result;
  if (!Array.isArray(rows)) throw new Error(`surah ${surah}: unexpected shape`);
  if (rows.length !== expected) throw new Error(`surah ${surah}: expected ${expected} ayat, got ${rows.length}`);
  return rows.map((r, i) => {
    if (Number(r.sura) !== surah || Number(r.aya) !== i + 1) throw new Error(`surah ${surah}: bad numbering at ${i + 1}`);
    if (typeof r.translation !== "string" || !r.translation.trim()) throw new Error(`surah ${surah}:${i + 1}: empty translation`);
    return r.translation;
  });
}
