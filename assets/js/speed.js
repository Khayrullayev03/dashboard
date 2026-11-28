// Internet speed test against the nearest Cloudflare server, using Cloudflare's own measurement library
// (@cloudflare/speedtest, the engine behind speed.cloudflare.com). Loaded only when the visitor presses start.
(function () {
  "use strict";

  const I18N = window.I18N;
  const box = document.querySelector("[data-speed]");
  if (!I18N || !box) return;
  const { t } = I18N;

  // Quick: small files only (about 12 MB at most). Full: Cloudflare's default plan, the same as speed.cloudflare.com.
  const QUICK = [
    { type: "latency", numPackets: 1 },
    { type: "download", bytes: 1e5, count: 1, bypassMinDuration: true },
    { type: "latency", numPackets: 20 },
    { type: "download", bytes: 1e5, count: 6 },
    { type: "download", bytes: 1e6, count: 6 },
    { type: "upload", bytes: 1e5, count: 6 },
    { type: "upload", bytes: 1e6, count: 5 },
  ];
  const COLOS = {
    TAS: "Ташкент",
    ALA: "Алматы",
    NQZ: "Астана",
    FRU: "Бишкек",
    DME: "Москва",
    SVO: "Москва",
    LED: "Санкт-Петербург",
    IST: "Стамбул",
    FRA: "Франкфурт",
    AMS: "Амстердам",
    WAW: "Варшава",
    VIE: "Вена",
    DXB: "Дубай",
    BOM: "Мумбаи",
    SIN: "Сингапур",
    HEL: "Хельсинки",
    ARN: "Стокгольм",
    LHR: "Лондон",
    TBS: "Тбилиси",
    EVN: "Ереван",
    GYD: "Баку",
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const mbps = (bps) => (bps == null || !Number.isFinite(bps) ? "—" : (bps / 1e6).toFixed(bps < 1e7 ? 2 : 1));
  const ms = (v) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(v < 10 ? 1 : 0));

  // ---------- layout ----------
  const bar = el("div", "term-bar");
  const barState = el("span", "live is-off", "");
  bar.append(el("span", null, "~/info/speedtest"), barState);
  const lead = el("p", "speed-lead");
  const actions = el("div", "speed-actions");
  const quickBtn = el("button", "cta-btn is-primary");
  const fullBtn = el("button", "cta-btn");
  const stopBtn = el("button", "anim-toggle");
  [quickBtn, fullBtn, stopBtn].forEach((b) => (b.type = "button"));
  stopBtn.hidden = true;
  actions.append(quickBtn, fullBtn, stopBtn);
  const hint = el("p", "net-note speed-hint");
  const where = el("p", "speed-where");
  const grid = el("div", "speed-grid");
  const status = el("p", "speed-status");
  status.setAttribute("aria-live", "polite");
  box.append(bar, lead, actions, hint, where, grid, status);

  const FIELDS = [
    ["download", "speed.down", "speed.mbps"],
    ["upload", "speed.up", "speed.mbps"],
    ["latency", "speed.ping", "speed.ms"],
    ["jitter", "speed.jitter", "speed.ms"],
    ["downLoadedLatency", "speed.loadedDown", "speed.ms"],
    ["upLoadedLatency", "speed.loadedUp", "speed.ms"],
  ];
  const cells = {};
  FIELDS.forEach(([key]) => {
    const cell = el("div", `speed-cell speed-${key}`);
    const val = el("span", "speed-val", "—");
    const unit = el("span", "speed-unit");
    const label = el("span", "speed-label");
    cell.append(label, val, unit);
    grid.append(cell);
    cells[key] = { cell, val, unit, label };
  });

  let engine = null;
  let mode = "";
  let phase = "";
  let started = 0;
  let meta = null;
  let summary = {};
  let used = 0;
  let error = "";
  let finished = false;
  let loaded = null;
  let stopped = false;

  function version() {
    const main = document.querySelector('script[src*="assets/js/main.js"]');
    const m = main && main.src.match(/[?&]v=([\w-]+)/);
    return m ? m[1] : "dev";
  }
  function loadLib() {
    if (window.CFSpeedTest) return Promise.resolve();
    if (!loaded)
      loaded = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = `assets/js/vendor/speedtest.js?v=${version()}`;
        s.async = true;
        s.onload = () => (window.CFSpeedTest ? resolve() : reject(new Error("lib")));
        s.onerror = () => {
          loaded = null;
          reject(new Error("lib"));
        };
        document.head.append(s);
      });
    return loaded;
  }

  // Which Cloudflare data centre answers the test (its trace page), and where the visitor is by IP (approximate).
  async function whereAmI() {
    meta = { colo: "", city: "", country: "", isp: "" };
    try {
      const text = await fetch("https://speed.cloudflare.com/cdn-cgi/trace", { cache: "no-store" }).then((r) =>
        r.text()
      );
      const kv = Object.fromEntries(text.split("\n").map((l) => l.split("=")));
      meta.colo = String(kv.colo || "")
        .replace(/[^A-Z]/g, "")
        .slice(0, 4);
      meta.country = String(kv.loc || "")
        .replace(/[^A-Z]/g, "")
        .slice(0, 2);
    } catch (e) {}
    render();
    try {
      const g = window.GEO ? await window.GEO.locate() : null;
      if (g && g.source === "ip") {
        meta.city = String(g.city || "").slice(0, 40);
        meta.isp = String(g.isp || "").slice(0, 60);
      }
    } catch (e) {}
    render();
  }

  async function start(kind) {
    if (engine && !finished) return;
    mode = kind;
    stopped = false;
    error = "";
    finished = false;
    summary = {};
    used = 0;
    phase = "";
    started = performance.now();
    render();
    if (!meta) whereAmI();
    try {
      await loadLib();
    } catch (e) {
      error = t("speed.libError");
      return render();
    }
    const config = { autoStart: false, logAimApiUrl: null, logMeasurementApiUrl: null };
    if (kind === "quick") config.measurements = QUICK;
    engine = new window.CFSpeedTest(config);
    engine.onPhaseChange = ({ measurement }) => {
      phase = (measurement && measurement.type) || "";
      render();
    };
    engine.onResultsChange = () => collect();
    engine.onFinish = (results) => {
      collect(results);
      finished = true;
      phase = "";
      render();
    };
    engine.onError = (e) => {
      error = String((e && e.message) || e || "error").slice(0, 120);
      render();
    };
    engine.play();
    render();
  }

  function collect(results) {
    const r = results || (engine && engine.results);
    if (!r) return;
    try {
      summary = r.getSummary() || {};
      // the library reports 0 when no request lasted long enough to measure latency under load: show "—" instead
      if (!(r.getDownLoadedLatencyPoints() || []).length) delete summary.downLoadedLatency;
      if (!(r.getUpLoadedLatencyPoints() || []).length) delete summary.upLoadedLatency;
      const pts = [...(r.getDownloadBandwidthPoints() || []), ...(r.getUploadBandwidthPoints() || [])];
      used = pts.reduce((sum, p) => sum + (Number(p.bytes) || 0), 0);
    } catch (e) {}
    render();
  }

  function stop() {
    if (!engine) return;
    try {
      engine.pause();
    } catch (e) {}
    finished = true;
    stopped = true;
    phase = "";
    render();
  }

  function render() {
    lead.textContent = t("speed.lead");
    const running = engine && !finished && !error;
    quickBtn.textContent = t(engine && mode === "quick" && finished ? "speed.again" : "speed.quick");
    fullBtn.textContent = t(engine && mode === "full" && finished ? "speed.again" : "speed.full");
    quickBtn.disabled = fullBtn.disabled = !!running;
    stopBtn.hidden = !running;
    stopBtn.textContent = t("speed.stop");
    hint.textContent = t("speed.hint");
    barState.textContent = running ? `● ${t("speed.running")}` : finished ? t("speed.done") : "Cloudflare";
    barState.classList.toggle("is-off", !running);

    where.textContent = "";
    if (meta) {
      const colo = meta.colo
        ? `${meta.colo}${COLOS[meta.colo] && I18N.lang === "ru" ? " · " + COLOS[meta.colo] : ""}`
        : "—";
      where.append(
        el("span", null, `${t("speed.server")}: Cloudflare ${colo}`),
        el(
          "span",
          null,
          `${t("speed.you")}: ${[meta.city, meta.country].filter(Boolean).join(", ") || "—"}${meta.isp ? " · " + meta.isp : ""}`
        )
      );
    }

    FIELDS.forEach(([key, label, unit]) => {
      const c = cells[key];
      c.label.textContent = t(label);
      const v = summary[key];
      const known = v != null && Number.isFinite(v);
      c.unit.textContent = known ? t(unit) : "";
      c.val.textContent = unit === "speed.mbps" ? mbps(v) : ms(v);
      c.cell.classList.toggle(
        "is-live",
        !!running && phase === (key.startsWith("up") ? "upload" : key.startsWith("down") ? "download" : "latency")
      );
    });

    status.textContent = "";
    if (error) status.textContent = t("speed.error", { msg: error });
    else if (running)
      status.textContent = t("speed.phase", {
        phase: t(`speed.phase.${phase || "latency"}`),
        mb: (used / 1e6).toFixed(1),
        s: Math.round((performance.now() - started) / 1000),
      });
    else if (finished && engine)
      status.textContent = t(stopped ? "speed.stopped" : "speed.result", {
        mb: (used / 1e6).toFixed(1),
        s: Math.round((performance.now() - started) / 1000),
      });
  }

  quickBtn.addEventListener("click", () => start("quick"));
  fullBtn.addEventListener("click", () => start("full"));
  stopBtn.addEventListener("click", stop);
  document.addEventListener("langchange", render);
  document.addEventListener("pageleave", (e) => e.detail && e.detail.from === "info" && stop());
  setInterval(() => engine && !finished && render(), 500);
  render();
})();
