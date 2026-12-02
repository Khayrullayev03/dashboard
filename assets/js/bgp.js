// Uzbekistan's internet, live: BGP updates for every prefix registered to Uzbekistan, straight from
// RIPE RIS Live (route collectors all over the world), plus registry and routing-table counts from RIPEstat.
// The stream runs only while the block is on screen.
(function () {
  "use strict";

  const I18N = window.I18N;
  const box = document.querySelector("[data-bgp]");
  if (!I18N || !box || !("WebSocket" in window)) return;
  const { t } = I18N;
  const root = document.documentElement;

  const site = window.SITE_CONFIG || {};
  const FEEDS =
    site.supabaseUrl && site.supabaseKey ? `${site.supabaseUrl.replace(/\/+$/, "")}/functions/v1/feeds` : "";
  const RIS = "wss://ris-live.ripe.net/v1/ws/?client=khayrullayev03-portfolio";
  const GROUP_MS = 30000;
  const ROWS = 8;
  const SPARK = "▁▂▃▄▅▆▇█";

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const num = (n) => (n == null ? "—" : Number(n).toLocaleString(I18N.locale));
  const clock = (sec) =>
    new Date(sec * 1000).toLocaleTimeString(I18N.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  // ---------- static layout ----------
  const bar = el("div", "term-bar");
  const barState = el("span", "live is-off");
  bar.append(el("span", null, "~/info/bgp-uz"), barState);
  const lead = el("p", "bgp-lead");
  const facts = el("div", "bgp-facts");
  const meters = el("div", "bgp-meters");
  const spark = el("pre", "bgp-spark");
  spark.setAttribute("aria-hidden", "true");
  const rows = el("ol", "bgp-rows");
  box.append(bar, lead, facts, meters, spark, rows);

  // ---------- data ----------
  let net = null; // from feeds?src=uznet
  let netFailed = false;
  const names = new Map();
  const asked = new Set();
  let ws = null;
  let wanted = false;
  let visible = false;
  let retry = 0;
  let retryTimer = 0;
  let pingTimer = 0;
  let state = "idle"; // idle | connecting | live | lost | error
  const counters = { msgs: 0, ann: 0, wd: 0, peers: new Set(), prefixes: new Set(), since: 0 };
  const perSec = new Array(48).fill(0);
  let secAt = Math.floor(Date.now() / 1000);
  const groups = new Map(); // key -> row
  let order = [];

  async function loadNet() {
    if (net || !FEEDS) return;
    try {
      const headers = { apikey: site.supabaseKey };
      if (site.supabaseKey.startsWith("eyJ")) headers.Authorization = `Bearer ${site.supabaseKey}`;
      const res = await fetch(`${FEEDS}?src=uznet`, { headers });
      if (!res.ok) throw new Error(res.status);
      net = await res.json();
      Object.entries(net.names || {}).forEach(([asn, name]) => names.set(String(asn), tidy(name)));
      netFailed = false;
    } catch (e) {
      netFailed = true;
    }
    paint();
    if (wanted && visible) connect();
  }

  // "BRM-AS "Uzbektelekom" Joint Stock Company, UZ" -> "Uzbektelekom Joint Stock Company"
  function tidy(raw) {
    let s = String(raw || "").replace(/,\s*[A-Z]{2}$/, "");
    const parts = s.split(" ");
    if (parts.length > 1 && /^[A-Z0-9_.-]+$/i.test(parts[0]) && /[-_]|AS/i.test(parts[0])) s = parts.slice(1).join(" ");
    return s.replace(/"/g, "").trim() || String(raw || "");
  }

  // names for ASNs outside Uzbekistan, looked up once from RIPEstat
  function askName(asn) {
    asn = String(asn);
    if (names.has(asn) || asked.has(asn) || asked.size > 40) return;
    asked.add(asn);
    fetch(`https://stat.ripe.net/data/as-overview/data.json?resource=AS${asn}&sourceapp=khayrullayev03-portfolio`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const holder = d && d.data && d.data.holder;
        if (holder) {
          names.set(asn, tidy(holder));
          queue();
        }
      })
      .catch(() => {});
  }

  function connect() {
    if (ws || !net || !(net.prefixes || []).length) return;
    clearTimeout(retryTimer);
    state = "connecting";
    paint();
    try {
      ws = new WebSocket(RIS);
    } catch (e) {
      ws = null;
      state = "error";
      return paint();
    }
    ws.onopen = () => {
      state = "live";
      retry = 0;
      if (!counters.since) counters.since = Date.now();
      ws.send(
        JSON.stringify({
          type: "ris_subscribe",
          data: { type: "UPDATE", prefix: net.prefixes, moreSpecific: true },
        })
      );
      clearInterval(pingTimer);
      pingTimer = setInterval(() => ws && ws.readyState === 1 && ws.send('{"type":"ping","data":null}'), 30000);
      paint();
    };
    ws.onmessage = (m) => {
      let msg;
      try {
        msg = JSON.parse(m.data);
      } catch (e) {
        return;
      }
      if (msg.type === "ris_message" && msg.data && msg.data.type === "UPDATE") take(msg.data);
      else if (msg.type === "ris_error") state = "error";
    };
    ws.onclose = () => {
      ws = null;
      clearInterval(pingTimer);
      if (wanted && visible) {
        state = "lost";
        retry = Math.min(retry + 1, 6);
        retryTimer = setTimeout(connect, Math.min(30000, 1500 * 2 ** retry));
      } else state = "idle";
      paint();
    };
    ws.onerror = () => {};
  }

  function disconnect() {
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    if (ws) {
      ws.onclose = null;
      try {
        ws.close();
      } catch (e) {}
      ws = null;
    }
    state = "idle";
    paint();
  }

  const flat = (path) =>
    (path || []).map((hop) => (Array.isArray(hop) ? `{${hop.join(",")}}` : String(hop))).filter(Boolean);

  function take(d) {
    tick();
    counters.msgs++;
    perSec[perSec.length - 1]++;
    counters.peers.add(d.peer);
    const path = flat(d.path);
    const origin = path.length ? path[path.length - 1] : "";
    (d.announcements || []).forEach((a) =>
      (a.prefixes || []).forEach((p) => {
        counters.ann++;
        counters.prefixes.add(p);
        group("A", p, origin, path, d);
      })
    );
    (d.withdrawals || []).forEach((p) => {
      counters.wd++;
      counters.prefixes.add(p);
      group("W", p, "", [], d);
    });
    queue();
  }

  // The same change reaches dozens of collectors' peers within seconds: fold those into one row with a counter.
  function group(kind, prefix, origin, path, d) {
    const key = `${kind}|${prefix}|${origin}`;
    const now = Date.now();
    let row = groups.get(key);
    if (!row || now - row.last > GROUP_MS) {
      row = { kind, prefix, origin, path, host: d.host, first: d.timestamp, last: now, peers: new Set() };
      groups.set(key, row);
      order = [key, ...order.filter((k) => k !== key)].slice(0, 40);
      if (origin && !/^\{/.test(origin)) askName(origin);
    }
    row.last = now;
    row.peers.add(d.peer);
    if (kind === "A" && path.length) row.path = path;
  }

  function tick() {
    const s = Math.floor(Date.now() / 1000);
    const steps = Math.min(perSec.length, s - secAt);
    for (let i = 0; i < steps; i++) {
      perSec.shift();
      perSec.push(0);
    }
    if (steps > 0) secAt = s;
  }

  // AS path with prepends folded: 8193 8193 8193 -> 8193×3
  function pathText(path) {
    const out = [];
    path.forEach((asn) => {
      const last = out[out.length - 1];
      if (last && last.asn === asn) last.n++;
      else out.push({ asn, n: 1 });
    });
    return out.map((x) => (x.n > 1 ? `${x.asn}×${x.n}` : x.asn)).join(" ");
  }

  // ---------- render ----------
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      paint();
    }, 250);
  };

  function paint() {
    lead.textContent = t("bgp.lead");
    const labels = {
      idle: t("bgp.paused"),
      connecting: t("bgp.connecting"),
      live: "● live · RIPE RIS",
      lost: t("bgp.lost"),
      error: t("bgp.error"),
    };
    barState.textContent = labels[state];
    barState.classList.toggle("is-off", state !== "live");

    facts.textContent = "";
    if (net) {
      const reg = net.registered || {};
      const routed = net.routed || {};
      const date = routed.date ? new Date(routed.date).toLocaleDateString(I18N.locale) : "";
      facts.append(
        fact(num(reg.asns), t("bgp.asns"), t("bgp.registered")),
        fact(`${num(reg.v4)} / ${num(reg.v6)}`, t("bgp.blocks"), t("bgp.registered")),
        fact(`${num(routed.v4)} / ${num(routed.v6)}`, t("bgp.prefixes"), t("bgp.routed", { date })),
        fact(num(routed.asns), t("bgp.asnsRouted"), t("bgp.routed", { date }))
      );
    } else facts.append(el("p", "net-note", netFailed ? t("net.error") : t("net.loading")));

    tick();
    const minute = perSec.slice(-60).reduce((a, b) => a + b, 0);
    meters.textContent = "";
    meters.append(
      meter(num(counters.msgs), t("bgp.msgs")),
      meter(num(counters.ann), t("bgp.ann")),
      meter(num(counters.wd), t("bgp.wd")),
      meter(num(counters.prefixes.size), t("bgp.uniq")),
      meter(num(counters.peers.size), t("bgp.peers"))
    );
    const top = Math.max(1, ...perSec);
    spark.textContent = `${perSec.map((v) => (v ? SPARK[Math.min(7, Math.round((v / top) * 7))] : "·")).join("")}  ${t("bgp.rate", { n: minute })}`;

    rows.textContent = "";
    const shown = order
      .slice(0, ROWS)
      .map((k) => groups.get(k))
      .filter(Boolean);
    if (!shown.length)
      rows.append(el("li", "net-note", state === "live" ? t("bgp.waiting") : counters.msgs ? "" : t("bgp.waitStart")));
    shown.forEach((r) => {
      const li = el("li", `bgp-row is-${r.kind === "A" ? "ann" : "wd"}`);
      const who = r.origin ? names.get(String(r.origin)) : "";
      li.append(
        el("span", "bgp-time", clock(r.first)),
        el("span", "bgp-kind", r.kind === "A" ? t("bgp.annShort") : t("bgp.wdShort")),
        el("span", "bgp-prefix", r.prefix),
        el("span", "bgp-origin", r.kind === "A" ? `AS${r.origin}${who ? " · " + who : ""}` : t("bgp.wdLong")),
        el("span", "bgp-seen", t("bgp.seenBy", { n: r.peers.size }))
      );
      if (r.kind === "A" && r.path.length) {
        const p = el("span", "bgp-path", `${t("bgp.path")}: ${pathText(r.path)}`);
        p.title = r.path.map((a) => (names.get(a) ? `AS${a} ${names.get(a)}` : `AS${a}`)).join(" → ");
        li.append(p);
      }
      rows.append(li);
    });
  }

  function fact(value, label, sub) {
    const n = el("div", "bgp-fact");
    n.append(el("span", "bgp-fact-val", value), el("span", "bgp-fact-label", label), el("span", "bgp-fact-sub", sub));
    return n;
  }
  function meter(value, label) {
    const n = el("span", "bgp-meter");
    n.append(`${label}: `, el("b", null, value));
    return n;
  }

  // ---------- lifecycle ----------
  function sync() {
    const on = root.dataset.view === "checklist" && !document.hidden;
    wanted = on;
    if (on && visible) {
      if (!net) loadNet();
      else connect();
    } else if (ws) disconnect();
    paint();
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        sync();
      },
      { rootMargin: "200px" }
    ).observe(box);
  } else visible = true;
  document.addEventListener("pagechange", sync);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("langchange", paint);
  setInterval(() => wanted && visible && paint(), 1000);
  paint();
})();
