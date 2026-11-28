// Who is on the site right now: Supabase Realtime presence over a raw Phoenix websocket.
// Every open tab joins the "online" channel with a tiny public card (page, city, device), and the
// Info page shows the live list and a feed of joins, leaves and page changes. Nothing is stored:
// a card disappears the moment its tab closes.
(function () {
  "use strict";

  const site = window.SITE_CONFIG || {};
  const I18N = window.I18N;
  if (!site.supabaseUrl || !site.supabaseKey || !I18N || !("WebSocket" in window)) return;
  const { t } = I18N;
  const root = document.documentElement;

  const PAGES = ["home", "services", "voip", "about", "info", "guests", "contact"];
  const NAV = {
    home: "nav.main",
    services: "nav.services",
    voip: "nav.voip",
    about: "nav.about",
    info: "nav.info",
    guests: "nav.guests",
    contact: "nav.contact",
  };
  const URL =
    site.supabaseUrl.replace(/^http/, "ws").replace(/\/+$/, "") +
    "/realtime/v1/websocket?apikey=" +
    encodeURIComponent(site.supabaseKey) +
    "&vsn=1.0.0";
  const TOPIC = "realtime:online";
  const HIDE_AFTER = 3 * 60 * 1000;

  const rand = () => Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 10);
  let visitor = "";
  try {
    visitor = localStorage.getItem("visitorId") || "";
    if (!/^[0-9a-f]{16}$/.test(visitor)) {
      visitor = rand().slice(0, 16).padEnd(16, "0");
      localStorage.setItem("visitorId", visitor);
    }
  } catch (e) {
    visitor = rand().slice(0, 16).padEnd(16, "0");
  }

  const mobile = window.matchMedia("(pointer: coarse)").matches || /Mobi|Android/i.test(navigator.userAgent);
  const page = () => (PAGES.includes(root.dataset.view) ? root.dataset.view : "home");
  const me = { p: page(), c: "", cc: "", d: mobile ? "m" : "d", s: Date.now() };

  // City and country from the site's IP lookup (geo.js, once per session). Approximate; with a VPN it is the
  // VPN server's city. If the lookup fails, no city is shown rather than a guess.
  async function locate() {
    try {
      const g = window.GEO ? await window.GEO.locate() : null;
      if (g && g.source === "ip") return { c: clean(g.city), cc: clean(g.cc, 3).toUpperCase() };
    } catch (e) {}
    return { c: "", cc: "" };
  }

  function clean(v, max = 40) {
    return String(v == null ? "" : v)
      .replace(/[\u0000-\u001f\u007f<>]/g, "")
      .trim()
      .slice(0, max);
  }

  // ---------- realtime connection ----------
  let ws = null;
  let ref = 0;
  let joined = false;
  let heartbeat = 0;
  let retry = 0;
  let retryTimer = 0;
  let hiddenTimer = 0;
  let status = "idle"; // idle | connecting | live | offline
  const state = new Map(); // key -> metas[]
  const feed = [];
  const listeners = new Set();

  const send = (topic, event, payload) => {
    if (!ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: "1" }));
  };
  const track = () => joined && send(TOPIC, "presence", { type: "presence", event: "track", payload: { ...me } });
  const notify = () => listeners.forEach((fn) => fn());

  function connect() {
    if (ws || document.hidden) return;
    clearTimeout(retryTimer);
    status = "connecting";
    notify();
    try {
      ws = new WebSocket(URL);
    } catch (e) {
      ws = null;
      return schedule();
    }
    ref = 0;
    joined = false;
    ws.onopen = () => {
      send(TOPIC, "phx_join", {
        config: { presence: { key: visitor }, broadcast: { self: false, ack: false }, private: false },
      });
      clearInterval(heartbeat);
      heartbeat = setInterval(() => send("phoenix", "heartbeat", {}), 25000);
    };
    ws.onmessage = (m) => {
      let msg;
      try {
        msg = JSON.parse(m.data);
      } catch (e) {
        return;
      }
      if (msg.topic !== TOPIC) return;
      if (msg.event === "phx_reply" && msg.ref === "1") {
        if (msg.payload && msg.payload.status === "ok") {
          joined = true;
          retry = 0;
          status = "live";
          track();
          notify();
        } else close(true);
      } else if (msg.event === "presence_state") {
        state.clear();
        Object.entries(msg.payload || {}).forEach(([key, v]) => state.set(key, (v && v.metas) || []));
        notify();
      } else if (msg.event === "presence_diff") {
        applyDiff(msg.payload || {});
        notify();
      } else if (msg.event === "phx_error" || msg.event === "phx_close") close(true);
    };
    ws.onclose = () => close(true);
    ws.onerror = () => {};
  }

  function close(reconnect) {
    clearInterval(heartbeat);
    if (ws) {
      ws.onclose = ws.onmessage = ws.onerror = null;
      try {
        ws.close();
      } catch (e) {}
    }
    ws = null;
    joined = false;
    state.clear();
    status = reconnect && !document.hidden ? "offline" : "idle";
    notify();
    if (reconnect && !document.hidden) schedule();
  }

  function schedule() {
    clearTimeout(retryTimer);
    retry = Math.min(retry + 1, 6);
    retryTimer = setTimeout(connect, Math.min(30000, 1500 * 2 ** retry));
  }

  const latest = (metas) => metas.reduce((a, b) => ((b.s || 0) > (a.s || 0) ? b : a), metas[0]);

  function applyDiff({ joins = {}, leaves = {} }) {
    const keys = new Set([...Object.keys(joins), ...Object.keys(leaves)]);
    keys.forEach((key) => {
      const before = (state.get(key) || []).slice();
      let metas = before.slice();
      const gone = new Set(((leaves[key] && leaves[key].metas) || []).map((m) => m.phx_ref));
      metas = metas.filter((m) => !gone.has(m.phx_ref));
      ((joins[key] && joins[key].metas) || []).forEach((m) => {
        if (!metas.some((x) => x.phx_ref === m.phx_ref)) metas.push(m);
      });
      if (metas.length) state.set(key, metas);
      else state.delete(key);
      if (key === visitor) return;
      const was = before.length ? card(latest(before)) : null;
      const now = metas.length ? card(latest(metas)) : null;
      if (!was && now) log("joined", now);
      else if (was && !now) log("left", was);
      else if (was && now && was.p !== now.p) log("moved", now);
    });
  }

  function log(kind, who) {
    feed.unshift({ kind, who, at: Date.now() });
    feed.length = Math.min(feed.length, 12);
  }

  // A card from someone else's tab: only known pages and short plain strings are kept.
  function card(m) {
    return {
      p: PAGES.includes(m && m.p) ? m.p : "home",
      c: clean(m && m.c),
      cc: clean(m && m.cc, 3).toUpperCase(),
      d: m && m.d === "m" ? "m" : "d",
      s: Number.isFinite(m && m.s) ? Math.min(m.s, Date.now()) : Date.now(),
    };
  }

  document.addEventListener("pagechange", () => {
    me.p = page();
    track();
  });
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hiddenTimer);
    if (document.hidden) hiddenTimer = setTimeout(() => close(false), HIDE_AFTER);
    else connect();
  });

  function start() {
    locate().then((geo) => {
      me.c = geo.c;
      me.cc = geo.cc;
      track();
      notify();
    });
    connect();
  }
  if (document.readyState === "complete") setTimeout(start, 2500);
  else window.addEventListener("load", () => setTimeout(start, 2500), { once: true });

  // ---------- Info page block ----------
  const box = document.querySelector("[data-online]");
  if (!box) return;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const place = (c) => [c.c || t("online.unknownCity"), c.cc].filter(Boolean).join(", ");
  const label = (c) => `${place(c)} · ${t(c.d === "m" ? "online.mobile" : "online.desktop")}`;
  const pageName = (p) => t(NAV[p] || "nav.main");
  const ago = (ms) => {
    const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 60) return t("online.sec", { n: s });
    const m = Math.round(s / 60);
    return m < 60 ? t("online.min", { n: m }) : t("online.hour", { n: Math.floor(m / 60) });
  };
  const clock = (ms) =>
    new Date(ms).toLocaleTimeString(I18N.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const bar = el("div", "term-bar");
  const barState = el("span", "live");
  bar.append(el("span", null, "~/info/online"), barState);
  const head = el("div", "online-head");
  const count = el("span", "online-count");
  const countLabel = el("span", "online-count-label");
  head.append(count, countLabel);
  const body = el("div", "online-body");
  const list = el("ul", "online-list");
  const feedBox = el("ol", "online-feed");
  feedBox.setAttribute("aria-live", "polite");
  body.append(list, feedBox);
  const note = el("p", "net-note online-note");
  box.append(bar, head, body, note);

  let renderQueued = false;
  function render() {
    renderQueued = false;
    if (root.dataset.view !== "info") return;
    const people = [...state.entries()].map(([key, metas]) => ({ key, c: card(latest(metas)), tabs: metas.length }));
    const meCard = card(me);
    if (!people.some((x) => x.key === visitor) && status === "live") people.push({ key: visitor, c: meCard, tabs: 1 });
    people.sort((a, b) => (a.key === visitor ? -1 : b.key === visitor ? 1 : a.c.s - b.c.s));

    barState.textContent =
      status === "live"
        ? "● live · Supabase Realtime"
        : status === "offline"
          ? t("online.offline")
          : t("online.connecting");
    barState.classList.toggle("is-off", status !== "live");
    count.textContent = status === "live" ? String(people.length) : "—";
    countLabel.textContent = t("online.now");

    list.textContent = "";
    people.slice(0, 14).forEach((x) => {
      const li = el("li", "online-row" + (x.key === visitor ? " is-me" : ""));
      li.append(
        el("span", "online-who", x.key === visitor ? t("online.you") : t("online.guest")),
        el("span", "online-place", label(x.c)),
        el("span", "online-page", t("online.on", { page: pageName(x.c.p) })),
        el("span", "online-time", ago(x.c.s))
      );
      list.append(li);
    });
    if (people.length > 14) list.append(el("li", "online-more", t("online.more", { n: people.length - 14 })));

    feedBox.textContent = "";
    if (!feed.length) feedBox.append(el("li", "online-empty", t("online.feedEmpty")));
    feed.slice(0, 8).forEach((e) => {
      const who = `${t("online.guest")} (${place(e.who)})`;
      const text =
        e.kind === "joined"
          ? t("online.joined", { who, page: pageName(e.who.p) })
          : e.kind === "left"
            ? t("online.left", { who })
            : t("online.moved", { who, page: pageName(e.who.p) });
      const li = el("li", `online-event is-${e.kind}`);
      li.append(el("span", "online-clock", clock(e.at)), el("span", null, text));
      feedBox.append(li);
    });

    note.textContent = `${t("online.youAre", { who: `${label(meCard)} · ${t("online.on", { page: pageName(meCard.p) })}` })} ${t("online.note")}`;
  }
  const queue = () => {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(render);
  };
  listeners.add(queue);
  setInterval(() => root.dataset.view === "info" && !document.hidden && queue(), 10000);
  document.addEventListener("pagechange", queue);
  document.addEventListener("langchange", queue);
  queue();
})();
