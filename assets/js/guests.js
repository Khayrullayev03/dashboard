(function () {
  "use strict";

  const I18N = window.I18N;
  const page = document.querySelector('[data-page="guests"]');
  if (!I18N || !page) return;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = (v) => (typeof v === "string" ? v : I18N.pick(v));
  const C = (ru, uz, en) => ({ ru, uz, en });
  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (e) {}
    },
  };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const button = (cls, text) => {
    const b = el("button", cls, text);
    b.type = "button";
    return b;
  };
  const bar = (path, right) => {
    const b = el("div", "term-bar");
    b.append(el("span", null, path));
    if (right) b.append(right);
    return b;
  };

  const TX = {
    morning: C("Доброе утро", "Xayrli tong", "Good morning"),
    day: C("Добрый день", "Xayrli kun", "Good afternoon"),
    evening: C("Добрый вечер", "Xayrli kech", "Good evening"),
    night: C("Доброй ночи", "Xayrli tun", "Good night"),
    guest: C("гость", "mehmon", "guest"),
    from: C("подключение из", "ulanish joyi", "connecting from"),
    unknown: C("где-то в интернете", "internetning qayeridir", "somewhere on the internet"),
    first: C(
      "вы здесь впервые — добро пожаловать!",
      "siz bu yerda birinchi marta — xush kelibsiz!",
      "first time here — welcome!"
    ),
    again: C(
      "визит №{n} — рад снова видеть",
      "{n}-tashrif — sizni yana ko‘rganimdan xursandman",
      "visit #{n} — good to see you again"
    ),
    time: C("у вас сейчас", "sizda hozir", "your time"),
    qOf: C("вопрос {n} из {total}", "{total} tadan {n}-savol", "question {n} of {total}"),
    yes: C("Да", "Ha", "Yes"),
    no: C("Нет", "Yo‘q", "No"),
    dunno: C("Не знаю", "Bilmayman", "Not sure"),
    grade: C("защита офиса", "ofis himoyasi", "office security"),
    tipsTitle: C(
      "Что стоит исправить в первую очередь",
      "Birinchi navbatda nimani tuzatish kerak",
      "What to fix first"
    ),
    perfect: C(
      "Отличный результат — у вас всё под контролем.",
      "Ajoyib natija — hammasi nazorat ostida.",
      "Great result — everything is under control."
    ),
    audit: C("Обсудить аудит в Telegram", "Telegram’da auditni muhokama qilish", "Discuss an audit on Telegram"),
    restart: C("Пройти заново", "Qaytadan o‘tish", "Start over"),
    verdict: [
      C(
        "Критично: офис уязвим, нужна срочная помощь.",
        "Jiddiy: ofis zaif, shoshilinch yordam kerak.",
        "Critical: the office is vulnerable and needs urgent help."
      ),
      C(
        "Слабо: много дыр, через которые можно потерять данные.",
        "Zaif: ma’lumotni yo‘qotish mumkin bo‘lgan teshiklar ko‘p.",
        "Weak: plenty of holes that can cost you data."
      ),
      C(
        "Средне: база есть, но риски остаются.",
        "O‘rtacha: asos bor, lekin xavflar qolmoqda.",
        "Fair: the basics are there, but risks remain."
      ),
      C(
        "Хорошо: осталось закрыть несколько пунктов.",
        "Yaxshi: bir nechta bandni yopish qoldi.",
        "Good: just a few points left to close."
      ),
      C(
        "Отлично: защита на высоком уровне.",
        "A’lo: himoya yuqori darajada.",
        "Excellent: protection is at a high level."
      ),
    ],
    nick: C("никнейм", "taxallus", "nickname"),
    text: C("ваш комментарий", "izohingiz", "your comment"),
    send: C("[ отправить ]", "[ yuborish ]", "[ send ]"),
    soon: C(
      "Гостевая книга открывается — совсем скоро здесь можно будет оставить комментарий.",
      "Mehmonlar kitobi ochilmoqda — tez orada bu yerda izoh qoldirish mumkin bo‘ladi.",
      "The guestbook is opening — you'll be able to leave a comment here very soon."
    ),
    empty: C("Пока пусто — станьте первым!", "Hozircha bo‘sh — birinchi bo‘ling!", "Nothing here yet — be the first!"),
    loading: C("Загружаю комментарии…", "Izohlar yuklanmoqda…", "Loading comments…"),
    error: C("Не удалось загрузить комментарии", "Izohlarni yuklab bo‘lmadi", "Couldn't load comments"),
    sent: C("Спасибо! Комментарий опубликован.", "Rahmat! Izoh e’lon qilindi.", "Thanks! Your comment is published."),
    rules: C(
      "Комментарий увидят все гости сайта. Ссылки не принимаются. От 300 символов — особый стиль «★ Легенда».",
      "Izohni saytning barcha mehmonlari ko‘radi. Havolalar qabul qilinmaydi. 300 belgidan — «★ Afsona» uslubi.",
      "Every visitor will see your comment. Links are not accepted. 300+ characters earn the «★ Legend» style."
    ),
    legend: C("★ легенда", "★ afsona", "★ legend"),
    noLinks: C(
      "Без ссылок, пожалуйста — уберите адрес сайта из текста",
      "Havolasiz, iltimos — matndan sayt manzilini olib tashlang",
      "No links, please — remove the web address from the text"
    ),
    tooShort: C("Напишите никнейм и комментарий", "Taxallus va izoh yozing", "Write a nickname and a comment"),
    wait: C(
      "Подождите {s} сек. перед следующим комментарием",
      "Keyingi izohdan oldin {s} soniya kuting",
      "Please wait {s} s before the next comment"
    ),
    dayLimit: C(
      "На сегодня лимит комментариев с вашей сети исчерпан — попробуйте завтра",
      "Bugun tarmog‘ingizdan izohlar chegarasi tugadi — ertaga urinib ko‘ring",
      "Today's comment limit for your network is reached — please try tomorrow"
    ),
    emoji: C("Эмодзи", "Emoji", "Emoji"),
    fail: C(
      "Не получилось отправить, попробуйте позже",
      "Yuborib bo‘lmadi, keyinroq urinib ko‘ring",
      "Couldn't send, please try later"
    ),
    more: C("[ показать ещё ]", "[ yana ko‘rsatish ]", "[ show more ]"),
    status: C("статус", "holat", "status"),
    served: C(
      ["обслужена {n} компания", "обслужено {n} компании", "обслужено {n} компаний"],
      ["{n} ta kompaniyaga xizmat ko‘rsatildi"],
      ["{n} company served", "{n} companies served"]
    ),
    count: C(
      ["{n} комментарий", "{n} комментария", "{n} комментариев"],
      ["{n} ta izoh"],
      ["{n} comment", "{n} comments"]
    ),
  };
  const T = (key, vars) => {
    let s = L(TX[key]);
    if (vars) Object.keys(vars).forEach((k) => (s = s.replace(`{${k}}`, vars[k])));
    return s;
  };

  const QUESTIONS = [
    [
      C(
        "Есть резервные копии важных данных, и восстановление из них проверялось за последние 3 месяца?",
        "Muhim ma’lumotlarning zaxira nusxalari bormi va ulardan tiklash so‘nggi 3 oyda tekshirilganmi?",
        "Do you back up important data, and was a restore tested in the last 3 months?"
      ),
      C(
        "Настроить ежедневные бэкапы по правилу 3-2-1 и раз в квартал проверять восстановление.",
        "Har kuni 3-2-1 qoidasi bo‘yicha zaxira nusxalashni sozlash va har chorakda tiklashni tekshirish.",
        "Set up daily 3-2-1 backups and test a restore every quarter."
      ),
      3,
    ],
    [
      C(
        "У каждого сотрудника свой логин, общих паролей нет?",
        "Har bir xodimning o‘z logini bormi, umumiy parollar yo‘qmi?",
        "Does every employee have their own login, with no shared passwords?"
      ),
      C(
        "Завести личные учётные записи (Active Directory) и отказаться от общих паролей.",
        "Shaxsiy hisoblar (Active Directory) yaratish va umumiy parollardan voz kechish.",
        "Create personal accounts (Active Directory) and drop shared passwords."
      ),
      2,
    ],
    [
      C(
        "Пароль Wi-Fi сменён с заводского, а гостевой Wi-Fi отделён от рабочей сети?",
        "Wi-Fi paroli zavod parolidan o‘zgartirilganmi, mehmon Wi-Fi ishchi tarmoqdan ajratilganmi?",
        "Is the Wi-Fi password changed from the default, and is guest Wi-Fi separated from the work network?"
      ),
      C(
        "Сменить пароль Wi-Fi и вынести гостей в отдельную сеть (VLAN).",
        "Wi-Fi parolini almashtirish va mehmonlarni alohida tarmoqqa (VLAN) chiqarish.",
        "Change the Wi-Fi password and move guests to a separate network (VLAN)."
      ),
      2,
    ],
    [
      C(
        "Заводские пароли на роутере, камерах и принтерах заменены?",
        "Router, kamera va printerlardagi zavod parollari almashtirilganmi?",
        "Are default passwords on the router, cameras and printers replaced?"
      ),
      C(
        "Заменить заводские пароли на всём сетевом оборудовании — это первое, что пробуют взломщики.",
        "Barcha tarmoq uskunalaridagi zavod parollarini almashtirish — buzg‘unchilar birinchi shuni sinaydi.",
        "Replace default passwords on all network gear — it's the first thing attackers try."
      ),
      2,
    ],
    [
      C(
        "Windows и программы обновляются регулярно?",
        "Windows va dasturlar muntazam yangilanadimi?",
        "Are Windows and software updated regularly?"
      ),
      C(
        "Включить автообновления или централизованно ставить обновления (WSUS).",
        "Avtomatik yangilanishni yoqish yoki yangilanishlarni markazlashgan holda o‘rnatish (WSUS).",
        "Turn on automatic updates or deploy them centrally (WSUS)."
      ),
      2,
    ],
    [
      C(
        "На всех компьютерах работает антивирус (хотя бы Защитник Windows)?",
        "Barcha kompyuterlarda antivirus ishlaydimi (hech bo‘lmasa Windows Defender)?",
        "Is antivirus running on every computer (at least Windows Defender)?"
      ),
      C(
        "Включить антивирус везде и проверить, что он обновляет базы.",
        "Hamma joyda antivirusni yoqish va bazalarini yangilashini tekshirish.",
        "Enable antivirus everywhere and make sure it updates."
      ),
      1,
    ],
    [
      C(
        "Уволенный сотрудник сразу теряет доступ ко всем системам?",
        "Ishdan bo‘shagan xodim barcha tizimlarga kirishni darhol yo‘qotadimi?",
        "Does a departing employee lose access to every system right away?"
      ),
      C(
        "Сделать чек-лист увольнения: отключить учётку, почту, VPN, сменить общие пароли.",
        "Ishdan bo‘shatish chek-listini tuzish: hisob, pochta, VPN’ni o‘chirish, umumiy parollarni almashtirish.",
        "Create an offboarding checklist: disable the account, mail, VPN, and rotate shared passwords."
      ),
      2,
    ],
    [
      C(
        "Почта и банк-клиент защищены двухфакторной аутентификацией?",
        "Pochta va bank-mijoz ikki bosqichli autentifikatsiya bilan himoyalanganmi?",
        "Are email and online banking protected with two-factor authentication?"
      ),
      C(
        "Включить двухфакторную защиту на почте, банке и админ-панелях.",
        "Pochta, bank va admin panellarida ikki bosqichli himoyani yoqish.",
        "Turn on two-factor authentication for email, banking and admin panels."
      ),
      2,
    ],
    [
      C(
        "Серверы и сетевое оборудование подключены к ИБП?",
        "Serverlar va tarmoq uskunalari UPS’ga ulanganmi?",
        "Are servers and network equipment on a UPS?"
      ),
      C(
        "Поставить ИБП, чтобы скачки и отключения света не ломали оборудование и данные.",
        "Kuchlanish sakrashlari va o‘chishlar uskuna va ma’lumotni buzmasligi uchun UPS o‘rnatish.",
        "Install a UPS so power surges and outages don't break hardware and data."
      ),
      1,
    ],
    [
      C(
        "Кто-то следит за серверами и сетью и получает оповещения о сбоях?",
        "Serverlar va tarmoqni kimdir kuzatib, nosozliklar haqida xabar oladimi?",
        "Does someone monitor servers and the network and get alerts about failures?"
      ),
      C(
        "Настроить мониторинг (Zabbix) с оповещениями в Telegram — узнавать о проблеме раньше сотрудников.",
        "Telegram’ga ogohlantirishli monitoringni (Zabbix) sozlash — muammoni xodimlardan oldin bilish.",
        "Set up monitoring (Zabbix) with Telegram alerts — hear about problems before your staff do."
      ),
      2,
    ],
  ];

  let visit = Number(store.get("guestVisits") || 0);
  try {
    if (!sessionStorage.getItem("guestSeen")) {
      visit += 1;
      store.set("guestVisits", String(visit));
      sessionStorage.setItem("guestSeen", "1");
    }
  } catch (e) {
    visit = visit || 1;
  }

  // Status strip: companies served (data.js → clients), one cell per company
  const statusBox = page.querySelector("[data-guest-served]");
  function renderStatus(animate) {
    const total = Number((window.PORTFOLIO || {}).clients) || 0;
    if (!statusBox || !total) return;
    const [before, after] = countLabel(total, "served").split(String(total));
    const num = el("b", "gs-num", String(total));
    const text = el("p", "gs-text");
    text.append(before || "", num, after || "");
    const cells = el("div", "gs-cells");
    cells.setAttribute("aria-hidden", "true");
    for (let i = 0; i < total; i++) {
      const c = el("i");
      c.style.setProperty("--i", i);
      cells.append(c);
    }
    const body = el("div", "gs-body");
    body.append(el("span", "gs-chip", L(TX.status)), text, cells);
    statusBox.classList.toggle("is-filling", !!animate && !reduceMotion);
    statusBox.replaceChildren(bar("~/guests/status", el("span", "live", "● ok")), body);
    if (!animate || reduceMotion) return;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1400);
      num.textContent = String(Math.round(total * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const greetBox = page.querySelector("[data-guest-greet]");
  let place = null;
  let greeted = false;

  function greetLines() {
    const h = new Date().getHours();
    const word = h >= 5 && h < 12 ? "morning" : h >= 12 && h < 18 ? "day" : h >= 18 && h < 23 ? "evening" : "night";
    const time = new Date().toLocaleTimeString(I18N.locale, { hour: "2-digit", minute: "2-digit" });
    return [
      `${T(word)}, ${T("guest")}.`,
      `${T("from")}: ${place || T("unknown")}`,
      visit > 1 ? `${T("again", { n: visit })}.` : T("first"),
      `${T("time")}: ${time}`,
    ];
  }

  function renderGreeting(animate) {
    if (!greetBox) return;
    const lines = greetLines();
    const pre = el("pre", "guest-greet-text");
    greetBox.replaceChildren(bar("~/guests/hello.sh", el("span", "live", "● online")), pre);
    if (!animate || reduceMotion) {
      pre.textContent = lines.map((l) => `> ${l}`).join("\n");
      return;
    }
    const full = lines.map((l) => `> ${l}`).join("\n");
    let i = 0;
    const step = () => {
      i = Math.min(full.length, i + 2);
      pre.textContent = full.slice(0, i);
      if (i < full.length) setTimeout(step, 18);
    };
    step();
  }

  async function locate() {
    const geo = window.GEO;
    if (!geo) return;
    try {
      const hit = await Promise.race([geo.locate(), new Promise((r) => setTimeout(() => r(null), 2500))]);
      const pick = hit && hit.city ? hit : geo.estimate ? geo.estimate() : null;
      if (pick && pick.city && !/^(UTC|GMT|Etc)|\//.test(pick.city))
        place = [pick.city, pick.country].filter(Boolean).join(", ");
    } catch (e) {}
  }

  const testBox = page.querySelector("[data-guest-test]");
  const test = { index: 0, answers: [] };

  function renderTest() {
    if (!testBox) return;
    const head = bar(
      "~/guests/office-audit",
      el("span", null, `${Math.min(test.index + 1, QUESTIONS.length)}/${QUESTIONS.length}`)
    );
    if (test.index >= QUESTIONS.length) return renderResult(head);
    const [q] = QUESTIONS[test.index];
    const body = el("div", "guest-test-body");
    const progress = el("div", "guest-progress");
    const fill = el("span");
    fill.style.setProperty("--w", `${(test.index / QUESTIONS.length) * 100}%`);
    progress.append(fill);
    const count = el("p", "guest-test-count", T("qOf", { n: test.index + 1, total: QUESTIONS.length }));
    const question = el("p", "guest-test-q", L(q));
    const choices = el("div", "guest-test-choices");
    [
      ["yes", 1],
      ["no", 0],
      ["dunno", 0.25],
    ].forEach(([key, value]) => {
      const b = button(`cta-btn${key === "yes" ? " is-primary" : ""}`, T(key));
      b.addEventListener("click", () => {
        test.answers[test.index] = value;
        test.index += 1;
        renderTest();
      });
      choices.append(b);
    });
    body.append(progress, count, question, choices);
    body.classList.add("is-in");
    testBox.replaceChildren(head, body);
  }

  function renderResult(head) {
    const total = QUESTIONS.reduce((n, q) => n + q[2], 0);
    const got = QUESTIONS.reduce((n, q, i) => n + q[2] * (test.answers[i] || 0), 0);
    const pct = Math.round((got / total) * 100);
    const grade = pct >= 90 ? "A" : pct >= 75 ? "B" : pct >= 55 ? "C" : pct >= 35 ? "D" : "F";
    const tier = pct >= 90 ? 4 : pct >= 75 ? 3 : pct >= 55 ? 2 : pct >= 35 ? 1 : 0;
    const body = el("div", "guest-test-body guest-result is-in");
    const badge = el("div", `sec-grade grade-${grade === "A" ? "a" : grade === "B" ? "b" : grade === "C" ? "c" : "d"}`);
    badge.append(el("span", "sec-grade-letter", grade), el("span", "sec-grade-label", `${T("grade")} · ${pct}%`));
    const side = el("div", "guest-result-side");
    side.append(el("p", "guest-verdict", L(TX.verdict[tier])));
    const weak = QUESTIONS.map((q, i) => [q, test.answers[i]]).filter(([, a]) => a !== 1);
    if (weak.length) {
      side.append(el("p", "guest-tips-title", T("tipsTitle")));
      const list = el("ol", "guest-tips");
      weak.sort((a, b) => b[0][2] - a[0][2]).forEach(([q]) => list.append(el("li", null, L(q[1]))));
      side.append(list);
    } else side.append(el("p", "guest-tips-title", T("perfect")));
    const actions = el("div", "guest-actions");
    const contacts = (window.PORTFOLIO && window.PORTFOLIO.contacts) || [];
    const tg = contacts.find((c) => c.label === "telegram");
    if (tg) {
      const a = el("a", "cta-btn is-primary", T("audit"));
      a.href = tg.href;
      a.target = "_blank";
      a.rel = "noopener";
      actions.append(a);
    }
    const again = button("cta-btn", T("restart"));
    again.addEventListener("click", () => {
      test.index = 0;
      test.answers = [];
      renderTest();
    });
    actions.append(again);
    side.append(actions);
    body.append(badge, side);
    testBox.replaceChildren(head, body);
  }

  const bookBox = page.querySelector("[data-guest-book]");
  // Comments live in Supabase (table `guestbook`): add_comment checks and rate-limits them,
  // list_comments returns the visible ones. The owner hides or deletes rows in the Table Editor.
  const site = window.SITE_CONFIG || {};
  const api = String(site.supabaseUrl || "").replace(/\/+$/, "");
  const apiKey = site.supabaseKey || "";
  const ready = Boolean(api && apiKey);
  const book = { stored: null, mine: [], failed: false, shown: 20, opened: 0, timer: 0 };
  // comments this long get the "★ Legend" look
  const LEGEND = 300;
  let bookUI = null;

  const LINK =
    /(https?:\/\/|www\.|t\.me\/|\b[\w-]+\.(?:com|net|org|ru|uz|io|me|xyz|top|info|site|online|shop|click|link|biz|club|pro)\b)/i;
  const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
  const cleanNick = (s) =>
    String(s || "")
      .replace(CONTROL, "")
      .replace(/\s+/g, " ")
      .trim();
  const cleanText = (s) =>
    String(s || "")
      .replace(CONTROL, "")
      .replace(/\r/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  const hasLink = (s) => LINK.test(s);
  // lengths in characters, not UTF-16 units: an emoji is one character, and a cut never splits one in half
  const upTo = (s, n) => Array.from(s).slice(0, n).join("");
  // the database allows one comment per visitor address every 20 seconds
  const COOLDOWN = 20000;
  const EMOJI = [
    "😀",
    "😂",
    "🤣",
    "😊",
    "😍",
    "🥰",
    "😘",
    "😎",
    "🤩",
    "🥳",
    "😇",
    "🤗",
    "🤔",
    "😏",
    "😅",
    "😢",
    "😭",
    "😡",
    "🤯",
    "😱",
    "🥺",
    "🙏",
    "👍",
    "👏",
    "🙌",
    "💪",
    "🤝",
    "✌️",
    "👋",
    "🔥",
    "❤️",
    "💯",
    "✨",
    "⭐\uFE0F",
    "🎉",
    "🎁",
    "🌹",
    "☕\uFE0F",
    "💻",
    "🚀",
    "⚡\uFE0F",
    "😺",
    "🐱",
    "🇺🇿",
  ];

  function rpc(name, body) {
    const headers = { apikey: apiKey, "Content-Type": "application/json" };
    if (apiKey.startsWith("eyJ")) headers.Authorization = `Bearer ${apiKey}`;
    return fetch(`${api}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body || {}),
      cache: "no-store",
    });
  }

  const fromRow = (r) => ({
    id: String(r.id),
    time: Math.floor(new Date(r.created_at).getTime() / 1000),
    nick: cleanNick(r.nick),
    text: cleanText(r.body),
    // a special frame the site owner gives to a comment (set in the database, never by visitors)
    frame: ["angel", "rose", "cat"].includes(r.frame) ? r.frame : "",
  });

  // "angel" frame decor: a sky with drifting clouds and twinkles inside the card, a wing on each side
  // and a shining star on top. Positions of the twinkles come from the comment id, so they never jump.
  const NS = "http://www.w3.org/2000/svg";
  // an angel wing spreading up and out from its root at (70, 44), with four feather tips
  const WING =
    "M70 44C58 26 36 10 6 4C16 14 20 18 22 22C12 24 8 28 6 32C18 33 24 34 28 36C18 40 14 46 12 52C24 50 32 48 38 48C30 54 28 60 28 66C40 60 52 54 70 44Z";
  const svgEl = (parent, tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (parent) parent.append(n);
    return n;
  };
  function wing(side) {
    const svg = svgEl(null, "svg", { viewBox: "0 0 76 72", class: `angel-wing is-${side}`, "aria-hidden": "true" });
    const outer = svgEl(svg, "g", side === "right" ? { transform: "translate(76 0) scale(-1 1)" } : {});
    const flap = svgEl(outer, "g", { class: "angel-flap" });
    svgEl(flap, "path", { d: WING, class: "angel-wing-shape" });
    svgEl(flap, "path", {
      d: "M68 44C52 34 34 22 16 12M66 45C50 40 34 36 14 32M64 46C50 46 40 48 24 52M62 47C52 52 44 56 34 62",
      class: "angel-wing-lines",
    });
    return svg;
  }
  function shiningStar() {
    const svg = svgEl(null, "svg", { viewBox: "-30 -30 60 60", class: "angel-star", "aria-hidden": "true" });
    svgEl(svg, "circle", { r: 16, class: "angel-star-glow" });
    const rays = svgEl(svg, "g", { class: "angel-star-rays" });
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const r1 = 9;
      const r2 = k % 2 ? 22 : 28;
      svgEl(rays, "line", {
        x1: (Math.cos(a) * r1).toFixed(1),
        y1: (Math.sin(a) * r1).toFixed(1),
        x2: (Math.cos(a) * r2).toFixed(1),
        y2: (Math.sin(a) * r2).toFixed(1),
      });
    }
    svgEl(svg, "path", {
      d: "M0 -15L3.6 -3.6L15 0L3.6 3.6L0 15L-3.6 3.6L-15 0L-3.6 -3.6Z",
      class: "angel-star-core",
    });
    return svg;
  }
  function angelDecor(seed) {
    const sky = el("div", "angel-sky");
    sky.setAttribute("aria-hidden", "true");
    sky.append(el("span", "angel-clouds is-far"), el("span", "angel-clouds is-near"));
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (let k = 0; k < 9; k++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const spark = el("span", "angel-spark");
      spark.style.left = `${4 + (h % 92)}%`;
      spark.style.top = `${24 + ((h >>> 8) % 68)}%`;
      spark.style.animationDelay = `${((h >>> 16) % 30) / 10}s`;
      sky.append(spark);
    }
    return [sky, wing("left"), wing("right"), shiningStar()];
  }

  // "rose" frame decor: falling petals inside the card, a rose branch on each side and a blooming rose on top
  function bloom(parent, cx, cy, r) {
    const g = svgEl(parent, "g", { class: "rose-bloom", transform: `translate(${cx} ${cy})` });
    for (let k = 0; k < 6; k++)
      svgEl(g, "ellipse", {
        rx: (r * 0.55).toFixed(1),
        ry: (r * 0.36).toFixed(1),
        cx: (r * 0.42).toFixed(1),
        transform: `rotate(${k * 60})`,
        class: "rose-petal-out",
      });
    for (let k = 0; k < 5; k++)
      svgEl(g, "ellipse", {
        rx: (r * 0.36).toFixed(1),
        ry: (r * 0.24).toFixed(1),
        cx: (r * 0.24).toFixed(1),
        transform: `rotate(${k * 72 + 30})`,
        class: "rose-petal-in",
      });
    const q = (r * 0.12).toFixed(1);
    svgEl(g, "path", {
      d: `M0 0m-${q} 0a${q} ${q} 0 1 1 ${q * 2} 0a${q * 2} ${q * 2} 0 1 1 -${q * 4} 0a${q * 3} ${q * 3} 0 1 1 ${q * 6} 0`,
      class: "rose-swirl",
    });
    return g;
  }
  function leaf(parent, x, y, angle, size) {
    svgEl(parent, "path", {
      d: "M0 0C6 -7 15 -7 20 0C15 6 6 6 0 0Z",
      transform: `translate(${x} ${y}) rotate(${angle}) scale(${size})`,
      class: "rose-leaf",
    });
  }
  function roseBranch(side) {
    const svg = svgEl(null, "svg", { viewBox: "0 0 76 72", class: `rose-branch is-${side}`, "aria-hidden": "true" });
    const outer = svgEl(svg, "g", side === "right" ? { transform: "translate(76 0) scale(-1 1)" } : {});
    const sway = svgEl(outer, "g", { class: "rose-sway" });
    svgEl(sway, "path", { d: "M70 44C56 40 40 32 22 20", class: "rose-stem" });
    leaf(sway, 52, 37, 200, 0.9);
    leaf(sway, 38, 29, 160, 0.8);
    leaf(sway, 46, 33, 120, 0.7);
    bloom(sway, 19, 17, 15);
    return svg;
  }
  function roseTop() {
    const svg = svgEl(null, "svg", { viewBox: "-30 -30 60 60", class: "rose-top", "aria-hidden": "true" });
    svgEl(svg, "circle", { r: 18, class: "rose-top-glow" });
    leaf(svg, -6, 8, 160, 1);
    leaf(svg, 6, 8, 20, 1);
    bloom(svg, 0, 0, 20);
    return svg;
  }
  function roseDecor(seed) {
    const garden = el("div", "rose-garden");
    garden.setAttribute("aria-hidden", "true");
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (let k = 0; k < 10; k++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const fall = el("span", "rose-fall");
      fall.style.left = `${3 + (h % 94)}%`;
      fall.style.animationDuration = `${6 + ((h >>> 8) % 50) / 10}s`;
      fall.style.animationDelay = `-${((h >>> 16) % 90) / 10}s`;
      fall.append(el("span", "rose-petal"));
      garden.append(fall);
    }
    return [garden, roseBranch("left"), roseBranch("right"), roseTop()];
  }

  // Everyone else gets one of twelve "cool" frames. The choice comes from the comment id, so it never changes on
  // reload; consecutive ids walk this list in order, and it is ordered so that neighbours never share a colour.
  const THEMES = [
    "matrix",
    "fire",
    "ocean",
    "neon",
    "forest",
    "circuit",
    "ice",
    "glitch",
    "aurora",
    "storm",
    "radar",
    "galaxy",
  ];
  const NICK = {
    angel: "#9fe3ff",
    rose: "#ffc2d1",
    cat: "#ffcdb2",
    matrix: "#7dffb8",
    fire: "#ffb86b",
    storm: "#c9a7ff",
    circuit: "#ffd166",
    neon: "#ff7ae6",
    ocean: "#7fdcff",
    galaxy: "#d0a8ff",
    aurora: "#7dffd0",
    ice: "#bdefff",
    radar: "#6effe1",
    glitch: "#ff6bd9",
    forest: "#c6f68d",
  };
  const themeFor = (e) => e.frame || THEMES[(Number(e.id) || 0) % THEMES.length];
  const rng = (seed) => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return () => ((h = (h * 1103515245 + 12345) >>> 0) % 10000) / 10000;
  };
  const emblem = () => svgEl(null, "svg", { viewBox: "-30 -30 60 60", class: "fx-emblem", "aria-hidden": "true" });
  const lane = (cls, left, dur, delay) => {
    const n = el("span", `fx-lane ${cls}`);
    n.style.left = `${left}%`;
    n.style.animationDuration = `${dur}s`;
    n.style.animationDelay = `-${delay}s`;
    return n;
  };
  const backdrop = () => {
    const bg = el("div", "fx-bg");
    bg.setAttribute("aria-hidden", "true");
    return bg;
  };

  const GLYPHS = "アイウエオカキクケコサシスセソタチツテト0123456789ABCDEF";
  function matrixDecor(r) {
    const bg = backdrop();
    for (let k = 0; k < 8; k++) {
      const l = lane("mx-lane", 3 + r() * 92, 4 + r() * 5, r() * 9);
      const col = el("span", "mx-col");
      col.textContent = Array.from(
        { length: 6 + Math.floor(r() * 4) },
        () => GLYPHS[Math.floor(r() * GLYPHS.length)]
      ).join("\n");
      l.append(col);
      bg.append(l);
    }
    const svg = emblem();
    svgEl(svg, "rect", { x: -22, y: -16, width: 44, height: 32, rx: 6, class: "mx-term" });
    svgEl(svg, "path", { d: "M-13 -6L-5 0L-13 6", class: "mx-prompt" });
    svgEl(svg, "rect", { x: -1, y: 4, width: 11, height: 3, class: "mx-cursor" });
    return [bg, svg];
  }

  const FLAME =
    "M0 26C-16 26 -22 12 -16 0C-12 -8 -6 -10 -8 -24C4 -16 12 -8 10 4C14 0 16 -4 15 -10C22 0 22 14 14 22C10 25 5 26 0 26Z";
  function fireDecor(r) {
    const bg = backdrop();
    bg.append(el("span", "fire-base"));
    for (let k = 0; k < 11; k++) {
      const l = lane("fire-lane", 3 + r() * 92, 3 + r() * 3.5, r() * 6);
      l.append(el("span", "fire-ember"));
      bg.append(l);
    }
    const svg = emblem();
    const g = svgEl(svg, "g", { class: "fire-flame" });
    svgEl(g, "path", { d: FLAME, class: "fire-outer" });
    svgEl(g, "path", { d: FLAME, class: "fire-inner", transform: "translate(0 8) scale(0.62)" });
    svgEl(g, "path", { d: FLAME, class: "fire-core", transform: "translate(0 15) scale(0.3)" });
    return [bg, svg];
  }

  const BOLT = "M6 -26L-12 4L0 4L-6 26L14 -6L2 -6Z";
  function stormDecor(r) {
    const bg = backdrop();
    bg.append(el("span", "storm-rain"));
    const flash = el("span", "storm-flash");
    const strike = svgEl(null, "svg", { viewBox: "-20 -30 40 60", class: "storm-strike" });
    svgEl(strike, "path", { d: "M4 -30L-10 -4L0 -4L-8 30L12 -10L2 -10Z" });
    strike.style.left = `${8 + r() * 70}%`;
    const dur = `${6 + r() * 5}s`;
    const delay = `-${r() * 6}s`;
    [flash, strike].forEach((n) => {
      n.style.animationDuration = dur;
      n.style.animationDelay = delay;
    });
    bg.append(flash, strike);
    const svg = emblem();
    svgEl(svg, "circle", { r: 17, class: "storm-ring" });
    svgEl(svg, "path", { d: BOLT, class: "storm-bolt" });
    return [bg, svg];
  }

  function circuitDecor(r) {
    const bg = backdrop();
    const svg = svgEl(bg, "svg", { viewBox: "0 0 100 40", preserveAspectRatio: "none", class: "cc-board" });
    for (let k = 0; k < 6; k++) {
      const y1 = 4 + r() * 32;
      const y2 = Math.max(3, Math.min(37, y1 + (r() < 0.5 ? -1 : 1) * (4 + r() * 8)));
      const fromLeft = r() < 0.5;
      const x1 = fromLeft ? 0 : 100;
      const xa = fromLeft ? 8 + r() * 30 : 92 - r() * 30;
      const xb = fromLeft ? xa + 6 : xa - 6;
      const x2 = fromLeft ? Math.min(100, xb + 20 + r() * 40) : Math.max(0, xb - 20 - r() * 40);
      const d = `M${x1} ${y1.toFixed(1)}L${xa.toFixed(1)} ${y1.toFixed(1)}L${xb.toFixed(1)} ${y2.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      svgEl(svg, "path", { d, class: "cc-trace", "vector-effect": "non-scaling-stroke" });
      const pulse = svgEl(svg, "path", {
        d,
        class: "cc-pulse",
        pathLength: 100,
        "vector-effect": "non-scaling-stroke",
      });
      pulse.style.animationDuration = `${2.5 + r() * 3}s`;
      pulse.style.animationDelay = `-${r() * 4}s`;
    }
    const chip = emblem();
    svgEl(chip, "rect", { x: -14, y: -14, width: 28, height: 28, rx: 3, class: "cc-chip" });
    for (let k = -1; k <= 1; k++) {
      const o = k * 8;
      [
        [o, -14, o, -21],
        [o, 14, o, 21],
        [-14, o, -21, o],
        [14, o, 21, o],
      ].forEach(([x1, y1, x2, y2]) => svgEl(chip, "line", { x1, y1, x2, y2, class: "cc-pin" }));
    }
    svgEl(chip, "rect", { x: -6, y: -6, width: 12, height: 12, rx: 1.5, class: "cc-core" });
    return [bg, chip];
  }

  // a dot placed at a random spot of the card that runs one looping animation (stars, blips, fireflies)
  const spot = (bg, cls, r, dur) => {
    const n = el("span", cls);
    n.style.left = `${3 + r() * 94}%`;
    n.style.top = `${6 + r() * 86}%`;
    n.style.animationDuration = `${dur * (0.7 + r() * 0.6)}s`;
    n.style.animationDelay = `-${r() * dur}s`;
    bg.append(n);
    return n;
  };

  // neon: a striped synthwave sun over a grid that rolls towards you
  function neonDecor() {
    const bg = backdrop();
    const grid = el("span", "neon-grid");
    grid.append(el("span", "neon-lines"));
    bg.append(el("span", "neon-sun"), grid);
    const svg = emblem();
    const g = svgEl(svg, "g", { class: "neon-pulse" });
    svgEl(g, "path", { d: "M0 -22L20 13L-20 13Z", class: "neon-tri" });
    svgEl(g, "path", { d: "M0 -11L11 8L-11 8Z", class: "neon-tri2" });
    return [bg, svg];
  }

  // ocean: two rolling waves, bubbles rising, a swaying anchor
  const WAVE = "M0 10Q12.5 3 25 10T50 10T75 10T100 10T125 10T150 10T175 10T200 10V20H0Z";
  function oceanDecor(r) {
    const bg = backdrop();
    for (let k = 0; k < 9; k++) {
      const l = lane("fire-lane", 3 + r() * 92, 4 + r() * 4, r() * 8);
      l.append(el("span", "oc-bubble"));
      bg.append(l);
    }
    ["oc-wave", "oc-wave is-back"].forEach((cls) => {
      const w = svgEl(bg, "svg", { viewBox: "0 0 200 20", preserveAspectRatio: "none", class: cls });
      svgEl(w, "path", { d: WAVE });
    });
    const svg = emblem();
    const g = svgEl(svg, "g", { class: "oc-sway" });
    svgEl(g, "circle", { cx: 0, cy: -18, r: 4.5, class: "oc-anchor" });
    svgEl(g, "path", {
      d: "M0 -13.5V20M-9 -6H9M-17 6C-15 17 -7 21 0 21C7 21 15 17 17 6M-17 6L-20.5 10M-17 6L-13 8.5M17 6L20.5 10M17 6L13 8.5",
      class: "oc-anchor",
    });
    return [bg, svg];
  }

  // galaxy: a slowly turning nebula, twinkling stars, a shooting star and a ringed planet
  function galaxyDecor(r) {
    const bg = backdrop();
    bg.append(el("span", "gx-nebula"));
    for (let k = 0; k < 16; k++) spot(bg, "gx-star", r, 3);
    const shoot = el("span", "gx-shoot");
    shoot.style.top = `${10 + r() * 40}%`;
    shoot.style.animationDelay = `-${r() * 7}s`;
    bg.append(shoot);
    const svg = emblem();
    const g = svgEl(svg, "g", { class: "gx-wobble" });
    svgEl(g, "ellipse", { rx: 27, ry: 7, transform: "rotate(-16)", class: "gx-ring" });
    svgEl(g, "circle", { r: 14, class: "gx-planet" });
    svgEl(g, "path", { d: "M-14 -2C-8 -6 6 -7 14 -4", class: "gx-band" });
    svgEl(g, "path", { d: "M-25.95 7.44A27 7 -16 0 0 25.95 -7.44", class: "gx-ring" });
    return [bg, svg];
  }

  // aurora: soft glowing ribbons drifting over the night, mountains under a moon
  function auroraDecor(r) {
    const bg = backdrop();
    for (let k = 0; k < 8; k++) spot(bg, "gx-star", r, 4);
    ["au-band is-a", "au-band is-b", "au-band is-c"].forEach((cls) => bg.append(el("span", cls)));
    const svg = emblem();
    svgEl(svg, "circle", { cx: 11, cy: -13, r: 6, class: "au-moon" });
    svgEl(svg, "path", { d: "M-25 16L-11 -4L-4 5L5 -10L25 16Z", class: "au-peak" });
    svgEl(svg, "path", { d: "M5 -10L1 -3L5 -5L8 -2Z M-11 -4L-14 1L-11 0L-9 2Z", class: "au-snow" });
    return [bg, svg];
  }

  // ice: falling snow, frost in the corners and a turning snowflake
  function iceDecor(r) {
    const bg = backdrop();
    bg.append(el("span", "ice-frost"));
    for (let k = 0; k < 14; k++) {
      const l = lane("mx-lane", 2 + r() * 95, 5 + r() * 6, r() * 11);
      const flake = el("span", "ice-flake");
      const size = 2 + r() * 3.5;
      flake.style.width = flake.style.height = `${size.toFixed(1)}px`;
      flake.style.animationDuration = `${1.6 + r() * 2}s`;
      l.append(flake);
      bg.append(l);
    }
    const svg = emblem();
    const g = svgEl(svg, "g", { class: "ice-spin" });
    for (let k = 0; k < 6; k++) {
      svgEl(g, "path", {
        d: "M0 0V-21M0 -13L-5 -18M0 -13L5 -18M0 -7L-3.5 -10.5M0 -7L3.5 -10.5",
        transform: `rotate(${k * 60})`,
        class: "ice-arm",
      });
    }
    svgEl(g, "circle", { r: 3, class: "ice-core" });
    return [bg, svg];
  }

  // radar: a sweeping beam over range rings, contacts lighting up, a scope with a turning arm
  function radarDecor(r) {
    const bg = backdrop();
    const scope = el("span", "rd-scope");
    scope.append(el("span", "rd-sweep"));
    bg.append(el("span", "rd-cross"), scope);
    for (let k = 0; k < 6; k++) spot(bg, "rd-blip", r, 4);
    const svg = emblem();
    svgEl(svg, "circle", { r: 19, class: "rd-ring" });
    svgEl(svg, "circle", { r: 11, class: "rd-ring is-inner" });
    const arm = svgEl(svg, "g", { class: "rd-arm" });
    svgEl(arm, "path", { d: "M0 0L0 -19A19 19 0 0 1 13.4 -13.4Z", class: "rd-wedge" });
    svgEl(arm, "path", { d: "M0 0V-19", class: "rd-line" });
    svgEl(svg, "circle", { r: 2.4, class: "rd-dot" });
    return [bg, svg];
  }

  // glitch: scanlines, torn colour bars and </> with a split red/blue shadow
  const CODE = "M-7 -10L-17 0L-7 10M4 -14L-4 14M7 -10L17 0L7 10";
  function glitchDecor(r) {
    const bg = backdrop();
    bg.append(el("span", "gl-scan"));
    for (let k = 0; k < 5; k++) {
      const bar = el("span", `gl-bar${k % 2 ? " is-cyan" : ""}`);
      bar.style.top = `${5 + r() * 85}%`;
      bar.style.height = `${2 + Math.round(r() * 6)}px`;
      bar.style.animationDuration = `${2.5 + r() * 3}s`;
      bar.style.animationDelay = `-${r() * 5}s`;
      bg.append(bar);
    }
    const svg = emblem();
    svgEl(svg, "path", { d: CODE, class: "gl-code is-m" });
    svgEl(svg, "path", { d: CODE, class: "gl-code is-c" });
    svgEl(svg, "path", { d: CODE, class: "gl-code" });
    return [bg, svg];
  }

  // forest: fireflies drifting between pines, a pine on top with a firefly circling it
  const PINES = "M0 40L6 22L4 22L9 10L7 10L12 0L17 10L15 10L20 22L18 22L24 40Z";
  function forestDecor(r) {
    const bg = backdrop();
    const woods = svgEl(bg, "svg", { viewBox: "0 0 240 40", preserveAspectRatio: "none", class: "ff-woods" });
    for (let k = 0; k < 10; k++) {
      const h = 0.6 + r() * 0.4;
      svgEl(woods, "path", { d: PINES, transform: `translate(${k * 24 + r() * 6} ${40 * (1 - h)}) scale(1 ${h})` });
    }
    for (let k = 0; k < 10; k++) spot(bg, "ff-fly", r, 6);
    const svg = emblem();
    svgEl(svg, "path", { d: "M0 -22L9 -7H5L13 6H7L15 17H-15L-7 6H-13L-5 -7H-9Z", class: "ff-tree" });
    svgEl(svg, "path", { d: "M-2 17H2V23H-2Z", class: "ff-trunk" });
    const orbit = svgEl(svg, "g", { class: "ff-orbit" });
    svgEl(orbit, "circle", { cx: 21, cy: 0, r: 2.2, class: "ff-glow" });
    return [bg, svg];
  }

  // "cat" frame: cat ears on the card, an ASCII kitten running along the top edge, paw prints, a swishing tail
  function catEar(side) {
    const svg = svgEl(null, "svg", { viewBox: "0 0 40 30", class: `cat-ear is-${side}`, "aria-hidden": "true" });
    const g = svgEl(svg, "g", { class: "cat-ear-twitch" });
    svgEl(g, "path", { d: "M2 30L14 2L38 30Z", class: "cat-ear-out" });
    svgEl(g, "path", { d: "M10 28L16 12L28 28Z", class: "cat-ear-in" });
    return svg;
  }
  function catTail() {
    const svg = svgEl(null, "svg", { viewBox: "0 0 50 70", class: "cat-tail", "aria-hidden": "true" });
    const g = svgEl(svg, "g", { class: "cat-tail-swish" });
    const d = "M4 64C26 62 36 46 28 30C22 18 32 6 44 10";
    svgEl(g, "path", { d, class: "cat-tail-line" });
    svgEl(g, "path", { d, class: "cat-tail-fur" });
    return svg;
  }
  function catDecor() {
    const bg = backdrop();
    for (let k = 0; k < 8; k++) {
      const paw = svgEl(bg, "svg", { viewBox: "-11 -9 22 22", class: "cat-paw" });
      svgEl(paw, "ellipse", { cx: 0, cy: 6, rx: 6, ry: 5 });
      [
        [-7, -1],
        [-2.6, -5],
        [2.6, -5],
        [7, -1],
      ].forEach(([cx, cy]) => svgEl(paw, "ellipse", { cx, cy, rx: 2.4, ry: 3 }));
      paw.style.left = `${6 + k * 11.5}%`;
      paw.style.top = `${74 - k * 9 + (k % 2 ? -7 : 5)}%`;
      paw.style.animationDelay = `${k * 0.45}s`;
    }
    const run = el("div", "cat-run");
    run.setAttribute("aria-hidden", "true");
    run.append(el("span", "cat-meow", L(C("мяу", "miyov", "meow"))), el("pre", "cat-ascii", CAT_SIT));
    return [bg, catEar("left"), catEar("right"), catTail(), run];
  }

  // Frames are 15 columns wide and face right; running left is the same art mirrored with CSS
  const CAT_COLS = 15;
  const catArt = (rows) => rows.map((r) => r.padEnd(CAT_COLS)).join("\n");
  const CAT_BODY = ["(\\      /\\_/\\", " \\\\____/ o o \\", "  \\_ ___  =^=/"];
  const CAT_RUN = ["  //      \\\\", "   ||    ||", "    \\\\  //", "   ||    ||"].map((legs) =>
    catArt([...CAT_BODY, legs])
  );
  const CAT_SIT = catArt(["    /\\_/\\", "   ( o.o )", "    > ^ <", '   (")_(")~']);
  const blink = (art) => art.replace("o o", "- -").replace("o.o", "-.-");
  const cats = new Map();
  const catSeen =
    "IntersectionObserver" in window
      ? new IntersectionObserver((list) => list.forEach((en) => cats.get(en.target)?.show(en.isIntersecting)))
      : null;

  function stopCats() {
    cats.forEach((cat) => cat.stop());
    cats.clear();
  }

  // Cards off screen pause their animations (CSS .is-idle), so only the few comments in view cost anything
  const frameSeen =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (list) => list.forEach((en) => en.target.classList.toggle("is-idle", !en.isIntersecting)),
          {
            rootMargin: "120px 0px",
          }
        )
      : null;

  // Runs while the card is on screen: jumps over the ears, sits at the corners and turns, now and then sits for a "meow"
  function runCat(li) {
    const box = li.querySelector(".cat-run");
    const art = box.querySelector(".cat-ascii");
    const ears = [...li.querySelectorAll(".cat-ear")];
    const SPEED = 62;
    const HOP = 32;
    const STEP = 7;
    let W = 0;
    let rw = 0;
    let ew = 0;
    let zones = [];
    let x = -1;
    let dir = 1;
    let mode = "run";
    let until = 0;
    let nextSit = performance.now() + 4000 + Math.random() * 5000;
    let nextBlink = 0;
    let dist = 0;
    let last = 0;
    let raf = 0;
    let shown = "";
    const measure = () => {
      const r = li.getBoundingClientRect();
      W = li.clientWidth;
      rw = box.offsetWidth;
      zones = ears
        .map((e) => e.getBoundingClientRect())
        .filter((b) => b.width > 0)
        .map((b) => {
          ew = b.width;
          return b.left + b.width / 2 - r.left - li.clientLeft;
        });
    };
    const lo = () => 10;
    const hi = () => Math.max(lo(), W - rw - 10);
    const hop = (px) => {
      const c = px + rw / 2;
      let y = 0;
      for (const z of zones) {
        // paws and belly take the middle ~3/4 of the art: that part has to clear the ear
        const d = Math.abs(c - z) / (rw * 0.37 + ew / 2 + 8);
        if (d < 1) y = Math.max(y, HOP * (1 - d * d));
      }
      return y;
    };
    const draw = (frame, y, t) => {
      if (t > nextBlink + 150) nextBlink = t + 2500 + Math.random() * 3000;
      const txt = t > nextBlink ? blink(frame) : frame;
      if (txt !== shown) art.textContent = shown = txt;
      box.style.transform = `translate3d(${x.toFixed(1)}px, ${(-y).toFixed(1)}px, 0)`;
      box.classList.toggle("is-left", dir < 0 && mode === "run");
    };
    const sit = (t, ms, meow) => {
      mode = "sit";
      until = t + ms;
      box.classList.toggle("is-meow", meow);
      if (meow) nextSit = until + 7000 + Math.random() * 9000;
    };
    const tick = (t) => {
      raf = 0;
      if (!li.isConnected) return cat.stop();
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (mode === "sit") {
        if (t >= until) {
          mode = "run";
          box.classList.remove("is-meow");
          if (x <= lo()) dir = 1;
          else if (x >= hi()) dir = -1;
          else if (Math.random() < 0.4) dir = -dir;
        }
        draw(CAT_SIT, 0, t);
      } else {
        x += dir * SPEED * dt;
        dist += SPEED * dt;
        if (x <= lo() || x >= hi()) {
          x = Math.min(hi(), Math.max(lo(), x));
          if (hop(x)) dir = x <= lo() ? 1 : -1;
          else if (t > nextSit) sit(t, 2600, true);
          else sit(t, 700, false);
        }
        const y = hop(x);
        if (!y && t > nextSit && hop(x + dir * 40) === 0) sit(t, 2600, true);
        draw(mode === "sit" ? CAT_SIT : y ? CAT_RUN[0] : CAT_RUN[Math.floor(dist / STEP) % 4], y, t);
      }
      raf = requestAnimationFrame(tick);
    };
    const cat = {
      show(on) {
        if (on && !raf) {
          measure();
          if (x < 0) x = lo() + Math.random() * (hi() - lo());
          x = Math.min(hi(), Math.max(lo(), x));
          last = 0;
          raf = requestAnimationFrame(tick);
        } else if (!on && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      stop() {
        cat.show(false);
        if (catSeen) catSeen.unobserve(li);
        window.removeEventListener("resize", measure);
        cats.delete(li);
      },
    };
    if (reduceMotion) {
      box.classList.add("is-still");
      return;
    }
    cats.set(li, cat);
    window.addEventListener("resize", measure, { passive: true });
    if (catSeen) catSeen.observe(li);
    else cat.show(true);
  }

  const DECOR = {
    matrix: matrixDecor,
    fire: fireDecor,
    storm: stormDecor,
    circuit: circuitDecor,
    neon: neonDecor,
    ocean: oceanDecor,
    galaxy: galaxyDecor,
    aurora: auroraDecor,
    ice: iceDecor,
    radar: radarDecor,
    glitch: glitchDecor,
    forest: forestDecor,
    cat: catDecor,
  };

  const nickColor = (nick) => {
    const palette = ["#f2334a", "#ff8c9a", "#ffd23f", "#45d483", "#6ed2ff", "#cfd1d7"];
    let h = 0;
    for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
  };

  const LOCALES = { ru: "ru-RU", uz: "uz-UZ", en: "en-GB" };
  function stamp(time) {
    const date = new Date(time * 1000);
    const opts = { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" };
    try {
      return date.toLocaleString(LOCALES[I18N.lang] || "ru-RU", opts);
    } catch (e) {
      return date.toLocaleString("ru-RU", opts);
    }
  }

  function buildBook() {
    if (!bookBox) return;
    const form = el("form", "guest-form");
    const nick = el("input", "sec-input guest-nick");
    nick.maxLength = 32;
    nick.autocomplete = "nickname";
    nick.spellcheck = false;
    const text = el("textarea", "sec-input sec-area guest-text");
    text.maxLength = 500;
    const trap = el("input", "guest-trap");
    trap.tabIndex = -1;
    trap.autocomplete = "off";
    trap.setAttribute("aria-hidden", "true");
    const counter = el("span", "guest-counter", "0/500");
    const send = el("button", "cta-btn is-primary");
    send.type = "submit";
    const opened = () => (book.opened = book.opened || Date.now());
    const emojiBtn = button("guest-emoji-btn", "😊");
    emojiBtn.setAttribute("aria-expanded", "false");
    emojiBtn.setAttribute("aria-controls", "guest-emoji-panel");
    const emojiPanel = el("div", "guest-emoji-panel");
    emojiPanel.id = "guest-emoji-panel";
    emojiPanel.setAttribute("role", "group");
    emojiPanel.hidden = true;
    EMOJI.forEach((ch) => {
      const b = button("guest-emoji", ch);
      b.addEventListener("click", () => {
        const start = text.selectionStart ?? text.value.length;
        const end = text.selectionEnd ?? start;
        if (text.value.length - (end - start) + ch.length > text.maxLength) return;
        text.setRangeText(ch, start, end, "end");
        text.dispatchEvent(new Event("input"));
        opened();
      });
      emojiPanel.append(b);
    });
    const togglePanel = (open) => {
      emojiPanel.hidden = !open;
      emojiBtn.setAttribute("aria-expanded", String(open));
    };
    emojiBtn.addEventListener("click", () => {
      opened();
      togglePanel(emojiPanel.hidden);
    });
    form.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !emojiPanel.hidden) {
        togglePanel(false);
        emojiBtn.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!emojiPanel.hidden && !emojiPanel.contains(event.target) && event.target !== emojiBtn) togglePanel(false);
    });
    const tools = el("div", "guest-form-tools");
    tools.append(emojiBtn, counter);
    const row = el("div", "guest-form-row");
    row.append(tools, send);
    const rules = el("p", "net-note guest-rules");
    form.append(nick, text, emojiPanel, trap, row, rules);
    const status = el("p", "net-note guest-status");
    status.setAttribute("role", "status");
    const list = el("ol", "guest-list");
    const more = button("anim-toggle guest-more", "");
    more.addEventListener("click", () => {
      book.shown += 20;
      renderBook();
    });
    const countEl = el("span", "guest-count");
    const aurora = el("div", "guest-aurora");
    aurora.setAttribute("aria-hidden", "true");
    bookBox.replaceChildren(aurora, bar("~/guests/guestbook.log", countEl), form, status, list, more);
    bookUI = { form, nick, text, trap, counter, send, rules, status, list, more, countEl, emojiBtn, emojiPanel };
    text.addEventListener("input", () => {
      counter.textContent = `${text.value.length}/500`;
      counter.classList.toggle("is-legend", text.value.trim().length >= LEGEND);
    });
    nick.addEventListener("focus", opened);
    text.addEventListener("focus", opened);
    form.addEventListener("submit", submit);
    labelBook();
    if (!ready) [nick, text, send, emojiBtn].forEach((n) => (n.disabled = true));
    renderBook();
  }

  function labelBook() {
    if (!bookUI) return;
    bookUI.nick.placeholder = T("nick");
    bookUI.text.placeholder = T("text");
    bookUI.send.textContent = T("send");
    bookUI.emojiBtn.setAttribute("aria-label", T("emoji"));
    bookUI.emojiBtn.title = T("emoji");
    bookUI.emojiPanel.setAttribute("aria-label", T("emoji"));
    bookUI.more.textContent = T("more");
    bookUI.rules.textContent = T(ready ? "rules" : "soon");
    bookUI.status.textContent = "";
  }

  function entries() {
    const byId = new Map();
    [...(book.stored || []), ...book.mine].forEach((c) => byId.set(c.id, c));
    return [...byId.values()].sort((a, b) => b.time - a.time || (a.id < b.id ? 1 : -1));
  }

  function countLabel(n, key = "count") {
    const forms = L(TX[key]);
    let i = forms.length - 1;
    if (forms.length === 3) {
      const d = n % 10;
      const h = n % 100;
      i = d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
    } else if (forms.length === 2) i = n === 1 ? 0 : 1;
    return forms[i].replace("{n}", n);
  }

  function renderBook() {
    if (!bookUI) return;
    const all = entries();
    stopCats();
    if (frameSeen) frameSeen.disconnect();
    bookUI.list.textContent = "";
    bookUI.countEl.textContent = all.length ? countLabel(all.length) : "";
    // the stats dashboard above the book (guest-stats.js) draws from the same entries
    if (book.stored) document.dispatchEvent(new CustomEvent("guestbook:data", { detail: { entries: all } }));
    if (!all.length) {
      if (ready) {
        bookUI.list.append(el("li", "guest-empty", book.stored ? T("empty") : book.failed ? T("error") : T("loading")));
      }
      bookUI.more.hidden = true;
      return;
    }
    all.slice(0, book.shown).forEach((e, i) => {
      const theme = themeFor(e);
      const legend = e.text.length >= LEGEND;
      const li = el("li", `guest-entry is-framed is-${theme}${e.frame ? "" : " is-themed"}`);
      li.style.setProperty("--i", Math.min(i, 12));
      if (theme === "angel") li.append(...angelDecor(e.id));
      else if (theme === "rose") li.append(...roseDecor(e.id));
      else if (theme === "cat") li.append(...catDecor());
      else li.append(...DECOR[theme](rng(e.id)));
      const meta = el("div", "guest-meta");
      const who = el("span", "guest-who", e.nick);
      who.style.color = NICK[theme] || nickColor(e.nick);
      meta.append(el("span", "guest-time", `[${stamp(e.time)}]`), who);
      if (legend) meta.append(el("span", "guest-badge", T("legend")));
      li.append(meta, el("p", "guest-msg", e.text));
      bookUI.list.append(li);
      if (frameSeen) frameSeen.observe(li);
      if (theme === "cat") runCat(li);
    });
    bookUI.more.hidden = all.length <= book.shown;
  }

  async function loadBook() {
    if (!ready) return;
    try {
      const res = await rpc("list_comments", { p_limit: 300 });
      if (!res.ok) throw new Error(res.status);
      const rows = await res.json();
      book.stored = (Array.isArray(rows) ? rows : []).map(fromRow).filter((c) => c.nick && c.text);
      book.failed = false;
    } catch (e) {
      book.failed = !book.stored;
    }
    renderBook();
  }

  async function submit(event) {
    event.preventDefault();
    if (!ready || !bookUI || bookUI.send.disabled) return;
    const nick = upTo(cleanNick(bookUI.nick.value), 32);
    const text = upTo(cleanText(bookUI.text.value), 500);
    if (bookUI.trap.value) return;
    if (!nick || !text) {
      bookUI.status.textContent = T("tooShort");
      return;
    }
    if (hasLink(nick) || hasLink(text)) {
      bookUI.status.textContent = T("noLinks");
      return;
    }
    const left = COOLDOWN - (Date.now() - Number(store.get("gbLast") || 0));
    if (left > 0 || !book.opened || Date.now() - book.opened < 2500) {
      bookUI.status.textContent = T("wait", { s: Math.max(1, Math.ceil(left / 1000)) });
      return;
    }
    bookUI.send.disabled = true;
    try {
      const res = await rpc("add_comment", { p_nick: nick, p_text: text });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const code = data && data.message;
        const key =
          code === "links"
            ? "noLinks"
            : code === "slow_down"
              ? "wait"
              : code === "day_limit"
                ? "dayLimit"
                : code === "bad_length"
                  ? "tooShort"
                  : "fail";
        bookUI.status.textContent = T(key, { s: COOLDOWN / 1000 });
        bookUI.send.disabled = false;
        return;
      }
      book.mine.push(fromRow({ id: data.id, created_at: data.created_at, nick, body: text }));
      store.set("gbLast", String(Date.now()));
      bookUI.text.value = "";
      bookUI.counter.textContent = "0/500";
      bookUI.status.textContent = T("sent");
      renderBook();
    } catch (e) {
      bookUI.status.textContent = T("fail");
    }
    bookUI.send.disabled = false;
  }

  let started = false;
  function start() {
    if (!started) {
      started = true;
      renderTest();
      renderStatus(true);
      buildBook();
      locate().then(() => renderGreeting(false));
    }
    if (!greeted) {
      greeted = true;
      renderGreeting(true);
    }
    loadBook();
    clearInterval(book.timer);
    book.timer = setInterval(() => root.dataset.view === "guests" && !document.hidden && loadBook(), 90000);
  }

  document.addEventListener("pagechange", (event) => {
    if (event.detail === "guests") start();
    else clearInterval(book.timer);
  });
  document.addEventListener("langchange", () => {
    if (!started) return;
    renderStatus(false);
    renderGreeting(false);
    renderTest();
    labelBook();
    renderBook();
  });
  if (root.dataset.view === "guests") start();
})();
