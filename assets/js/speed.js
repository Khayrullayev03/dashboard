// Internet speed test against the nearest Cloudflare server, using Cloudflare's own measurement library
// (@cloudflare/speedtest, the engine behind speed.cloudflare.com). Loaded only when the visitor presses start.
// A needle gauge shows the speed of the latest finished request while the test runs, then the final download.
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
  // gauge scale in Mbit/s: equal steps between these marks, like most speedometers
  const MARKS = [0, 1, 5, 10, 20, 50, 100, 250, 500, 1000];
  const SWEEP = 270;
  const STEP = SWEEP / (MARKS.length - 1);

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const svg = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (parent) parent.append(n);
    return n;
  };
  const mbps = (bps) => (bps == null || !Number.isFinite(bps) ? "—" : (bps / 1e6).toFixed(bps < 1e7 ? 2 : 1));
  const ms = (v) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(v < 10 ? 1 : 0));

  function angleFor(mbit) {
    if (!(mbit > 0)) return -SWEEP / 2;
    for (let i = 1; i < MARKS.length; i++) {
      if (mbit <= MARKS[i]) {
        const f = (mbit - MARKS[i - 1]) / (MARKS[i] - MARKS[i - 1]);
        return -SWEEP / 2 + (i - 1 + f) * STEP;
      }
    }
    return SWEEP / 2;
  }

  // ---------- gauge ----------
  const C = 120;
  const R = 96;
  const point = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [C + r * Math.sin(a), C - r * Math.cos(a)];
  };
  const arc = (from, to, r) => {
    const [x1, y1] = point(from, r);
    const [x2, y2] = point(to, r);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const gauge = el("div", "speed-gauge");
  const face = svg("svg", { viewBox: "0 0 240 200", class: "speed-dial", role: "img" });
  svg("path", { d: arc(-SWEEP / 2, SWEEP / 2, R), class: "dial-track", pathLength: "100" }, face);
  const fill = svg("path", { d: arc(-SWEEP / 2, SWEEP / 2, R), class: "dial-fill", pathLength: "100" }, face);
  MARKS.forEach((m, i) => {
    const deg = -SWEEP / 2 + i * STEP;
    const [x1, y1] = point(deg, R - 10);
    const [x2, y2] = point(deg, R - 2);
    svg("line", { x1, y1, x2, y2, class: "dial-tick" }, face);
    const [lx, ly] = point(deg, R - 24);
    const label = svg("text", { x: lx.toFixed(1), y: ly.toFixed(1), class: "dial-mark" }, face);
    label.textContent = String(m);
  });
  const needle = svg("g", { class: "dial-needle" }, face);
  svg("path", { d: `M ${C - 4} ${C} L ${C} ${C - R + 14} L ${C + 4} ${C} Z` }, needle);
  svg("circle", { cx: C, cy: C, r: 7, class: "dial-hub" }, face);
  const readout = svg("text", { x: C, y: 162, class: "dial-value" }, face);
  const unitText = svg("text", { x: C, y: 180, class: "dial-unit" }, face);
  const caption = el("p", "speed-caption");
  gauge.append(face, caption);

  // ---------- layout ----------
  const side = el("div", "speed-side");
  const actions = el("div", "speed-actions");
  const quickBtn = el("button", "cta-btn is-primary");
  const fullBtn = el("button", "cta-btn");
  const stopBtn = el("button", "anim-toggle");
  [quickBtn, fullBtn, stopBtn].forEach((b) => (b.type = "button"));
  stopBtn.hidden = true;
  actions.append(quickBtn, fullBtn, stopBtn);
  const hint = el("p", "net-note speed-hint");
  const results = el("dl", "speed-results");
  const status = el("p", "speed-status");
  status.setAttribute("aria-live", "polite");
  const where = el("p", "net-note speed-where");
  side.append(actions, results, status, hint, where);
  const body = el("div", "speed-body");
  body.append(gauge, side);
  box.append(body);

  const FIELDS = [
    ["download", "speed.down", "speed.mbps"],
    ["upload", "speed.up", "speed.mbps"],
    ["latency", "speed.ping", "speed.ms"],
    ["jitter", "speed.jitter", "speed.ms"],
    ["downLoadedLatency", "speed.loadedDown", "speed.ms"],
    ["upLoadedLatency", "speed.loadedUp", "speed.ms"],
  ];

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
  let dial = { bps: null, kind: "" };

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
    dial = { bps: null, kind: "" };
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
    engine.onFinish = (res) => {
      collect(res);
      finished = true;
      phase = "";
      dial = { bps: summary.download, kind: "download" };
      render();
    };
    engine.onError = (e) => {
      error = String((e && e.message) || e || "error").slice(0, 120);
      render();
    };
    engine.play();
    render();
  }

  function collect(res) {
    const r = res || (engine && engine.results);
    if (!r) return;
    try {
      summary = r.getSummary() || {};
      // the library reports 0 when no request lasted long enough to measure latency under load: show "—" instead
      if (!(r.getDownLoadedLatencyPoints() || []).length) delete summary.downLoadedLatency;
      if (!(r.getUpLoadedLatencyPoints() || []).length) delete summary.upLoadedLatency;
      const down = r.getDownloadBandwidthPoints() || [];
      const up = r.getUploadBandwidthPoints() || [];
      used = [...down, ...up].reduce((sum, p) => sum + (Number(p.bytes) || 0), 0);
      // needle: the speed of the most recent request long enough to measure (the library's own 10 ms minimum)
      if (phase === "download" || phase === "upload") {
        const last = (phase === "download" ? down : up).filter((p) => p.bps && p.duration >= 10).pop();
        if (last) dial = { bps: last.bps, kind: phase };
      }
    } catch (e) {}
    render();
  }

  function stop() {
    if (!engine || finished) return;
    try {
      engine.pause();
    } catch (e) {}
    finished = true;
    stopped = true;
    phase = "";
    render();
  }

  function render() {
    const running = engine && !finished && !error;
    quickBtn.textContent = t(engine && mode === "quick" && finished ? "speed.again" : "speed.quick");
    fullBtn.textContent = t(engine && mode === "full" && finished ? "speed.again" : "speed.full");
    quickBtn.disabled = fullBtn.disabled = !!running;
    stopBtn.hidden = !running;
    stopBtn.textContent = t("speed.stop");
    hint.textContent = t("speed.hint");

    const mbit = dial.bps != null && Number.isFinite(dial.bps) ? dial.bps / 1e6 : 0;
    const deg = angleFor(mbit);
    needle.style.transform = `rotate(${deg.toFixed(2)}deg)`;
    const share = (deg + SWEEP / 2) / SWEEP;
    fill.style.strokeDashoffset = String(100 - share * 100);
    fill.style.opacity = share > 0.003 ? "1" : "0"; // an empty arc would still draw its round cap as a dot
    readout.textContent = dial.bps != null ? mbps(dial.bps) : "—";
    unitText.textContent = t("speed.mbps");
    caption.textContent = dial.kind
      ? `${t(dial.kind === "upload" ? "speed.up" : "speed.down")} · ${t(running ? "speed.now" : "speed.final")}`
      : "";
    face.setAttribute("aria-label", `${readout.textContent} ${unitText.textContent} ${caption.textContent}`);
    gauge.classList.toggle("is-running", !!running);

    results.textContent = "";
    FIELDS.forEach(([key, label, unit]) => {
      const v = summary[key];
      const known = v != null && Number.isFinite(v);
      const row = el("div", `speed-row speed-${key}`);
      row.append(
        el("dt", null, t(label)),
        el("dd", null, known ? `${unit === "speed.mbps" ? mbps(v) : ms(v)} ${t(unit)}` : "—")
      );
      results.append(row);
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

    where.textContent = meta
      ? `${t("speed.server")}: Cloudflare ${meta.colo || "—"} · ${t("speed.you")}: ${[meta.city, meta.country].filter(Boolean).join(", ") || "—"}${meta.isp ? " · " + meta.isp : ""}`
      : "";
  }

  quickBtn.addEventListener("click", () => start("quick"));
  fullBtn.addEventListener("click", () => start("full"));
  stopBtn.addEventListener("click", stop);
  document.addEventListener("langchange", render);
  document.addEventListener("pageleave", (e) => e.detail && e.detail.from === "checklist" && stop());
  // closing the panel stops a running test
  const panel = box.closest("details");
  if (panel) panel.addEventListener("toggle", () => !panel.open && stop());
  setInterval(() => engine && !finished && render(), 500);
  render();
})();
