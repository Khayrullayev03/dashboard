(function () {
  "use strict";

  const I18N = window.I18N;
  const page = document.querySelector('[data-page="info"]');
  if (!I18N || !page) return;
  const { t } = I18N;

  const frameBox = page.querySelector("[data-net-frame]");
  // the attack map lives on Info, the daily attack summary on the checklist page
  const statsRoot = document.querySelector("[data-net-stats]");

  const API = "https://isc.sans.edu/api/";
  const PORTS = {
    21: "FTP",
    22: "SSH",
    23: "Telnet",
    25: "SMTP",
    53: "DNS",
    80: "HTTP",
    81: "HTTP-alt",
    110: "POP3",
    123: "NTP",
    135: "MS-RPC",
    139: "NetBIOS",
    143: "IMAP",
    443: "HTTPS",
    445: "SMB",
    1433: "MSSQL",
    1723: "PPTP",
    2222: "SSH-alt",
    2323: "Telnet-alt",
    3306: "MySQL",
    3389: "RDP",
    5060: "SIP",
    5432: "PostgreSQL",
    5555: "ADB",
    5900: "VNC",
    6379: "Redis",
    8000: "HTTP-alt",
    8080: "HTTP-proxy",
    8088: "HTTP-alt",
    8443: "HTTPS-alt",
    9200: "Elastic",
    27017: "MongoDB",
    161: "SNMP",
    389: "LDAP",
    636: "LDAPS",
    1900: "SSDP",
    5038: "VoIP",
    5985: "WinRM",
    7547: "TR-069",
    8291: "Winbox",
    8728: "MikroTik",
    9000: "HTTP-alt",
    10000: "Webmin",
    37215: "Huawei",
    52869: "UPnP",
    60001: "HTTP-alt",
  };
  const LEVELS = { green: "#45d483", yellow: "#ffd23f", orange: "#ff8c42", red: "#f2334a" };

  let started = false;
  let stats = null;
  let statsFailed = false;
  let timer = 0;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const num = (n) => Number(n || 0).toLocaleString(I18N.locale);

  function meter(share, width = 18) {
    const n = Math.max(0, Math.min(width, Math.round(share * width)));
    const bar = el("span", "meter-bar");
    bar.append("[", el("span", "meter-fill", "█".repeat(n)), el("span", "meter-empty", "░".repeat(width - n)), "]");
    return bar;
  }

  function panel(path, label, body, extra) {
    const box = el("div", `term net-panel${extra ? " " + extra : ""}`);
    const bar = el("div", "term-bar");
    bar.append(el("span", null, path), el("span", null, label));
    box.append(bar, body);
    return box;
  }

  let mapWanted = false;
  let unloadTimer = 0;

  function offerFrame() {
    if (!frameBox || frameBox.querySelector("iframe, .net-load")) return;
    const btn = el("button", "cta-btn is-primary net-load", t("net.loadMap"));
    btn.type = "button";
    btn.addEventListener("click", () => {
      mapWanted = true;
      btn.remove();
      loadFrame();
    });
    const loading = frameBox.querySelector(".net-loading");
    if (loading) loading.hidden = true;
    frameBox.append(btn);
  }

  function unloadFrame() {
    if (!frameBox) return;
    const frame = frameBox.querySelector("iframe");
    if (frame) {
      frame.src = "about:blank";
      frame.remove();
    }
    frameBox.classList.remove("is-ready");
  }

  // The attack map is a full 3D globe: it runs only while its box is on screen, and is unloaded
  // 3 seconds after it scrolls away (it comes back when it is scrolled into view again).
  let mapSeen = false;
  const mapWatch =
    frameBox && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          mapSeen = entry.isIntersecting;
          clearTimeout(unloadTimer);
          if (document.documentElement.dataset.view !== "info") return;
          if (mapSeen) showMap();
          else unloadTimer = setTimeout(() => !mapSeen && unloadFrame(), 3000);
        })
      : null;
  if (mapWatch) mapWatch.observe(frameBox);

  // It starts by itself only on a computer in the full mode; phones, tablets and lite mode get a button
  const bigScreen = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
  function showMap() {
    clearTimeout(unloadTimer);
    if (mapWatch && !mapSeen) return;
    if (mapWanted || (bigScreen.matches && document.documentElement.dataset.perf !== "lite")) loadFrame();
    else offerFrame();
  }

  function loadFrame() {
    if (!frameBox || frameBox.querySelector("iframe")) return;
    const loading = frameBox.querySelector(".net-loading");
    if (loading) loading.hidden = false;
    const lang = I18N.lang === "en" ? "en" : "ru";
    const frame = document.createElement("iframe");
    frame.src = `https://cybermap.kaspersky.com/${lang}/widget/dynamic/dark`;
    frame.title = t("net.mapTitle");
    frame.loading = "lazy";
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    frame.setAttribute("allowfullscreen", "");
    frame.addEventListener("load", () => frameBox.classList.add("is-ready"));
    frameBox.append(frame);
  }

  async function getJSON(path) {
    const res = await fetch(API + path, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }

  // Normally the data comes from our Supabase function `feeds`, which caches SANS ISC for 30 min
  // (no per-visitor rate limits or blocks). Direct requests to SANS are only a fallback.
  const site = window.SITE_CONFIG || {};
  const FEEDS =
    site.supabaseUrl && site.supabaseKey ? `${site.supabaseUrl.replace(/\/+$/, "")}/functions/v1/feeds` : "";

  async function viaProxy() {
    const headers = { apikey: site.supabaseKey };
    if (site.supabaseKey.startsWith("eyJ")) headers.Authorization = `Bearer ${site.supabaseKey}`;
    const res = await fetch(`${FEEDS}?src=isc`, { headers });
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    return { level: d.level, date: d.date, ports: d.ports || [], ips: d.ips || [] };
  }

  async function direct() {
    const [infocon, ports, ips] = await Promise.allSettled([
      getJSON("infocon?json"),
      getJSON("topports/records/8?json"),
      getJSON("sources/attacks/6?json"),
    ]);
    if (ports.status !== "fulfilled") throw new Error("isc");
    const portList = Object.keys(ports.value)
      .filter((k) => /^\d+$/.test(k))
      .map((k) => ports.value[k]);
    return {
      level: String((infocon.status === "fulfilled" && infocon.value.status) || "green").toLowerCase(),
      date: ports.value.date,
      ports: portList,
      ips: ips.status === "fulfilled" && Array.isArray(ips.value) ? ips.value : [],
    };
  }

  async function loadStats() {
    try {
      stats = FEEDS ? await viaProxy().catch(direct) : await direct();
      statsFailed = false;
    } catch (e) {
      statsFailed = !stats;
    }
    renderStats(true);
  }

  function renderStats(animate) {
    if (!statsRoot) return;
    statsRoot.textContent = "";
    if (!stats) {
      statsRoot.append(el("p", "net-note", statsFailed ? t("net.error") : t("net.loading")));
      return;
    }

    const level = LEVELS[stats.level] ? stats.level : "green";
    const lv = el("div", "net-level");
    const dot = el("span", "net-dot");
    dot.style.setProperty("--c", LEVELS[level]);
    lv.append(
      el("span", "net-level-label", t("net.infocon")),
      dot,
      el("span", "net-level-name", level.toUpperCase()),
      el("span", "net-level-text", t(`net.level.${level}`)),
      el("span", "net-level-date", `${t("net.updated")}: ${stats.date || ""}`)
    );
    statsRoot.append(panel("~/isc/infocon", "Infocon", lv, "net-infocon"));

    const top = stats.ports[0] ? stats.ports[0].records : 1;
    const list = el("ol", "net-rows");
    stats.ports.forEach((row, i) => {
      const li = el("li", "net-row");
      li.style.setProperty("--i", i);
      li.append(
        el("span", "net-port", String(row.targetport)),
        el("span", "net-svc", PORTS[row.targetport] || "—"),
        meter(row.records / top),
        el("span", "net-val", `${num(row.records)} ${t("net.attempts")}`),
        el("span", "net-sub", `${num(row.sources)} ${t("net.sources")}`)
      );
      list.append(li);
    });
    statsRoot.append(panel("~/isc/topports", t("net.ports"), list, "net-ports"));

    const ipTop = stats.ips[0] ? stats.ips[0].attacks : 1;
    const ipList = el("ol", "net-rows");
    stats.ips.forEach((row, i) => {
      const li = el("li", "net-row net-ip-row");
      li.style.setProperty("--i", i);
      li.append(
        el("span", "net-ip", row.ip),
        meter(row.attacks / ipTop, 12),
        el("span", "net-val", `${num(row.attacks)} ${t("net.targets")}`)
      );
      ipList.append(li);
    });
    statsRoot.append(panel("~/isc/sources", t("net.ips"), ipList, "net-ips"));
    if (animate) statsRoot.classList.add("is-in");
  }

  function start() {
    if (started) return;
    started = true;
    loadStats();
    timer = setInterval(
      () => document.documentElement.dataset.view === "checklist" && !document.hidden && loadStats(),
      5 * 60 * 1000
    );
  }

  document.addEventListener("pagechange", (event) => {
    if (event.detail === "checklist") start();
    if (event.detail === "info") {
      showMap();
    } else {
      clearTimeout(unloadTimer);
      unloadFrame();
    }
  });
  document.addEventListener("pageleave", (event) => {
    if (event.detail && event.detail.from === "info" && event.detail.to !== "info") unloadFrame();
  });
  document.addEventListener("langchange", () => {
    renderStats(false);
    const btn = frameBox && frameBox.querySelector(".net-load");
    if (btn) btn.textContent = t("net.loadMap");
  });
  if (document.documentElement.dataset.view === "info") showMap();
  if (document.documentElement.dataset.view === "checklist") start();
  renderStats(false);
})();
