(function () {
  "use strict";

  // ASCII map of Uzbekistan on the Info page: real outline (Natural Earth), real city coordinates,
  // Tashkent time and the visitor's distance to Tashkent. Draws only while the map is on screen.
  const page = document.querySelector('[data-page="info"]');
  const pre = page && page.querySelector("[data-uz-map]");
  const MAP = window.UZ_MAP;
  if (!pre || !MAP || !window.SCENES || !window.I18N) return;

  const I18N = window.I18N;
  const { pick } = I18N;
  const { makeGrid, blink } = window.SCENES;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const W = MAP.cols;
  const H = MAP.rows;
  const g = makeGrid(W, H);
  pre.style.setProperty("--cols", W);

  const TASHKENT = { lat: 41.2995, lon: 69.2401 };
  // [lat, lon, names, preferred label sides]
  const CITIES = [
    [41.2995, 69.2401, { ru: "Ташкент", uz: "Toshkent", en: "Tashkent" }, "LUR", true],
    [39.6542, 66.9597, { ru: "Самарканд", uz: "Samarqand", en: "Samarkand" }, "RDL"],
    [39.7747, 64.4286, { ru: "Бухара", uz: "Buxoro", en: "Bukhara" }, "LDR"],
    [41.3783, 60.3639, { ru: "Хива", uz: "Xiva", en: "Khiva" }, "RDL"],
    [42.4531, 59.6103, { ru: "Нукус", uz: "Nukus", en: "Nukus" }, "RLU"],
    [40.9983, 71.6726, { ru: "Наманган", uz: "Namangan", en: "Namangan" }, "URL"],
    [40.7821, 72.3442, { ru: "Андижан", uz: "Andijon", en: "Andijan" }, "RLD"],
    [40.3864, 71.7864, { ru: "Фергана", uz: "Farg'ona", en: "Fergana" }, "DLR"],
    [40.1158, 67.8422, { ru: "Джизак", uz: "Jizzax", en: "Jizzakh" }, "RUL"],
    [40.0844, 65.3792, { ru: "Навои", uz: "Navoiy", en: "Navoiy" }, "URL"],
    [38.8606, 65.7891, { ru: "Карши", uz: "Qarshi", en: "Karshi" }, "RLD"],
    [37.2242, 67.2783, { ru: "Термез", uz: "Termiz", en: "Termez" }, "RLU"],
  ].map(([lat, lon, name, sides, capital]) => ({ lat, lon, name, sides, capital: !!capital }));
  const ALIASES = {
    ferghana: "fergana",
    samarqand: "samarkand",
    buxoro: "bukhara",
    navoi: "navoiy",
    dzhizak: "jizzakh",
    jizzax: "jizzakh",
    qarshi: "karshi",
    termiz: "termez",
    andijon: "andijan",
    xiva: "khiva",
    toshkent: "tashkent",
    fargona: "fergana",
  };
  const norm = (v) =>
    String(v || "")
      .toLowerCase()
      .replace(/[^a-zа-яё]/g, "");
  function cityName(raw) {
    const key = ALIASES[norm(raw)] || norm(raw);
    const hit = CITIES.find((c) => norm(c.name.en) === key || norm(c.name.ru) === key || norm(c.name.uz) === key);
    return hit ? pick(hit.name) : raw;
  }
  const NEIGHBOURS = [
    [44.9, 63.2, { ru: "КАЗАХСТАН", uz: "QOZOG'ISTON", en: "KAZAKHSTAN" }],
    [39.5, 59.4, { ru: "ТУРКМЕНИСТАН", uz: "TURKMANISTON", en: "TURKMENISTAN" }],
    [36.95, 66.2, { ru: "АФГАНИСТАН", uz: "AFG'ONISTON", en: "AFGHANISTAN" }],
    [38.4, 70.6, { ru: "ТАДЖИКИСТАН", uz: "TOJIKISTON", en: "TAJIKISTAN" }],
    [42.75, 71.6, { ru: "КЫРГЫЗСТАН", uz: "QIRG'IZISTON", en: "KYRGYZSTAN" }],
  ];
  const TEXT = {
    capital: { ru: "столица", uz: "poytaxt", en: "capital" },
    city: { ru: "город", uz: "shahar", en: "city" },
    you: { ru: "вы", uz: "siz", en: "you" },
    here: { ru: "вы здесь", uz: "siz shu yerdasiz", en: "you are here" },
    toTashkent: { ru: "до Ташкента", uz: "Toshkentgacha", en: "to Tashkent" },
    km: { ru: "км", uz: "km", en: "km" },
    locating: { ru: "ищу вас…", uz: "joylashuv aniqlanmoqda…", en: "locating you…" },
    time: { ru: "Ташкент", uz: "Toshkent", en: "Tashkent" },
  };

  const cell = (lat, lon) => [
    Math.round(((lon - MAP.lonW) / (MAP.lonE - MAP.lonW)) * (W - 1)),
    Math.round(((MAP.latN - lat) / (MAP.latN - MAP.latS)) * (H - 1)),
  ];
  const land = (x, y) => {
    const row = MAP.lines[y] || "";
    return x >= 0 && x < row.length && row[x] !== " ";
  };
  const capitalCell = cell(TASHKENT.lat, TASHKENT.lon);

  function distanceKm(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  function tashkentTime() {
    try {
      return new Date().toLocaleTimeString(I18N.locale, { timeZone: "Asia/Tashkent", hour12: false });
    } catch (e) {
      const d = new Date(Date.now() + 5 * 3600 * 1000);
      return d.toISOString().slice(11, 19);
    }
  }

  let loc = null;
  let layout = null;

  // Legend in the empty north-east corner (Kazakhstan); labels never overlap it, markers or each other.
  function legendLines() {
    const lines = [`${pick(TEXT.time)} ${tashkentTime()} · UTC+5`];
    if (!loc) lines.push(pick(TEXT.locating));
    else {
      const km = Math.round(distanceKm(loc, TASHKENT)).toLocaleString(I18N.locale);
      const approx = loc.source === "tz" ? "≈" : "";
      const city = cityName(loc.city || "").slice(0, 14);
      if (loc.cc === "UZ" && city) lines.push(`${pick(TEXT.you)}: ${city} · ${approx}${km} ${pick(TEXT.km)}`);
      else lines.push(`${pick(TEXT.toTashkent)}: ${approx}${km} ${pick(TEXT.km)}`);
    }
    lines.push(`◎ ${pick(TEXT.capital)}  ● ${pick(TEXT.city)}  ■ ${pick(TEXT.you)}`);
    return lines;
  }

  function buildLayout() {
    const taken = new Uint8Array(W * H);
    const mark = (x, y, len) => {
      for (let i = 0; i < len; i++) if (x + i >= 0 && x + i < W && y >= 0 && y < H) taken[y * W + x + i] = 1;
    };
    const free = (x, y, len) => {
      if (y < 0 || y >= H || x < 0 || x + len > W) return false;
      for (let i = 0; i < len; i++) if (taken[y * W + x + i]) return false;
      return true;
    };

    const legendW = Math.max(31, ...legendLines().map((l) => [...l].length + 4));
    const legend = { x: W - legendW, y: 0, w: legendW, h: 5 };
    for (let y = legend.y; y < legend.y + legend.h + 1; y++) mark(legend.x - 1, y, legend.w + 1);

    let cities = CITIES.map((c) => ({ ...c, cell: cell(c.lat, c.lon), label: pick(c.name) }));
    let you = null;
    if (loc) {
      const [x, y] = cell(loc.lat, loc.lon);
      if (x >= 1 && x < W - 1 && y >= 0 && y < H) you = { cell: [x, y], label: pick(TEXT.here) };
    }
    if (you) {
      const near = cities.find((c) => Math.abs(c.cell[0] - you.cell[0]) <= 1 && Math.abs(c.cell[1] - you.cell[1]) <= 1);
      if (near) {
        you.label = `${near.label} · ${pick(TEXT.here)}`;
        you.capital = near.capital;
        cities = cities.filter((c) => c !== near);
      }
    }
    for (const c of cities) mark(c.cell[0], c.cell[1], 1);
    if (you) mark(you.cell[0] - 2, you.cell[1], 5);

    const neighbours = NEIGHBOURS.map(([lat, lon, name]) => {
      const label = pick(name);
      const [cx, y] = cell(lat, lon);
      const x = Math.max(0, Math.min(W - label.length, cx - Math.floor(label.length / 2)));
      return { x, y, label };
    }).filter((n) => free(n.x, n.y, n.label.length));
    neighbours.forEach((n) => mark(n.x - 1, n.y, n.label.length + 2));

    const place = (item, sides) => {
      const [x, y] = item.cell;
      const len = [...item.label].length;
      const spots = {
        R: [x + 2, y],
        L: [x - len - 1, y],
        U: [x - Math.floor(len / 2), y - 1],
        D: [x - Math.floor(len / 2), y + 1],
      };
      const order = [...sides, ..."RLUD"].filter((s, i, a) => a.indexOf(s) === i);
      for (const s of order) {
        const [lx, ly] = spots[s];
        // one empty cell of padding on both sides keeps neighbouring names apart
        if (free(lx - 1, ly, len + 2)) {
          mark(lx - 1, ly, len + 2);
          item.at = [lx, ly];
          return;
        }
      }
      item.at = null;
    };
    if (you) place(you, "URDL");
    cities.forEach((c) => place(c, c.sides));
    return { legend, cities, neighbours, you };
  }

  function draw(time) {
    if (!layout) layout = buildLayout();
    const { legend, cities, neighbours, you } = layout;
    g.clear();

    // graticule every 2° of latitude and 4° of longitude
    for (let lat = 38; lat <= 44; lat += 2) {
      const [, y] = cell(lat, MAP.lonW);
      for (let x = 0; x < W; x += 3) if (!land(x, y)) g.put(x, y, "·", 2);
      g.put(W - 3, y, `${lat}°`, 2);
    }
    for (let lon = 60; lon <= 72; lon += 4) {
      const [x] = cell(MAP.latN, lon);
      for (let y = 0; y < H - 1; y += 2) if (!land(x, y)) g.put(x, y, "·", 2);
      g.put(x - 1, H - 1, `${lon}°`, 2);
    }

    // outline; a scan line sweeps west to east like on the world map
    const sweep = reduceMotion ? -99 : ((time * 12) % (W + 30)) - 15;
    MAP.lines.forEach((line, y) =>
      [...line].forEach((ch, x) => {
        if (ch === " ") return;
        const d = sweep - x;
        g.put(x, y, ch, d >= 0 && d < 1.5 ? 3 : d >= 0 && d < 6 ? 5 : ch === "#" ? 0 : 2);
      })
    );
    const sx = Math.round(sweep);
    if (sx >= 0 && sx < W) for (let y = 0; y < H - 1; y++) if (!land(sx, y)) g.put(sx, y, "│", 5);

    neighbours.forEach((n) => g.put(n.x, n.y, n.label, 2));

    // visitor in or near Uzbekistan: link to Tashkent with a moving packet, pulsing rings
    if (you) {
      const [vx, vy] = you.cell;
      const [tx, ty] = capitalCell;
      const steps = Math.max(Math.abs(vx - tx), Math.abs(vy - ty));
      if (steps > 3) {
        for (let i = 2; i < steps - 1; i += 2)
          g.put(Math.round(tx + ((vx - tx) * i) / steps), Math.round(ty + ((vy - ty) * i) / steps), "·", 1);
        const k = reduceMotion ? 0.5 : (time * 0.5) % 1;
        g.put(Math.round(tx + (vx - tx) * k), Math.round(ty + (vy - ty) * k), "■", 1);
      }
    }

    cities.forEach((c, i) => {
      const [x, y] = c.cell;
      const lit = sweep - x >= 0 && sweep - x < 8;
      if (c.capital) g.put(x, y, "◎", 1);
      else g.put(x, y, reduceMotion || blink(time + i * 0.41, 1.8) ? "●" : "•", lit ? 3 : 1);
      if (c.at) g.put(c.at[0] - 1, c.at[1], ` ${c.label} `, c.capital ? 1 : lit ? 3 : 0);
    });

    if (you) {
      const [vx, vy] = you.cell;
      const r = reduceMotion ? 1 : Math.floor(time * 3) % 3;
      if (r > 0) {
        g.put(vx - r - 1, vy, "(", 1);
        g.put(vx + r + 1, vy, ")", 1);
      }
      g.put(vx, vy, you.capital && !blink(time, 0.6) ? "◎" : blink(time, 0.6) ? "■" : "□", 3);
      if (you.at) g.put(you.at[0] - 1, you.at[1], ` ${you.label} `, 1);
    }

    const lines = legendLines();
    for (let y = legend.y + 1; y < legend.y + legend.h - 1; y++) g.put(legend.x + 1, y, " ".repeat(legend.w - 2));
    g.box(
      legend.x,
      legend.y,
      legend.w,
      legend.h,
      2,
      pick({ ru: "УЗБЕКИСТАН", uz: "O'ZBEKISTON", en: "UZBEKISTAN" }),
      3
    );
    lines.forEach((l, i) => g.put(legend.x + 2, legend.y + 1 + i, l, i === 0 ? 3 : i === 1 && loc ? 1 : 2));
    g.paint(pre);
  }

  let started = false;
  let visible = false;
  let raf = 0;
  let last = 0;
  const t0 = performance.now();

  async function start() {
    if (started || !window.GEO) return;
    started = true;
    const found = await window.GEO.locate();
    if (found && Number.isFinite(found.lat) && Number.isFinite(found.lon)) {
      loc = found;
      layout = null;
      draw((performance.now() - t0) / 1000);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const lite = document.documentElement.dataset.perf === "lite";
    if (now - last < (reduceMotion ? 1000 : lite ? 240 : 140)) return;
    last = now;
    draw((now - t0) / 1000);
  }
  function sync() {
    const run = visible && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) start();
      sync();
    }).observe(pre);
  }
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("langchange", () => {
    layout = null;
    draw((performance.now() - t0) / 1000);
  });

  draw(0);
})();
