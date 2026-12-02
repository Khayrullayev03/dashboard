// Satellites over Tashkent right now. Orbits (TLE) come from CelesTrak through our cached Supabase function;
// positions are computed in the browser with SGP4 (satellite.js), the standard model for these orbits.
// Centre of the chart = straight overhead in Tashkent, edge = the horizon.
(function () {
  "use strict";

  const I18N = window.I18N;
  const box = document.querySelector("[data-sky]");
  if (!I18N || !box) return;
  const { t } = I18N;
  const root = document.documentElement;
  const site = window.SITE_CONFIG || {};
  const FEEDS =
    site.supabaseUrl && site.supabaseKey ? `${site.supabaseUrl.replace(/\/+$/, "")}/functions/v1/feeds` : "";

  const HOME = { lat: 41.2995, lon: 69.2401, h: 0.455 }; // Tashkent, km above sea level
  const ISS = "25544";
  const CSS_ID = "48274"; // Tiangong core module Tianhe
  const TZ = "Asia/Tashkent";

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const num = (n, d = 0) =>
    Number(n).toLocaleString(I18N.locale, { maximumFractionDigits: d, minimumFractionDigits: d });
  const hhmm = (d) => d.toLocaleTimeString(I18N.locale, { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  const day = (d) => d.toLocaleDateString(I18N.locale, { day: "numeric", month: "short", timeZone: TZ });

  // ---------- layout ----------
  const bar = el("div", "term-bar");
  const barState = el("span", "live is-off");
  bar.append(el("span", null, "~/info/sky-tashkent"), barState);
  const lead = el("p", "sky-lead");
  const body = el("div", "sky-body");
  const chartBox = el("div", "sky-chart");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  chartBox.append(canvas);
  const side = el("div", "sky-side");
  body.append(chartBox, side);
  const actions = el("div", "sky-actions");
  const starBtn = el("button", "anim-toggle");
  starBtn.type = "button";
  actions.append(starBtn);
  const note = el("p", "net-note sky-note");
  box.append(bar, lead, body, actions, note);

  let SAT = null;
  let obs = null;
  let sats = []; // { id, name, group, rec }
  let fetchedAt = "";
  let failed = false;
  let starlink = null; // { recs: [], az: Float32Array, el: Float32Array, ready, failed, loading }
  let visible = false;
  let timer = 0;
  let now = new Date();
  let up = []; // { s, az, el, range }
  const detail = {}; // id -> { look, geo, pass }

  function version() {
    const main = document.querySelector('script[src*="assets/js/main.js"]');
    const m = main && main.src.match(/[?&]v=([\w-]+)/);
    return m ? m[1] : "dev";
  }
  let libPromise = null;
  function loadLib() {
    if (window.SAT) return Promise.resolve(window.SAT);
    if (!libPromise)
      libPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = `assets/js/vendor/satellite.js?v=${version()}`;
        s.async = true;
        s.onload = () => (window.SAT ? resolve(window.SAT) : reject(new Error("lib")));
        s.onerror = () => {
          libPromise = null;
          reject(new Error("lib"));
        };
        document.head.append(s);
      });
    return libPromise;
  }
  async function feed(src) {
    const headers = { apikey: site.supabaseKey };
    if (site.supabaseKey.startsWith("eyJ")) headers.Authorization = `Bearer ${site.supabaseKey}`;
    const res = await fetch(`${FEEDS}?src=${src}`, { headers });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }

  async function init() {
    if (SAT || !FEEDS) return;
    try {
      const [lib, data] = await Promise.all([loadLib(), feed("sats")]);
      SAT = lib;
      obs = {
        longitude: SAT.degreesToRadians(HOME.lon),
        latitude: SAT.degreesToRadians(HOME.lat),
        height: HOME.h,
      };
      fetchedAt = data.fetched_at || "";
      sats = (data.sats || [])
        .map(([name, l1, l2, group]) => {
          try {
            return { id: String(l1).slice(2, 7).trim(), name: String(name), group, rec: SAT.twoline2satrec(l1, l2) };
          } catch (e) {
            return null;
          }
        })
        .filter((s) => s && s.rec && !s.rec.error);
      failed = !sats.length;
    } catch (e) {
      failed = true;
    }
    sync();
  }

  function look(rec, date, gmst) {
    const pv = SAT.propagate(rec, date);
    if (!pv || !pv.position || typeof pv.position === "boolean") return null;
    const ecf = SAT.eciToEcf(pv.position, gmst);
    const la = SAT.ecfToLookAngles(obs, ecf);
    return {
      az: SAT.radiansToDegrees(la.azimuth),
      el: SAT.radiansToDegrees(la.elevation),
      range: la.rangeSat,
      eci: pv.position,
    };
  }

  // next time above the horizon within 24 h, 20-second steps (times are accurate to about ±20 s)
  function nextPass(rec, from) {
    const step = 20000;
    let start = null;
    let max = -90;
    for (let k = 0; k <= (24 * 3600000) / step; k++) {
      const d = new Date(from.getTime() + k * step);
      const l = look(rec, d, SAT.gstime(d));
      if (!l) return null;
      if (l.el > 0) {
        if (!start) start = d;
        max = Math.max(max, l.el);
      } else if (start) return { start, end: d, max };
    }
    return start ? { start, end: null, max } : null;
  }

  function step() {
    if (!SAT) return;
    now = new Date();
    const gmst = SAT.gstime(now);
    up = [];
    sats.forEach((s) => {
      const l = look(s.rec, now, gmst);
      if (!l) return;
      if (l.el > 0) up.push({ s, az: l.az, el: l.el, range: l.range });
      if (s.id === ISS || s.id === CSS_ID) {
        const d = detail[s.id] || (detail[s.id] = {});
        d.look = l;
        const g = SAT.eciToGeodetic(l.eci, gmst);
        d.geo = { lat: SAT.degreesLat(g.latitude), lon: SAT.degreesLong(g.longitude), alt: g.height };
        if (!d.pass || (d.pass.end && d.pass.end < now) || now - (d.passAt || 0) > 10 * 60000) {
          d.pass = nextPass(s.rec, now);
          d.passAt = now;
        }
      }
    });
    if (starlink && starlink.ready) sweepStarlink();
    draw();
    renderSide();
  }

  // ---------- Starlink: thousands of satellites, computed in small slices so the page stays smooth ----------
  async function loadStarlink() {
    if (starlink) return;
    starlink = { recs: [], ready: false, loading: true, failed: false, sweeping: false, up: 0 };
    render();
    try {
      const data = await feed("starlink");
      const rows = data.sats || [];
      let i = 0;
      await new Promise((resolve) => {
        const chunk = () => {
          const end = Math.min(rows.length, i + 1200);
          for (; i < end; i++) {
            try {
              const rec = SAT.twoline2satrec(rows[i][1], rows[i][2]);
              if (rec && !rec.error) starlink.recs.push(rec);
            } catch (e) {}
          }
          if (i < rows.length) requestAnimationFrame(chunk);
          else resolve();
        };
        chunk();
      });
      starlink.az = new Float32Array(starlink.recs.length);
      starlink.el = new Float32Array(starlink.recs.length).fill(-90);
      starlink.ready = true;
    } catch (e) {
      starlink.failed = true;
    }
    starlink.loading = false;
    render();
    step();
  }

  // Seen from the ground a Starlink satellite moves at most ~0.8° a second (overhead), so a full sweep every 3 s
  // keeps each dot within ~2–3° (a few pixels on the chart) of its true place
  function sweepStarlink() {
    if (starlink.sweeping || Date.now() - (starlink.sweptAt || 0) < 3000) return;
    starlink.sweeping = true;
    starlink.sweptAt = Date.now();
    const date = new Date();
    const gmst = SAT.gstime(date);
    let i = 0;
    let count = 0;
    const n = starlink.recs.length;
    const chunk = () => {
      const end = Math.min(n, i + 1500);
      for (; i < end; i++) {
        const l = look(starlink.recs[i], date, gmst);
        starlink.az[i] = l ? l.az : 0;
        starlink.el[i] = l ? l.el : -90;
        if (l && l.el > 0) count++;
      }
      if (i < n) requestAnimationFrame(chunk);
      else {
        starlink.up = count;
        starlink.sweeping = false;
      }
    };
    chunk();
  }

  // ---------- drawing ----------
  let colors = null;
  function draw() {
    const size = Math.max(220, Math.min(360, chartBox.clientWidth || 300));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(size * dpr)) {
      canvas.width = canvas.height = Math.round(size * dpr);
      canvas.style.width = canvas.style.height = `${size}px`;
    }
    if (!colors) {
      const cs = getComputedStyle(root);
      colors = {
        accent: cs.getPropertyValue("--accent").trim() || "#f2334a",
        text: cs.getPropertyValue("--text").trim() || "#d8d9dd",
        muted: cs.getPropertyValue("--muted").trim() || "#8f9198",
        line: cs.getPropertyValue("--line-strong").trim() || "#403e46",
      };
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const c = size / 2;
    const R = c - 22;
    const pos = (az, el) => {
      const r = ((90 - el) / 90) * R;
      const a = (az * Math.PI) / 180;
      return [c + r * Math.sin(a), c - r * Math.cos(a)];
    };
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    [0, 30, 60].forEach((e) => {
      ctx.beginPath();
      ctx.arc(c, c, ((90 - e) / 90) * R, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(c - R, c);
    ctx.lineTo(c + R, c);
    ctx.moveTo(c, c - R);
    ctx.lineTo(c, c + R);
    ctx.stroke();
    ctx.fillStyle = colors.muted;
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const [n, e, s, w] = t("sky.dirs").split(",");
    ctx.fillText(n, c, 9);
    ctx.fillText(s, c, size - 9);
    ctx.fillText(e, size - 9, c);
    ctx.fillText(w, 9, c);
    ctx.fillText("30°", c + 4, c - ((90 - 30) / 90) * R + 8);
    ctx.fillText("60°", c + 4, c - ((90 - 60) / 90) * R + 8);

    if (starlink && starlink.ready) {
      ctx.fillStyle = "rgba(120, 170, 255, 0.75)";
      for (let i = 0; i < starlink.recs.length; i++) {
        if (starlink.el[i] <= 0) continue;
        const [x, y] = pos(starlink.az[i], starlink.el[i]);
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    up.forEach(({ s, az, el: e }) => {
      if (s.group === "station") return;
      const [x, y] = pos(az, e);
      ctx.fillStyle = colors.text;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    up.forEach(({ s, az, el: e }) => {
      if (s.group !== "station") return;
      const [x, y] = pos(az, e);
      const main = s.id === ISS || s.id === CSS_ID;
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(x, y, main ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      if (main) {
        ctx.fillStyle = colors.text;
        ctx.textAlign = "left";
        ctx.fillText(s.id === ISS ? t("sky.iss") : t("sky.css"), x + 7, y);
        ctx.textAlign = "center";
      }
    });
    canvas.setAttribute("aria-label", t("sky.aria", { n: up.length }));
  }

  // ---------- text ----------
  function station(id, label) {
    const d = detail[id];
    const row = el("div", "sky-station");
    row.append(el("b", null, label));
    if (!d || !d.look) {
      row.append(el("span", null, "—"));
      return row;
    }
    if (d.look.el > 0)
      row.append(
        el("span", "sky-up", t("sky.up", { az: num(d.look.az), el: num(d.look.el, 1), km: num(d.look.range) }))
      );
    else {
      row.append(el("span", null, t("sky.down")));
      if (d.pass && d.pass.start)
        row.append(
          el(
            "span",
            null,
            t("sky.next", {
              day: day(d.pass.start),
              start: hhmm(d.pass.start),
              end: d.pass.end ? hhmm(d.pass.end) : "…",
              el: num(d.pass.max),
            })
          )
        );
      else row.append(el("span", null, t("sky.noPass")));
    }
    if (d.geo)
      row.append(
        el(
          "span",
          "sky-geo",
          t("sky.over", {
            lat: `${num(Math.abs(d.geo.lat), 1)}°${d.geo.lat >= 0 ? t("sky.n") : t("sky.s")}`,
            lon: `${num(Math.abs(d.geo.lon), 1)}°${d.geo.lon >= 0 ? t("sky.e") : t("sky.w")}`,
            alt: num(d.geo.alt),
          })
        )
      );
    return row;
  }

  function epochOf(id) {
    const s = sats.find((x) => x.id === id);
    if (!s) return null;
    const yr = s.rec.epochyr < 57 ? 2000 + s.rec.epochyr : 1900 + s.rec.epochyr;
    return new Date(Date.UTC(yr, 0, 1) + (s.rec.epochdays - 1) * 86400000);
  }

  function renderSide() {
    side.textContent = "";
    if (!SAT) {
      side.append(el("p", "net-note", failed ? t("sky.error") : t("sky.loading")));
      return;
    }
    const count = el("p", "sky-count");
    const [before, after] = t("sky.above", { all: sats.length, n: "{n}" }).split("{n}");
    count.append(before || "", el("b", null, String(up.length)), after || "");
    side.append(count);
    if (starlink && starlink.ready)
      side.append(
        el("p", "sky-count", t("sky.starlinkUp", { n: num(starlink.up || 0), all: num(starlink.recs.length) }))
      );
    side.append(station(ISS, t("sky.iss")), station(CSS_ID, t("sky.css")));
    const ep = epochOf(ISS);
    const meta = el("p", "net-note");
    meta.textContent = t("sky.data", {
      t: fetchedAt ? new Date(fetchedAt).toLocaleString(I18N.locale, { timeZone: TZ }) : "—",
      epoch: ep ? ep.toLocaleString(I18N.locale, { timeZone: TZ }) : "—",
      now: now.toLocaleTimeString(I18N.locale, { timeZone: TZ }),
    });
    side.append(meta);
  }

  function render() {
    lead.textContent = t("sky.lead");
    note.textContent = t("sky.note");
    barState.textContent = SAT && timer ? "● live · SGP4" : failed ? t("sky.error") : "";
    barState.classList.toggle("is-off", !(SAT && timer));
    starBtn.hidden = !SAT;
    starBtn.disabled = !!(starlink && (starlink.loading || starlink.ready));
    starBtn.textContent = !starlink
      ? t("sky.starlinkLoad")
      : starlink.loading
        ? t("sky.starlinkLoading")
        : starlink.failed
          ? t("sky.error")
          : t("sky.starlinkOn");
    renderSide();
  }

  function sync() {
    const on = root.dataset.view === "checklist" && !document.hidden && visible;
    if (on && !SAT && !failed) {
      init();
      return render();
    }
    clearInterval(timer);
    timer = 0;
    if (on && SAT) {
      step();
      timer = setInterval(step, 1000);
    }
    render();
  }
  starBtn.addEventListener("click", loadStarlink);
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
  document.addEventListener("langchange", () => {
    render();
    if (SAT) draw();
  });
  render();
})();
