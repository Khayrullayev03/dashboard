// Public feeds for the site, cached in public.feed_cache, so visitors never call
// third-party APIs directly: no per-visitor rate limits, no blocks, no CORS surprises.
//   GET /functions/v1/feeds?src=isc       → { level, date, ports[], ips[] }
//   GET /functions/v1/feeds?src=vulns     → { cves[], top[], total, hot }
//   GET /functions/v1/feeds?src=status    → { services[] }            status pages of popular services
//   GET /functions/v1/feeds?src=uznet     → { stats, prefixes[], names }  Uzbekistan in the global routing table
//   GET /functions/v1/feeds?src=sats      → { sats[] }                 ISS, Tiangong and bright satellites (TLE)
//   GET /functions/v1/feeds?src=starlink  → { sats[] }                 all Starlink satellites (TLE)
// A stale copy is served at once while a fresh one is fetched in the background.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = Deno.env.get("SUPABASE_URL") ?? "";
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const UA = "khayrullayev03-portfolio/1.0 (+https://khayrullayev03.github.io/dashboard/)";
const TTL: Record<string, number> = {
  isc: 30 * 60,
  vulns: 60 * 60,
  status: 2 * 60,
  uznet: 6 * 60 * 60,
  // CelesTrak updates orbits a few times a day and asks clients not to download a group more than once per 2 hours
  sats: 6 * 60 * 60,
  starlink: 6 * 60 * 60,
};
// How long past its TTL a copy may still be served (marked stale) while a fresh one loads in the background.
// Older than that, the request waits for fresh data; the old copy is only a fallback when the source is down.
const STALE_OK: Record<string, number> = {
  isc: 60 * 60,
  vulns: 6 * 60 * 60,
  status: 5 * 60,
  uznet: 24 * 60 * 60,
  sats: 3 * 24 * 60 * 60,
  starlink: 3 * 24 * 60 * 60,
};
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type Json = Record<string, unknown>;

