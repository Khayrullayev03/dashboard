(function () {
  "use strict";

  // Guestbook statistics as a monitoring dashboard: eight panels, all computed from the real entries
  // that guests.js loads (it sends them with the "guestbook:data" event). Static SVG and DOM, redrawn
  // only when the data or the language changes, so it costs nothing while you scroll.
  const I18N = window.I18N;
  const root = document.querySelector("[data-guest-stats]");
  if (!I18N || !root) return;

  const C = (ru, uz, en) => ({ ru, uz, en });
  const L = (v) => I18N.pick(v);
  const TX = {
    tail: C("записи / хвост", "yozuvlar / oxirgilari", "entries / tail"),
    refresh: C("обновление 90 с", "yangilanish 90 s", "refresh 90 s"),
    perDay: C("записи / по дням", "yozuvlar / kunlar bo‘yicha", "entries / per day"),
    days: C("14 дней", "14 kun", "14 days"),
    max: C("макс {n}", "maks {n}", "max {n}"),
    authors: C("авторы / активные", "mualliflar / faol", "authors / active"),
    authorsN: C("{n} авторов", "{n} muallif", "{n} authors"),
    heat: C("день × время", "kun × vaqt", "day × time"),
    tashkent: C("по Ташкенту", "Toshkent vaqti", "Tashkent time"),
    length: C("длина / перцентили", "uzunlik / persentillar", "length / percentiles"),
    chars: C("символов", "belgi", "chars"),
    total: C("всего записей", "jami yozuvlar", "total entries"),
    since: C("с {d}", "{d} dan", "since {d}"),
    lastDay: C("{a} за сутки · {b} за неделю", "{a} sutkada · {b} haftada", "{a} in 24 h · {b} this week"),
    marks: C("эмодзи / легенды", "emoji / afsonalar", "emoji / legends"),
    cell: C("1 клетка = 1 запись", "1 katak = 1 yozuv", "1 cell = 1 entry"),
    legend: C("легенда 300+", "afsona 300+", "legend 300+"),
    emoji: C("с эмодзи", "emoji bilan", "with emoji"),
    plain: C("текст", "matn", "text"),
    profile: C("время суток / профиль", "kun vaqti / profil", "time of day / profile"),
    peak: C("пик {h}", "cho‘qqi {h}", "peak {h}"),
    now: C("сейчас {h}", "hozir {h}", "now {h}"),
    loading: C("загружаю записи…", "yozuvlar yuklanmoqda…", "loading entries…"),
    empty: C("пока нет записей", "hozircha yozuv yo‘q", "no entries yet"),
    min: C("{n} мин", "{n} daq", "{n}m"),
    hour: C("{n} ч", "{n} soat", "{n}h"),
    day: C("{n} дн", "{n} kun", "{n}d"),
    week: C(
      ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
      ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
      ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
    ),
  };
  const T = (key, vars) => {
    let s = L(TX[key]);
    if (vars) Object.keys(vars).forEach((k) => (s = s.replace(`{${k}}`, vars[k])));
    return s;
  };

  const LEGEND = 300;
  const EMOJI = /\p{Extended_Pictographic}/u;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const svg = (w, h, cls) => {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    s.setAttribute("preserveAspectRatio", "none");
    s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    return s;
  };
  const shape = (parent, tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    parent.append(n);
    return n;
  };
  const panel = (title, meta) => {
    const p = el("article", "gst-p");
    const h = el("h4", "gst-h");
    h.append(el("span", null, title), el("i", null, meta || ""));
    p.append(h);
    return p;
  };

  // Uzbekistan has no daylight saving: Tashkent is always UTC+5
  const tk = (sec) => new Date((sec + 5 * 3600) * 1000);
  const dayKey = (sec) => tk(sec).toISOString().slice(0, 10);
  const nowSec = () => Math.floor(Date.now() / 1000);
  const ago = (sec) => {
    const m = Math.max(1, Math.round((nowSec() - sec) / 60));
    return m < 60
      ? T("min", { n: m })
      : m < 1440
        ? T("hour", { n: Math.round(m / 60) })
        : T("day", { n: Math.round(m / 1440) });
  };
  const hhmm = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
  const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];

  let entries = null;
  let signature = "";

  function render() {
    root.textContent = "";
    if (!entries) {
      root.append(el("p", "gst-wait", T("loading")));
      return;
    }
    if (!entries.length) {
      root.append(el("p", "gst-wait", T("empty")));
      return;
    }
    const byTime = [...entries].sort((a, b) => a.time - b.time);
    const newest = [...byTime].reverse();
    root.append(
      tail(newest),
      perDay(byTime),
      authors(byTime),
      heat(byTime),
      lengths(byTime),
      total(byTime),
      marks(byTime),
      profile(byTime)
    );
  }

  // 1. the latest entries, newest first, fading out like a log tail
  function tail(newest) {
    const p = panel(T("tail"), T("refresh"));
    const list = el("ol", "gst-rows gst-tail");
    newest.slice(0, 9).forEach((e, i) => {
      const li = el("li", i === 0 ? "is-hot" : "");
      li.style.setProperty("--fade", (1 - i * 0.085).toFixed(2));
      li.append(
        el("span", "gst-id", String(newest.length - i).padStart(3, "0")),
        el("span", "gst-txt", `${e.nick} · ${e.text.replace(/\s+/g, " ")}`),
        el("b", null, ago(e.time))
      );
      list.append(li);
    });
    p.append(list);
    return p;
  }

  // 2. entries per day for the last 14 days, today on the right
  function perDay(byTime) {
    const counts = new Map();
    byTime.forEach((e) => counts.set(dayKey(e.time), (counts.get(dayKey(e.time)) || 0) + 1));
    const days = [];
    for (let i = 13; i >= 0; i--) days.push(dayKey(nowSec() - i * 86400));
    const vals = days.map((d) => counts.get(d) || 0);
    const max = Math.max(1, ...vals);
    const p = panel(T("perDay"), `${T("days")} · ${T("max", { n: max })}`);
    const s = svg(140, 64, "gst-chart");
    shape(s, "line", { x1: 0, x2: 140, y1: 4, y2: 4, class: "gst-cap" });
    vals.forEach((v, i) => {
      const h = v ? Math.max(2, (v / max) * 58) : 1;
      shape(s, "rect", {
        x: i * 10 + 1.5,
        y: 64 - h,
        width: 7,
        height: h,
        class: i === 13 ? "gst-bar is-now" : v === max ? "gst-bar is-max" : "gst-bar",
      });
    });
    p.append(s);
    const axis = el("div", "gst-axis");
    axis.append(
      el("span", null, days[0].slice(5).split("-").reverse().join(".")),
      el("span", null, days[13].slice(5).split("-").reverse().join("."))
    );
    p.append(axis);
    return p;
  }

  // 3. authors ranked by how much they wrote
  function authors(byTime) {
    const by = new Map();
    byTime.forEach((e) => by.set(e.nick, (by.get(e.nick) || 0) + [...e.text].length));
    const top = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const max = top.length ? top[0][1] : 1;
    const p = panel(T("authors"), T("authorsN", { n: by.size }));
    const list = el("ul", "gst-rows gst-bars");
    top.forEach(([nick, n], i) => {
      const li = el("li", i === 0 ? "is-hot" : "");
      const bar = el("span", "gst-bar-track");
      const fill = el("span", "gst-bar-fill");
      fill.style.width = `${Math.max(3, (n / max) * 100).toFixed(1)}%`;
      bar.append(fill);
      li.append(el("span", "gst-txt", nick), bar, el("b", null, String(n)));
      list.append(li);
    });
    p.append(list);
    return p;
  }

  // 4. weekday × two-hour heatmap, Tashkent time; the busiest cell is red
  function heat(byTime) {
    const grid = Array.from({ length: 7 }, () => new Array(12).fill(0));
    byTime.forEach((e) => {
      const d = tk(e.time);
      grid[(d.getUTCDay() + 6) % 7][Math.floor(d.getUTCHours() / 2)] += 1;
    });
    const max = Math.max(1, ...grid.flat());
    const p = panel(T("heat"), T("tashkent"));
    const wrap = el("div", "gst-heat");
    const week = L(TX.week);
    grid.forEach((row, r) => {
      wrap.append(el("span", "gst-heat-day", week[r]));
      row.forEach((v, c) => {
        const cell = el("i", v === max ? "is-max" : "");
        cell.style.setProperty("--v", v ? (0.25 + (0.75 * v) / max).toFixed(2) : 0);
        cell.title = `${week[r]} ${String(c * 2).padStart(2, "0")}:00–${String(c * 2 + 2).padStart(2, "0")}:00 · ${v}`;
        wrap.append(cell);
      });
    });
    p.append(wrap);
    const axis = el("div", "gst-axis gst-axis-heat");
    ["00", "06", "12", "18", "24"].forEach((h) => axis.append(el("span", null, h)));
    p.append(axis);
    return p;
  }

  // 5. text length percentiles as the book grew (p50, p95, max), like a latency panel
  function lengths(byTime) {
    const lens = byTime.map((e) => [...e.text].length);
    const series = { p50: [], p95: [], max: [] };
    const seen = [];
    lens.forEach((n) => {
      seen.push(n);
      const s = [...seen].sort((a, b) => a - b);
      series.p50.push(pct(s, 50));
      series.p95.push(pct(s, 95));
      series.max.push(s[s.length - 1]);
    });
    const top = Math.max(LEGEND, ...series.max) * 1.08;
    const p = panel(T("length"), T("chars"));
    const rows = el("div", "gst-lines");
    Object.entries(series).forEach(([name, vals]) => {
      const line = el("div", "gst-line");
      const s = svg(100, 24, "gst-spark");
      const pts = vals.map(
        (v, i) => `${vals.length > 1 ? (i / (vals.length - 1)) * 100 : 50},${(23 - (v / top) * 22).toFixed(1)}`
      );
      shape(s, "polyline", { points: pts.join(" "), class: "gst-poly" });
      const last = vals[vals.length - 1];
      line.append(el("span", null, name), s, el("b", last >= LEGEND ? "is-red" : "", String(last)));
      rows.append(line);
    });
    p.append(rows);
    return p;
  }

  // 6. the total, with the cumulative growth underneath
  function total(byTime) {
    const first = tk(byTime[0].time).toISOString().slice(0, 10).split("-").reverse().join(".");
    const p = panel(T("total"), T("since", { d: first }));
    const now = nowSec();
    const day = byTime.filter((e) => now - e.time < 86400).length;
    const week = byTime.filter((e) => now - e.time < 7 * 86400).length;
    p.append(el("div", "gst-big", String(byTime.length)), el("div", "gst-sub", T("lastDay", { a: day, b: week })));
    const t0 = byTime[0].time;
    const span = Math.max(1, now - t0);
    const s = svg(100, 40, "gst-area");
    const pts = byTime.map(
      (e, i) => `${(((e.time - t0) / span) * 100).toFixed(2)},${(40 - ((i + 1) / byTime.length) * 36).toFixed(2)}`
    );
    shape(s, "polygon", { points: `0,40 ${pts.join(" ")} 100,4 100,40`, class: "gst-fill" });
    shape(s, "polyline", { points: `${pts.join(" ")} 100,4`, class: "gst-poly" });
    p.append(s);
    return p;
  }

  // 7. one cell per entry: red for 300+ character legends, light for entries with emoji
  function marks(byTime) {
    const p = panel(T("marks"), T("cell"));
    const cells = el("div", "gst-cells");
    byTime.forEach((e) => {
      const kind = [...e.text].length >= LEGEND ? "is-legend" : EMOJI.test(e.text) ? "is-emoji" : "";
      const c = el("i", kind);
      c.title = `${e.nick} · ${[...e.text].length}`;
      cells.append(c);
    });
    p.append(cells);
    const key = el("div", "gst-key");
    [
      ["is-legend", T("legend"), byTime.filter((e) => [...e.text].length >= LEGEND).length],
      ["is-emoji", T("emoji"), byTime.filter((e) => [...e.text].length < LEGEND && EMOJI.test(e.text)).length],
      ["", T("plain"), byTime.filter((e) => [...e.text].length < LEGEND && !EMOJI.test(e.text)).length],
    ].forEach(([cls, label, n]) => {
      const k = el("span");
      k.append(el("i", cls), ` ${label} ${n}`);
      key.append(k);
    });
    p.append(key);
    return p;
  }

  // 8. when people write, as a smooth 24-hour curve with a "now" marker
  function profile(byTime) {
    const hours = new Array(24).fill(0);
    byTime.forEach((e) => {
      const d = tk(e.time);
      hours[d.getUTCHours()] += 1;
    });
    const smooth = hours.map((_, h) => {
      let s = 0;
      for (let k = -2; k <= 2; k++) s += hours[(h + k + 24) % 24] * [0.1, 0.22, 0.36, 0.22, 0.1][k + 2];
      return s;
    });
    const max = Math.max(...smooth) || 1;
    const peak = smooth.indexOf(max);
    const d = tk(nowSec());
    const nowH = d.getUTCHours() + d.getUTCMinutes() / 60;
    const p = panel(T("profile"), T("tashkent"));
    p.append(el("div", "gst-sub", `${T("peak", { h: hhmm(peak) })} · ${T("now", { h: hhmm(nowH) })}`));
    const s = svg(100, 50, "gst-area gst-profile");
    const y = (v) => (48 - (v / max) * 40).toFixed(2);
    const pts = smooth.map((v, h) => `${((h / 23) * 100).toFixed(2)},${y(v)}`);
    shape(s, "polyline", { points: pts.join(" "), class: "gst-poly" });
    const x = (nowH / 24) * 100;
    const h0 = Math.floor(nowH) % 24;
    const vNow = smooth[h0] + (smooth[(h0 + 1) % 24] - smooth[h0]) * (nowH - Math.floor(nowH));
    shape(s, "line", { x1: x, x2: x, y1: 2, y2: 50, class: "gst-now" });
    shape(s, "circle", { cx: x, cy: y(vNow), r: 1.6, class: "gst-dot" });
    p.append(s);
    const axis = el("div", "gst-axis gst-axis-heat");
    ["00", "06", "12", "18", "24"].forEach((h) => axis.append(el("span", null, h)));
    p.append(axis);
    return p;
  }

  document.addEventListener("guestbook:data", (event) => {
    const list = (event.detail && event.detail.entries) || null;
    if (!list) return;
    const sig = `${list.length}:${list[0] ? list[0].id : ""}`;
    if (sig === signature && entries) return;
    signature = sig;
    entries = list;
    render();
  });
  document.addEventListener("langchange", render);
  // "ago" times and the "now" marker drift; refresh them once a minute while the guestbook is open
  setInterval(() => {
    if (entries && document.documentElement.dataset.view === "guests" && !document.hidden) render();
  }, 60000);
  render();
})();
