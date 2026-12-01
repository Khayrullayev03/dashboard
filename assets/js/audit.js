(function () {
  "use strict";

  // Network audit block under the "audit" service: when to order it, six animated checks, the steps and the result
  const S = window.SCENES;
  const I18N = window.I18N;
  if (!S || !I18N) return;
  const { makeGrid, blink, clamp } = S;
  const L = (v) => I18N.pick(v);
  const C = (ru, uz, en) => ({ ru, uz, en });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const W = 40;
  const H = 11;
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  const SPIN = "|/-\\";
  const spin = (t) => SPIN[Math.floor(t * 10) % 4];
  const SYM = ["✓", "!", "✕"];
  const COL = [2, 3, 1];

  const WHEN = {
    title: C("Когда нужен аудит", "Audit qachon kerak", "When you need an audit"),
    items: C(
      [
        "сеть тормозит",
        "частые сбои",
        "переезд или новый офис",
        "смена айтишника",
        "после вируса или взлома",
        "перед покупкой оборудования",
      ],
      [
        "tarmoq sekin ishlaydi",
        "tez-tez nosozliklar",
        "ko‘chish yoki yangi ofis",
        "IT-xodim almashganda",
        "virus yoki buzib kirishdan keyin",
        "uskuna sotib olishdan oldin",
      ],
      [
        "the network is slow",
        "frequent outages",
        "moving or a new office",
        "a new IT person",
        "after a virus or a breach",
        "before buying equipment",
      ]
    ),
  };

  const STEPS = {
    title: C("Как проходит аудит", "Audit qanday o‘tadi", "How the audit works"),
    items: C(
      [
        "Созвон или встреча: задачи, жалобы, размер сети",
        "Выезд на объект: серверная, СКС, Wi-Fi, сбор данных",
        "Проверки и анализ: оборудование, скорость, безопасность",
        "Отчёт простым языком: проблемы, риски, план",
        "По желанию — исправлю найденное сам",
      ],
      [
        "Qo‘ng‘iroq yoki uchrashuv: vazifalar, shikoyatlar, tarmoq hajmi",
        "Obyektga chiqish: server xonasi, SKT, Wi-Fi, ma’lumot yig‘ish",
        "Tekshiruv va tahlil: uskunalar, tezlik, xavfsizlik",
        "Oddiy tilda hisobot: muammolar, xavflar, reja",
        "Xohishingizga ko‘ra — topilganlarni o‘zim tuzataman",
      ],
      [
        "A call or meeting: goals, complaints, network size",
        "On-site visit: server room, cabling, Wi-Fi, data collection",
        "Checks and analysis: equipment, speed, security",
        "A plain-language report: problems, risks, plan",
        "If you want, I fix what was found myself",
      ]
    ),
  };

  const RESULT = {
    title: C("Что вы получите", "Siz nima olasiz", "What you get"),
    items: C(
      [
        "Карта сети и список всего оборудования",
        "Найденные проблемы с оценкой риска",
        "План исправлений по приоритетам и примерный бюджет",
        "Рекомендации, понятные руководителю, а не только айтишнику",
      ],
      [
        "Tarmoq xaritasi va barcha uskunalar ro‘yxati",
        "Xavf darajasi baholangan topilgan muammolar",
        "Ustuvorlik bo‘yicha tuzatish rejasi va taxminiy byudjet",
        "Nafaqat IT-xodimga, balki rahbarga ham tushunarli tavsiyalar",
      ],
      [
        "A network map and a list of all equipment",
        "The problems found, each with a risk rating",
        "A prioritised fix plan with a rough budget",
        "Recommendations a manager can follow, not only an IT person",
      ]
    ),
    note: C(
      "Проверки — только с письменного согласия владельца сети. Результаты получает только заказчик.",
      "Tekshiruvlar faqat tarmoq egasining yozma roziligi bilan o‘tkaziladi. Natijalarni faqat buyurtmachi oladi.",
      "Checks are done only with the network owner's written consent. Only the client receives the results."
    ),
    cta: C("Заказать аудит", "Audit buyurtma qilish", "Order an audit"),
  };

  // Office floor plan for the Wi-Fi card: two access points, a wall with a door, a surveyor walking a loop
  const APS = [
    [5, 2],
    [20, 3],
  ];
  const WALK = S.path(
    [3, 2],
    [11, 2],
    [11, 7],
    [3, 7],
    [3, 4],
    [8, 4],
    [8, 7],
    [24, 7],
    [24, 2],
    [15, 2],
    [15, 5],
    [17, 7],
    [8, 7],
    [8, 4],
    [3, 4],
    [3, 2]
  );
  function signal(x, y, t) {
    let best = 0;
    APS.forEach(([ax, ay]) => {
      const d = Math.hypot((x - ax) / 2, y - ay);
      let s = clamp(1 - d / 7.5);
      const crossesWall = (ax - 13) * (x - 13) < 0 && ay + ((y - ay) * (13 - ax)) / (x - ax || 1) < 5.5;
      if (crossesWall) s *= 0.55;
      best = Math.max(best, s);
    });
    return clamp(best + Math.sin(x * 1.7 + y * 2.3 + t * 2) * 0.04);
  }
  const dbm = (s) => Math.round(-90 + s * 58);

  const LOAD = [
    0.12, 0.18, 0.25, 0.38, 0.52, 0.66, 0.74, 0.86, 0.93, 0.96, 0.94, 0.9, 0.71, 0.48, 0.42, 0.55, 0.68, 0.77, 0.81,
    0.74, 0.79, 0.72, 0.66, 0.6, 0.52, 0.4, 0.31, 0.22, 0.15, 0.1,
  ];
  const PARTIAL = " ▁▂▃▄▅▆▇█";

  const CARDS = [
    {
      id: "inventory",
      title: C("Инвентаризация и карта сети", "Inventarizatsiya va tarmoq xaritasi", "Inventory and network map"),
      points: C(
        [
          "Нахожу все устройства в сети: роутеры, коммутаторы, ПК, камеры, принтеры",
          "Выявляю неизвестные и лишние подключения",
          "Рисую понятную схему сети",
        ],
        [
          "Tarmoqdagi barcha qurilmalarni topaman: routerlar, kommutatorlar, kompyuterlar, kameralar, printerlar",
          "Noma’lum va ortiqcha ulanishlarni aniqlayman",
          "Tarmoqning tushunarli sxemasini chizaman",
        ],
        [
          "I find every device on the network: routers, switches, PCs, cameras, printers",
          "I spot unknown and unneeded connections",
          "I draw a clear network diagram",
        ]
      ),
      draw(g, t) {
        const c = t % 9;
        const rows = [
          ["10.0.0.1", "MikroTik", "router", 0],
          ["10.0.0.2", "Cisco", "switch", 0],
          ["10.0.0.10", "HP", "printer", 0],
          ["10.0.0.23", "Hikvision", "camera", 1],
          ["10.0.0.31", "Dell", "server", 0],
          ["10.0.0.77", "???", "unknown", 2],
        ];
        const prog = clamp(c / 6.6);
        g.put(0, 0, "IP         VENDOR     TYPE", 2);
        rows.forEach(([ip, vendor, type, v], i) => {
          const at = 0.6 + i * 0.95;
          if (c < at) return;
          const fresh = c < at + 0.5;
          g.put(0, 1 + i, ip, fresh ? 1 : 0);
          g.put(11, 1 + i, vendor, v === 2 ? 1 : 2);
          g.put(22, 1 + i, type, v === 2 ? 1 : 0);
          g.put(31, 1 + i, SYM[v], COL[v]);
          if (v === 2) g.put(33, 1 + i, blink(t, 0.6) ? "who?" : "", 1);
        });
        g.put(0, 8, "scan 10.0.0.0/24", 2);
        g.bar(17, 8, 14, prog, 1, 2, "▓", "░");
        g.put(32, 8, `${Math.round(prog * 100)}%`.padStart(4), prog >= 1 ? 3 : 2);
        const n = Math.round(prog * 23);
        g.put(0, 9, `found ${pad(n)} devices`, 0);
        if (c >= 0.6 + 5 * 0.95) g.put(19, 9, "· 1 unknown", 1);
        if (prog >= 1) g.put(0, 10, "› map saved → network-map.pdf", 3);
        else g.put(0, 10, `› ping sweep · arp · snmp ${spin(t)}`, 2);
      },
    },
    {
      id: "cabling",
      title: C("СКС и серверная", "SKT va server xonasi", "Cabling and server room"),
      points: C(
        [
          "Проверка линий тестером: обрывы и плохие пары",
          "Маркировка портов, порядок в шкафу",
          "Температура, ИБП и питание",
        ],
        [
          "Liniyalarni tester bilan tekshirish: uzilishlar va yomon juftliklar",
          "Portlarni belgilash, shkafdagi tartib",
          "Harorat, UPS va elektr ta’minoti",
        ],
        [
          "Testing runs with a cable tester: breaks and bad pairs",
          "Port labels and order in the rack",
          "Temperature, UPS and power",
        ]
      ),
      draw(g, t) {
        const c = t % 10.5;
        const STEP = 0.38;
        const k = Math.min(24, Math.floor(c / STEP));
        const BAD = { 7: 1, 19: 0 };
        const PAIRS = ["12", "36", "45", "78"];
        const NOLABEL = [4, 15, 22];
        g.put(0, 0, "PATCH PANEL A", 3);
        g.put(33, 0, "rack-01", 2);
        let faults = 0;
        let unlabeled = 0;
        for (let p = 1; p <= 24; p++) {
          const row = p <= 12 ? 0 : 1;
          const x = ((p - 1) % 12) * 3;
          const tested = p <= k;
          const cur = p === k + 1;
          g.put(x, 1 + row * 2, pad(p), cur ? 3 : 2);
          const bad = tested && BAD[p] != null;
          if (bad) faults++;
          g.put(
            x,
            2 + row * 2,
            cur ? "▪" : tested ? "■" : "□",
            cur ? (blink(t, 0.25) ? 1 : 3) : bad ? 1 : tested ? 0 : 2
          );
          if (tested && NOLABEL.includes(p)) {
            unlabeled++;
            g.put(x + 1, 2 + row * 2, "?", 3);
          }
        }
        if (k < 24) {
          const port = k + 1;
          const sub = (c / STEP) % 1;
          g.put(0, 6, `port ${pad(port)}`, 3);
          PAIRS.forEach((pair, j) => {
            if (sub < 0.15 + j * 0.2) return;
            const broken = BAD[port] === j;
            g.put(9 + j * 5, 6, `${pair} ${broken ? "✕" : "✓"}`, broken ? 1 : 2);
          });
        } else g.put(0, 6, "all 24 ports tested", 3);
        g.put(0, 7, `faults ${faults} · no label ${unlabeled}`, faults ? 1 : 2);
        g.put(0, 8, "rack 31°C", c > 6 ? 1 : 2);
        if (c > 6) g.put(10, 8, "! hot", 1);
        g.put(17, 8, "ups 12 min", 2);
        const last = faults
          ? k >= 19
            ? "› port 19: pair 1-2 broken"
            : "› port 07: pair 3-6 broken"
          : "› testing pairs…";
        g.put(0, 10, last, faults ? 1 : 2);
      },
    },
    {
      id: "wifi",
      title: C("Покрытие Wi-Fi", "Wi-Fi qamrovi", "Wi-Fi coverage"),
      points: C(
        ["Замеры сигнала по всему офису", "Мёртвые зоны и помехи между точками", "Каналы, мощность и места установки"],
        [
          "Butun ofis bo‘ylab signalni o‘lchash",
          "O‘lik zonalar va nuqtalar orasidagi xalaqitlar",
          "Kanallar, quvvat va o‘rnatish joylari",
        ],
        [
          "Signal measurements across the whole office",
          "Dead zones and interference between access points",
          "Channels, power and mounting spots",
        ]
      ),
      draw(g, t) {
        g.box(0, 0, 27, 10, 2, "floor 1", 2);
        for (let y = 1; y <= 8; y++)
          for (let x = 1; x <= 25; x++) {
            const s = signal(x, y, t);
            if (s > 0.72) g.put(x, y, "▓", 5);
            else if (s > 0.48) g.put(x, y, "▒", 5);
            else if (s > 0.24) g.put(x, y, "░", 2);
            else g.put(x, y, "·", 1);
          }
        for (let y = 1; y <= 5; y++) g.put(13, y, "│", 2);
        g.put(13, 0, "┬", 2);
        APS.forEach(([x, y], i) => g.put(x, y, `A${i + 1}`, 3));
        const [wx, wy] = WALK[Math.floor(t * 4) % WALK.length];
        const s = signal(wx, wy, t);
        const level = dbm(s);
        const v = level >= -67 ? 0 : level >= -75 ? 1 : 2;
        g.put(wx, wy, "◎", blink(t, 0.4) ? 3 : 1);
        g.put(29, 0, "A1 ch 6", 2);
        g.put(29, 1, "A2 ch 6", 2);
        g.put(37, 1, "!", 3);
        g.put(29, 3, "probe", 2);
        g.put(29, 4, `${level} dBm`, COL[v]);
        g.put(29, 5, SYM[v], COL[v]);
        g.put(29, 7, "dead", 1);
        g.put(29, 8, "zone ✕", 1);
        g.put(0, 10, blink(t, 6) ? "› A1 and A2 share channel 6" : "› no signal by the far wall", blink(t, 6) ? 3 : 1);
      },
    },
    {
      id: "speed",
      title: C("Скорость и узкие места", "Tezlik va tor joylar", "Speed and bottlenecks"),
      points: C(
        [
          "Загрузка канала в течение рабочего дня",
          "Задержки, потери пакетов, джиттер",
          "Где именно сеть упирается в потолок",
        ],
        [
          "Ish kuni davomida kanal yuklamasi",
          "Kechikishlar, paketlar yo‘qolishi, jitter",
          "Tarmoq aynan qayerda chegaraga yetadi",
        ],
        ["Link load over the working day", "Latency, packet loss, jitter", "Exactly where the network hits its limit"]
      ),
      draw(g, t) {
        const c = t % 10;
        const cols = Math.min(LOAD.length, Math.floor(c / 0.22) + 1);
        const ROWS = 6;
        for (let i = 0; i < cols; i++) {
          const v = LOAD[i] + (i === cols - 1 ? Math.sin(t * 9) * 0.02 : 0);
          const h = clamp(v) * ROWS;
          const tone = v > 0.9 ? 1 : v > 0.7 ? 0 : 2;
          for (let r = 0; r < ROWS; r++) {
            const fill = clamp(h - r, 0, 1);
            const ch = PARTIAL[Math.round(fill * 8)];
            if (ch !== " ") g.put(i, ROWS - 1 - r, ch, tone);
          }
        }
        g.put(0, 6, "08    10    12    14    16    18", 2);
        g.put(31, 0, "uplink", 2);
        g.put(31, 1, "100M", 0);
        const peak = cols > 9;
        if (peak) g.put(31, 2, "max 96%", 1);
        g.put(31, 3, "ping 4ms", 2);
        g.put(31, 4, "loss 0.8%", 3);
        g.put(31, 5, "jit 11ms", 2);
        if (peak && cols > 12) g.put(0, 8, "busiest 10:00–12:00 · channel full", 1);
        g.put(0, 9, cols >= LOAD.length ? "calls lag · files slow at peak" : `measuring ${spin(t)}`, 2);
        if (cols >= LOAD.length) g.put(0, 10, "› fix: QoS for calls + 2nd uplink", 3);
      },
    },
    {
      id: "security",
      title: C("Безопасность", "Xavfsizlik", "Security"),
      points: C(
        [
          "Пароли по умолчанию и устаревшие прошивки",
          "Открытые наружу порты и гостевая сеть",
          "Права доступа и резервные копии",
        ],
        [
          "Standart parollar va eskirgan proshivkalar",
          "Tashqariga ochiq portlar va mehmon tarmog‘i",
          "Kirish huquqlari va zaxira nusxalar",
        ],
        [
          "Default passwords and outdated firmware",
          "Ports open to the internet and the guest network",
          "Access rights and backups",
        ]
      ),
      draw(g, t) {
        const c = t % 11;
        const items = [
          ["default passwords", 2, "2 found"],
          ["firmware updates", 1, "3 outdated"],
          ["open ports (WAN)", 2, "8291 3389"],
          ["guest wi-fi isolated", 2, "no"],
          ["admin rights", 1, "6 users"],
          ["offline backups", 0, "yes"],
          ["antivirus", 0, "24/24"],
        ];
        const count = [0, 0, 0];
        items.forEach(([label, v, res], i) => {
          const at = 0.5 + i * 1.0;
          if (c < at) return;
          const ready = c >= at + 0.7;
          g.put(0, i, label, ready ? 0 : 1);
          if (!ready) g.put(22, i, spin(t), 1);
          else {
            count[v]++;
            g.put(22, i, `${SYM[v]} ${res}`, COL[v]);
          }
        });
        const risk = (count[2] * 2 + count[1]) / 8;
        g.put(0, 8, "risk", 2);
        g.bar(5, 8, 16, risk, 1, 2, "▓", "░");
        const word = risk >= 0.75 ? "HIGH" : risk >= 0.4 ? "MEDIUM" : "LOW";
        g.put(22, 8, word, risk >= 0.4 ? 1 : 2);
        const all = count[0] + count[1] + count[2] === items.length;
        g.put(
          0,
          10,
          all ? `› ${count[2]} critical · ${count[1]} important · ${count[0]} ok` : `› checking… ${spin(t)}`,
          all ? 3 : 2
        );
      },
    },
    {
      id: "report",
      title: C("Отчёт и план", "Hisobot va reja", "Report and plan"),
      points: C(
        [
          "Оценка состояния сети и список проблем",
          "Каждая проблема: критично, важно или желательно",
          "План работ по срокам и примерный бюджет",
        ],
        [
          "Tarmoq holatini baholash va muammolar ro‘yxati",
          "Har bir muammo: jiddiy, muhim yoki istalgan",
          "Muddatlar bo‘yicha ishlar rejasi va taxminiy byudjet",
        ],
        [
          "A network health score and a list of problems",
          "Each problem rated critical, important or nice to have",
          "A timed work plan and a rough budget",
        ]
      ),
      draw(g, t) {
        const c = t % 10;
        g.box(0, 0, W, 10, 2, "REPORT · office.lan", 3);
        g.put(31, 0, " sample ", 2);
        const score = Math.round(54 * clamp(c / 1.4));
        g.put(2, 1, `health ${String(score).padStart(3)}/100`, score < 60 ? 1 : 3);
        g.bar(22, 1, 15, score / 100, 1, 2, "▓", "░");
        const sev = [
          ["✕ critical", 3, 1],
          ["! important", 2, 3],
          ["· nice to have", 4, 2],
        ];
        sev.forEach(([label, n, col], i) => {
          const grow = clamp((c - 1.4 - i * 0.3) / 0.8);
          g.put(2, 2 + i, label, col);
          g.put(18, 2 + i, String(n), col);
          g.put(20, 2 + i, "██".repeat(Math.round(n * grow)), col);
        });
        g.put(2, 5, "PLAN", 3);
        const plan = [
          ["week 1 ", "✕ ports, guest wi-fi", 1],
          ["month 1", "! firmware, passwords", 3],
          ["later  ", "· labels, ups, cooling", 2],
        ];
        plan.forEach(([when, what, col], i) => {
          const at = 3.4 + i * 0.9;
          if (c < at) return;
          const text = `${when} ${what}`;
          g.put(2, 6 + i, text.slice(0, Math.ceil(clamp((c - at) / 0.6) * text.length)), col);
        });
        g.put(0, 10, c > 6.6 ? "› report.pdf ✓ map · issues · plan" : `› writing report ${spin(t)}`, c > 6.6 ? 3 : 2);
      },
    },
  ];

  let active = null;

  function create() {
    if (active) active.dispose();
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const list = (cls, items, tag = "ul") => {
      const ul = el(tag, cls);
      (L(items) || []).forEach((p, i) => {
        const li = el("li", null, p);
        li.style.setProperty("--i", i);
        ul.append(li);
      });
      return ul;
    };

    const block = el("div", "office-block audit-block");

    const when = el("div", "audit-when");
    when.append(el("h4", "audit-label", L(WHEN.title)));
    const chips = list("skill-chips audit-chips", WHEN.items);
    chips.querySelectorAll("li").forEach((li) => (li.className = "skill-chip"));
    when.append(chips);
    block.append(when);

    const grid = el("div", "secure-grid audit-grid");
    const players = [];
    CARDS.forEach((card, i) => {
      const pre = el("pre", "asc office-pre");
      pre.setAttribute("aria-hidden", "true");
      pre.style.setProperty("--cols", W);
      const screen = el("div", "office-screen");
      screen.append(pre);
      const bar = el("div", "term-bar");
      bar.append(el("span", null, `~/audit/${pad(i + 1)}-${card.id}`), el("span", "live", "●"));
      const info = el("div", "secure-info");
      info.append(el("h4", "secure-title", L(card.title)), list("points", card.points));
      const box = el("article", "term secure-card");
      box.append(bar, screen, info);
      grid.append(box);
      const g = makeGrid(W, H);
      const player = {
        box,
        visible: false,
        draw(time) {
          g.clear();
          card.draw(g, time);
          g.paint(pre);
        },
      };
      player.draw(8.6);
      players.push(player);
    });
    block.append(grid);

    const flow = el("div", "audit-flow");
    const steps = el("article", "term audit-steps");
    const sbar = el("div", "term-bar");
    sbar.append(el("span", null, "~/audit/process.md"));
    steps.append(sbar, el("h4", "secure-title", L(STEPS.title)), list("audit-step-list", STEPS.items, "ol"));
    const result = el("article", "term audit-result");
    const rbar = el("div", "term-bar");
    rbar.append(el("span", null, "~/audit/result.md"));
    const cta = el("a", "cta-btn is-primary", `[ ${L(RESULT.cta)} ]`);
    cta.href = "#contact";
    result.append(
      rbar,
      el("h4", "secure-title", L(RESULT.title)),
      list("points", RESULT.items),
      el("p", "audit-note", L(RESULT.note)),
      cta
    );
    flow.append(steps, result);
    block.append(flow);

    let raf = 0;
    let last = 0;
    const start = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - last < 110) return;
      last = now;
      const time = (now - start) / 1000;
      players.forEach((p) => p.visible && p.draw(time));
    }
    function sync() {
      const run = !reduceMotion && !document.hidden && players.some((p) => p.visible);
      if (run && !raf) raf = requestAnimationFrame(frame);
      else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              const p = players.find((x) => x.box === entry.target);
              if (p) p.visible = entry.isIntersecting;
            });
            sync();
          })
        : null;
    if (observer) players.forEach((p) => observer.observe(p.box));
    else players.forEach((p) => (p.visible = true));
    document.addEventListener("visibilitychange", sync);

    active = {
      dispose() {
        cancelAnimationFrame(raf);
        raf = 0;
        if (observer) observer.disconnect();
        document.removeEventListener("visibilitychange", sync);
      },
    };
    return block;
  }

  window.AUDIT = { create };
})();