async function get(url: string, ms = 12000): Promise<Response> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json, text/plain, */*" },
    redirect: "follow",
    signal: AbortSignal.timeout(ms),
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}
const getJSON = async (url: string, ms?: number): Promise<any> => (await get(url, ms)).json();
const getText = async (url: string, ms?: number): Promise<string> => (await get(url, ms)).text();

async function isc(): Promise<Json> {
  const base = "https://isc.sans.edu/api/";
  const [infocon, ports, ips] = await Promise.all([
    getJSON(base + "infocon?json"),
    getJSON(base + "topports/records/8?json"),
    getJSON(base + "sources/attacks/6?json").catch(() => []),
  ]);
  const portList = Object.keys(ports)
    .filter((k) => /^\d+$/.test(k))
    .map((k) => ({ targetport: ports[k].targetport, records: ports[k].records }));
  return {
    level: String(infocon.status || "green").toLowerCase(),
    date: ports.date ?? null,
    ports: portList,
    ips: Array.isArray(ips) ? ips.slice(0, 6).map((r: any) => ({ ip: r.ip, attacks: r.attacks })) : [],
  };
}

async function vulns(): Promise<Json> {
  const day = 86400000;
  const iso = (d: Date) => d.toISOString().slice(0, 23);
  const end = new Date();
  const start = new Date(end.getTime() - 2 * day);
  const base = `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${iso(start)}&pubEndDate=${iso(end)}`;
  const [head, epss] = await Promise.all([
    getJSON(`${base}&resultsPerPage=1`),
    getJSON("https://api.first.org/data/v1/epss?epss-gt=0.9&limit=200"),
  ]);
  const total = head.totalResults || 0;
  const list = await getJSON(`${base}&resultsPerPage=8&startIndex=${Math.max(0, total - 8)}`);
  const cves = (list.vulnerabilities || [])
    .map((v: any) => v.cve)
    .reverse()
    .map((c: any) => {
      const m = c.metrics || {};
      const key = ["cvssMetricV40", "cvssMetricV31", "cvssMetricV30", "cvssMetricV2"].find((k) => m[k] && m[k].length);
      const data = key ? m[key][0].cvssData || {} : {};
      const desc = (c.descriptions || []).find((d: any) => d.lang === "en") || (c.descriptions || [])[0] || {};
      return {
        id: c.id,
        score: data.baseScore,
        severity: String(data.baseSeverity || (key ? m[key][0].baseSeverity : "") || "").toUpperCase(),
        published: c.published,
        text: String(desc.value || "").slice(0, 400),
      };
    });
  const order = (id: string) => {
    const [, year, n] = String(id).split("-");
    return Number(year) * 1e7 + Number(n);
  };
  const top = (epss.data || [])
    .sort((a: any, b: any) => order(b.cve) - order(a.cve))
    .slice(0, 8)
    .map((r: any) => ({ cve: r.cve, epss: r.epss, percentile: r.percentile, date: r.date }));
  return { cves, top, total, hot: epss.total || top.length };
}

// ---------- status pages ----------
type State = "ok" | "minor" | "major" | "maintenance" | "unknown";
type Issue = { name: string; status?: string; updated?: string | null; url?: string | null };
type Service = {
  id: string;
  name: string;
  url: string;
  state: State;
  note?: string;
  updated?: string | null;
  issues: Issue[];
  degraded?: string[];
  degradedCount?: number;
  extra?: Json;
};

const SERVICES: [string, string, string, string][] = [
  ["ringcentral", "RingCentral", "https://status.ringcentral.com", "ringcentral"],
  ["zoom", "Zoom", "https://www.zoomstatus.com", "statuspage"],
  ["slack", "Slack", "https://slack-status.com", "slack"],
  ["discord", "Discord", "https://discordstatus.com", "statuspage"],
  ["teamviewer", "TeamViewer", "https://status.teamviewer.com", "statuspage"],
  ["anydesk", "AnyDesk", "https://status.anydesk.com", "statuspage"],
  ["cloudflare", "Cloudflare", "https://www.cloudflarestatus.com", "statuspage"],
  ["github", "GitHub", "https://www.githubstatus.com", "statuspage"],
  ["openai", "ChatGPT / OpenAI", "https://status.openai.com", "statuspage"],
  ["claude", "Claude", "https://status.claude.com", "statuspage"],
  ["dropbox", "Dropbox", "https://status.dropbox.com", "statuspage"],
  ["gcloud", "Google Cloud", "https://status.cloud.google.com", "gcloud"],
  ["digitalocean", "DigitalOcean", "https://status.digitalocean.com", "statuspage"],
];

const OPEN = new Set(["investigating", "identified", "monitoring", "in_progress", "verifying"]);

async function statuspage(base: string, id: string): Promise<Partial<Service>> {
  const d = await getJSON(`${base}/api/v2/summary.json`, 8000);
  const ind = String(d.status?.indicator || "");
  const state: State =
    ind === "none"
      ? "ok"
      : ind === "minor"
        ? "minor"
        : ind === "major" || ind === "critical"
          ? "major"
          : ind === "maintenance"
            ? "maintenance"
            : "unknown";
  const issues: Issue[] = [
    ...(d.incidents || [])
      .filter((i: any) => OPEN.has(String(i.status)))
      .map((i: any) => ({ name: i.name, status: i.status, updated: i.updated_at, url: i.shortlink || null })),
    ...(d.scheduled_maintenances || [])
      .filter((m: any) => m.status === "in_progress")
      .map((m: any) => ({ name: m.name, status: "maintenance", updated: m.updated_at, url: m.shortlink || null })),
  ].slice(0, 4);
  const broken = (d.components || []).filter((c: any) => !c.group && c.status && c.status !== "operational");
  const out: Partial<Service> = {
    state,
    note: d.status?.description || "",
    updated: d.page?.updated_at || null,
    issues,
    degraded: broken.slice(0, 5).map((c: any) => `${c.name}: ${String(c.status).replace(/_/g, " ")}`),
    degradedCount: broken.length,
  };
  if (id === "cloudflare") {
    const tas = (d.components || []).find((c: any) => /\(TAS\)/.test(c.name || ""));
    if (tas) out.extra = { tashkent: tas.status };
  }
  return out;
}

async function slack(base: string): Promise<Partial<Service>> {
  const d = await getJSON(`${base}/api/v2.0.0/current`, 8000);
  const list = d.active_incidents || [];
  const types = list.map((i: any) => String(i.type));
  const state: State = !list.length ? "ok" : types.includes("outage") ? "major" : "minor";
  return {
    state,
    note: String(d.status || ""),
    updated: d.date_updated || null,
    issues: list
      .slice(0, 4)
      .map((i: any) => ({ name: i.title, status: i.type, updated: i.date_updated, url: i.url || null })),
  };
}

async function gcloud(base: string): Promise<Partial<Service>> {
  const list = await getJSON(`${base}/incidents.json`, 8000);
  const open = (Array.isArray(list) ? list : []).filter((i: any) => !i.end);
  const state: State = !open.length ? "ok" : open.some((i: any) => i.severity === "high") ? "major" : "minor";
  const latest =
    (Array.isArray(list) ? list : [])
      .map((i: any) => i.modified)
      .sort()
      .pop() || null;
  return {
    state,
    note: open.length ? `${open.length} open incident(s)` : "No open incidents",
    updated: latest,
    issues: open.slice(0, 4).map((i: any) => ({
      name: String(i.external_desc || "").slice(0, 200),
      status: i.severity,
      updated: i.modified,
      url: i.uri ? `${base}/${i.uri}` : null,
    })),
  };
}

async function ringcentral(base: string): Promise<Partial<Service>> {
  const list = await getJSON(`${base}/status.json`, 8000);
  const items = Array.isArray(list) ? list : [];
  if (!items.length) throw new Error("empty");
  const bad = items.filter((x: any) => String(x.level) !== "Good");
  const rank = (lv: string): State =>
    /maint/i.test(lv) ? "maintenance" : /minor|warning|degrad/i.test(lv) ? "minor" : "major";
  const order: State[] = ["maintenance", "minor", "major"];
  const state: State = bad.length
    ? bad.map((x: any) => rank(String(x.level))).sort((a: State, b: State) => order.indexOf(b) - order.indexOf(a))[0]
    : "ok";
  return {
    state,
    note: bad.length ? `${bad.length} of ${items.length} checks not Good` : `All ${items.length} checks Good`,
    updated: null,
    issues: bad.slice(0, 4).map((x: any) => {
      const alert = (x.alerts || [])[0] || {};
      const title = alert.title || alert.subject || alert.name || alert.message || "";
      return { name: `${x.service} (${x.region}): ${x.level}${title ? ` — ${String(title).slice(0, 160)}` : ""}` };
    }),
  };
}

const PARSERS: Record<string, (base: string, id: string) => Promise<Partial<Service>>> = {
  statuspage,
  slack,
  gcloud,
  ringcentral,
};

async function status(): Promise<Json> {
  const services = await Promise.all(
    SERVICES.map(async ([id, name, url, kind]) => {
      try {
        const part = await PARSERS[kind](url, id);
        return { id, name, url, issues: [], ...part, checked: true } as Service;
      } catch (_e) {
        return { id, name, url, state: "unknown", issues: [], checked: false } as unknown as Service;
      }
    })
  );
  return { services };
}

// ---------- Uzbekistan in the global routing table ----------
async function uznet(): Promise<Json> {
  const app = "&sourceapp=khayrullayev03-portfolio";
  const since = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10);
  const [list, stats, names] = await Promise.all([
    getJSON(`https://stat.ripe.net/data/country-resource-list/data.json?resource=UZ&v4_format=prefix${app}`, 20000),
    getJSON(
      `https://stat.ripe.net/data/country-resource-stats/data.json?resource=UZ&resolution=1d&starttime=${since}${app}`,
      20000
    ),
    getText("https://ftp.ripe.net/ripe/asnames/asn.txt", 30000).catch(() => ""),
  ]);
  const res = list.data?.resources || {};
  const asns: string[] = (res.asn || []).map(String);
  const want = new Set(asns);
  const nameMap: Record<string, string> = {};
  for (const line of names.split("\n")) {
    const sp = line.indexOf(" ");
    if (sp < 1) continue;
    const asn = line.slice(0, sp);
    if (!want.has(asn) && !line.endsWith(", UZ")) continue;
    nameMap[asn] = line.slice(sp + 1).trim();
  }
  const last = (stats.data?.stats || []).filter((s: any) => s.v4_prefixes_ris >= 0).pop() || {};
  return {
    registered: { asns: asns.length, v4: (res.ipv4 || []).length, v6: (res.ipv6 || []).length },
    routed: {
      v4: last.v4_prefixes_ris ?? null,
      v6: last.v6_prefixes_ris ?? null,
      asns: last.asns_ris ?? null,
      date: last.stats_date ?? null,
    },
    prefixes: [...(res.ipv4 || []), ...(res.ipv6 || [])],
    names: nameMap,
  };
}

// ---------- satellites (CelesTrak TLE) ----------
function parseTLE(text: string, group: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);
  const out: string[][] = [];
  for (let i = 0; i + 2 < lines.length; i += 3) {
    const [name, l1, l2] = [lines[i], lines[i + 1], lines[i + 2]];
    if (!l1 || !l2 || !l1.startsWith("1 ") || !l2.startsWith("2 ")) continue;
    out.push([name.trim(), l1, l2, group]);
  }
  return out;
}

const CELESTRAK = "https://celestrak.org/NORAD/elements/gp.php";

async function sats(): Promise<Json> {
  const [stations, visual] = await Promise.all([
    getText(`${CELESTRAK}?GROUP=stations&FORMAT=tle`, 30000),
    getText(`${CELESTRAK}?GROUP=visual&FORMAT=tle`, 30000),
  ]);
  const seen = new Set<string>();
  const all: string[][] = [];
  for (const row of [...parseTLE(stations, "station"), ...parseTLE(visual, "visual")]) {
    const id = row[1].slice(2, 7);
    if (seen.has(id)) continue;
    seen.add(id);
    all.push(row);
  }
  if (!all.length) throw new Error("no TLE");
  return { sats: all };
}

async function starlink(): Promise<Json> {
  const text = await getText(`${CELESTRAK}?GROUP=starlink&FORMAT=tle`, 60000);
  const rows = parseTLE(text, "starlink").map(([n, l1, l2]) => [n, l1, l2]);
  if (rows.length < 100) throw new Error("too few");
  return { sats: rows };
}

const BUILD: Record<string, () => Promise<Json>> = { isc, vulns, status, uznet, sats, starlink };

async function readCache(key: string): Promise<{ data: Json; fetched_at: string } | null> {
  if (!API || !KEY) return null;
  const res = await fetch(`${API}/rest/v1/feed_cache?key=eq.${key}&select=data,fetched_at`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

async function writeCache(key: string, data: Json, fetchedAt: string) {
  if (!API || !KEY) return;
  const res = await fetch(`${API}/rest/v1/feed_cache`, {
    method: "POST",
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({ key, data, fetched_at: fetchedAt }),
  });
  if (!res.ok) throw new Error(`cache write ${res.status}`);
}

function reply(body: Json, status = 200, maxAge = 0) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json",
      "Cache-Control": `public, max-age=${Math.max(0, Math.floor(Math.min(maxAge, 300)))}`,
    },
  });
}

// one refresh per source at a time inside this worker
const refreshing = new Map<string, Promise<{ data: Json; fetchedAt: string }>>();
function refresh(src: string) {
  let job = refreshing.get(src);
  if (!job) {
    job = (async () => {
      const data = await BUILD[src]();
      const fetchedAt = new Date().toISOString();
      await writeCache(src, data, fetchedAt).catch(() => {});
      return { data, fetchedAt };
    })().finally(() => refreshing.delete(src));
    refreshing.set(src, job);
  }
  return job;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "GET") return reply({ error: "method" }, 405);
  const src = new URL(req.url).searchParams.get("src") ?? "";
  if (!BUILD[src]) return reply({ error: "unknown src" }, 400);

  const hit = await readCache(src).catch(() => null);
  const age = hit ? (Date.now() - Date.parse(hit.fetched_at)) / 1000 : Infinity;
  if (hit && age < TTL[src])
    return reply({ ...hit.data, fetched_at: hit.fetched_at, cached: true }, 200, TTL[src] - age);

  if (hit && age < TTL[src] + STALE_OK[src]) {
    // slightly stale: answer now with the old copy (marked stale) and refresh in the background
    const job = refresh(src).catch(() => null);
    // @ts-ignore EdgeRuntime is provided by Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job);
    return reply({ ...hit.data, fetched_at: hit.fetched_at, stale: true }, 200, 30);
  }

  try {
    const { data, fetchedAt } = await refresh(src);
    return reply({ ...data, fetched_at: fetchedAt }, 200, TTL[src]);
  } catch (_e) {
    if (hit) return reply({ ...hit.data, fetched_at: hit.fetched_at, stale: true }, 200, 30);
    return reply({ error: "upstream unavailable" }, 502);
  }
});
