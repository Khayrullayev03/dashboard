(function () {
  "use strict";

  // Checklist page: an IRC-style chat. Every company is a fictional sample name used in IT training
  // material (Contoso, Fabrikam, Northwind…), there is no leaked data and no how-to: lines only name
  // the classic mistakes from the checklist (no MFA, open RDP, backups on the domain…).
  // Lines are assembled from parts, so the space is large enough for 18+ hours without a repeat, and
  // hashes of lines already shown are kept in this browser, so a reload never shows them again.
  const root = document.querySelector("[data-hackchat]");
  if (!root) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (list) => list[rnd(list.length)];
  const chance = (p) => Math.random() < p;

  // ---------- people: ~300 in the channel, a few dozen of them talk ----------
  const STEMS = [
    "kr4ken",
    "n0va",
    "gh0st",
    "vex",
    "nullptr",
    "r00t",
    "sh4dow",
    "p1xel",
    "m0th",
    "d3vnull",
    "hex",
    "tr1x",
    "synack",
    "static",
    "warden",
    "zer0",
    "byte",
    "cr0w",
    "v0id",
    "neon",
    "fr0st",
    "r4ven",
    "ech0",
    "sp1ke",
    "lynx",
    "c0de",
    "blade",
    "glitch",
    "phant0m",
    "drift",
    "rogue",
    "cipher",
    "shard",
    "nyx",
    "kyro",
    "vort3x",
    "h4wk",
    "ion",
    "jinx",
    "korr",
    "lumen",
    "mute",
    "onyx",
    "pulse",
    "quill",
    "rift",
    "sable",
    "t0x",
    "umbra",
    "vapor",
    "wraith",
    "xeno",
    "yuki",
    "zephyr",
    "ash",
    "bit",
    "dusk",
    "flux",
    "grim",
    "haze",
    "ink",
    "kilo",
    "lux",
    "mako",
    "nomad",
    "orbit",
    "pyre",
    "qubit",
    "rook",
    "silk",
    "tango",
    "unit",
    "volt",
    "wisp",
    "zinc",
  ];
  const TAILS = [
    "",
    "_",
    "__",
    "x",
    "0",
    "1",
    "7",
    "13",
    "42",
    "77",
    "99",
    "_sec",
    "_ops",
    "_dev",
    "_404",
    "x86",
    "_rx",
    "_tm",
    "_lab",
    "_net",
  ];
  const ALL = [];
  const seenNick = new Set();
  while (ALL.length < 340) {
    const n = pick(STEMS) + pick(TAILS);
    if (seenNick.has(n) || n.length > 14) continue;
    seenNick.add(n);
    ALL.push(n);
  }
  let online = ALL.slice(0, 300);
  const away = ALL.slice(300);
  const OPS = new Set(online.slice(0, 3));
  let talkers = online.slice(0, 40);
  const COLORS = ["#f2334a", "#e8e8ea", "#9aa0a8", "#ff7d8c", "#c9a7ff", "#7fd1ff", "#ffb36b", "#8fe3b0"];
  const nickColor = (nick) => COLORS[[...nick].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const cloak = () => `${rnd(65536).toString(16).padStart(4, "0")}.${rnd(65536).toString(16).padStart(4, "0")}.cloak`;

  // ---------- vocabulary ----------
  const ORGS = [
    "contoso",
    "fabrikam",
    "northwind",
    "woodgrove bank",
    "tailspin toys",
    "litware",
    "proseware",
    "wingtip toys",
    "adventure works",
    "fourth coffee",
    "coho winery",
    "coho vineyard",
    "wide world importers",
    "trey research",
    "lucerne publishing",
    "humongous insurance",
    "blue yonder airlines",
    "alpine ski house",
    "relecloud",
    "vanarsdel",
    "a. datum",
    "margie's travel",
    "southridge video",
    "nod publishers",
    "lamna healthcare",
    "bellows college",
    "fabrikam fiber",
    "contoso bank",
    "contoso hotels",
    "city power & light",
    "consolidated messenger",
    "best for you organics",
    "munson's pickles",
    "the phone company",
    "graphic design institute",
    "school of fine art",
    "northwind traders",
    "contoso pharma",
    "adatum labs",
    "wingtip hotels",
  ];
  const ASSETS = [
    "vpn",
    "mail server",
    "wifi",
    "crm",
    "website",
    "cctv",
    "pbx",
    "backups",
    "printers",
    "helpdesk",
    "file share",
    "erp",
    "domain controller",
    "firewall",
    "nas",
    "hr portal",
    "payroll system",
    "rd gateway",
    "guest wifi",
    "old intranet",
  ];
  const WEAK = [
    "helpdesk reset a password over the phone, zero questions",
    "rdp open to the whole internet. in 2026",
    "admin/admin on the printer. the PRINTER",
    "backups on the same domain. all of them",
    "flat network, the cashier pc can see the dc",
    "no mfa on the vpn",
    "vpn box not patched since 2022",
    "service account in domain admins, password in a txt on the share",
    "wifi password is the company name + 2024",
    "same local admin password on every workstation",
    "someone opened invoice.pdf.exe in 6 minutes",
    "an old jenkins nobody remembered existed",
    "test server with prod data, facing the internet",
    "cctv recorder still on factory creds",
    "ip phones on the default admin password",
    "40 people in domain admins",
    "no logs anywhere. nobody would ever know",
    "firewall rule is literally any any allow",
    "former employee's account still active",
    "the nas admin page was public",
    "passwords in an excel file called passwords.xlsx",
    "windows 7 box running the whole warehouse",
    "guest wifi on the same vlan as accounting",
    "the router admin page open to the internet",
    "shared mailbox password written on a sticky note",
    "no updates since the last it guy left",
    "every user is local admin",
    "backup job failing silently for 8 months",
    "default creds on the ups management card",
    "the dvr web page was on port 80, public",
    "sql server with sa and an empty password",
    "smb shares readable by everyone",
    "the website cms not updated in 3 years",
    "mfa only for the ceo",
    "remote access tool installed by a vendor in 2019 and forgotten",
  ];
  const SHORT = [
    "no mfa",
    "default creds",
    "open rdp",
    "flat network",
    "passwords.xlsx",
    "the printer",
    "backups on the domain",
    "helpdesk",
    "sticky notes",
    "the old jenkins",
    "guest wifi",
    "the dvr",
    "windows 7",
    "sa with no password",
  ];
  const ACCESS = [
    "domain admin",
    "full DA",
    "the whole AD",
    "every mailbox",
    "the erp db",
    "the payroll share",
    "vcenter",
    "the backup server",
    "the cctv system",
    "the pbx",
    "the file server",
    "the crm",
    "the hr portal",
    "the accounting share",
    "the whole wifi",
    "the website admin",
    "every printer lol",
    "the nas",
  ];
  const WHEN = [
    "in 40 min",
    "in 3h",
    "before lunch",
    "over the weekend",
    "in one evening",
    "before their coffee",
    "in like 20 min",
    "by midnight",
    "in 2 days",
    "on a tuesday afternoon",
    "during their all-hands",
    "before the standup",
    "in under an hour",
    "on a friday night",
    "while their it guy was on vacation",
    "between two coffees",
  ];
  const FAIL_ACT = [
    "has mfa on everything now",
    "has a soc that actually wakes up",
    "rotated every password overnight",
    "has edr that killed my session twice",
    "hired someone competent",
    "segmented the whole network",
    "patched the vpn an hour after i looked",
    "restored from offline backups in a day",
    "has a real blue team now",
    "locks accounts after 5 tries",
    "moved everything behind a proper vpn",
    "turned off rdp everywhere",
    "changed every default password",
    "put the cctv on its own vlan",
    "started reading their logs",
  ];
  const FAIL_TAIL = [
    "skipping",
    "burned",
    "respect honestly",
    "moving on",
    "not worth it",
    "waste of a week",
    "gg to their blue team",
    "rip",
    "next",
    "lesson learned",
    "fair play",
    "annoying but fair",
    "back to the list",
  ];
  const COUNT = [
    "pulled {n}k rows from {org}",
    "{org}: {n} GB off the file share",
    "{org} has {n} mailboxes and not one has mfa",
    "{n} vms in {org}'s vcenter, all reachable",
    "{org}'s backup server had {n} TB and zero passwords",
    "{org} has {n} cameras on default creds",
    "{n} workstations at {org} with the same admin password",
  ];
  const ASK = [
    "who has eyes on {org}'s {asset}?",
    "{org}'s {asset}, anyone?",
    "anyone poked {org}'s {asset} lately?",
    "is {org}'s {asset} still open?",
    "what's {org} running for {asset}?",
    "{org} anyone? asking for a friend",
    "has anyone looked at {org} since the merger?",
    "{org}, worth it or nah?",
    "anyone know who does it at {org}?",
  ];
  const ANSWER = [
    "{org}'s {asset}? {weak}",
    "tried {org} last month. they {fail}",
    "{asset} at {org} is a joke. {weak}",
    "dont bother. {org} {fail}",
    "yes. {weak}. go",
    "last i checked {org}: {weak}",
    "{interj}, {org} is soft. {weak}",
    "{org}? forget it, they {fail}",
  ];
  const BRAG = [
    "{org} done. {access} {when}. {weak}",
    "got {access} at {org} {when} {interj}",
    "{org}: {weak}. {access} {when}",
    "{org} again. {weak}. some people never learn",
    "{org} fell {when}. {weak}",
    "ok {org} was too easy. {weak}",
  ];
  const INTERJ = [
    "lol",
    "lmao",
    "bro",
    "damn",
    "ok",
    "wow",
    "nah",
    "yeah",
    "ngl",
    "fr",
    "honestly",
    "man",
    "dude",
    "haha",
    "oof",
    "bruh",
    "wait",
    "yo",
    "welp",
    "kek",
  ];
  const COMMENT = [
    "that's wild",
    "classic",
    "every single time",
    "unreal",
    "they never learn",
    "pain",
    "respect",
    "of course",
    "textbook",
    "too easy",
    "sad honestly",
    "saw that coming",
    "it's always the basics",
    "same story everywhere",
    "can't make this up",
    "someone's getting fired",
    "audit season is gonna be fun",
    "and they have a security policy pdf",
    "nobody reads the checklist",
    "how is that still a thing",
    "that's criminal (the config i mean)",
    "their it guy needs a hug",
    "imagine paying for a firewall and doing that",
    "this is why i drink coffee",
    "absolute cinema",
    "the basics, again",
    "i've seen this movie before",
    "no notes",
    "beautiful",
    "that's a whole lecture",
    "chef's kiss",
    "zero surprise",
  ];
  const TAIL = ["", "", "", "", " :)", " xd", " ._.", " :D", " ^^", " lol", " smh"];
  const REACT_T = [
    "how long?",
    "{access}? damn",
    "screenshot or it didn't happen",
    "rip {org}",
    "{short} again?",
    "and they pay for an audit lmao",
    "source?",
    "{org} lmao",
    "{short}, of course",
  ];
  const FOLLOW = [
    "{h}h total",
    "like {m} min tbh",
    "writing it up",
    "it's always the basics",
    "they'll patch it next year",
    "told you",
    "report goes out {day}",
    "{m} min, most of it was waiting",
    "they had {short}, what did you expect",
    "honestly the {short} was the funny part",
  ];
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "tomorrow", "next week"];
  const CORE = [
    "need sleep",
    "quiet tonight",
    "lag is insane",
    "my vpn dropped again",
    "monday again",
    "who's still on?",
    "back",
    "brb food",
    "isp dying rn",
    "keyboard died",
    "power went out for a sec",
    "neighbors drilling at this hour",
    "tea > coffee",
    "rain here",
    "someone kick the bot",
    "ok who broke the bot",
    "patch tuesday soon",
    "missed anything?",
    "reading logs",
    "lunch",
    "weekend finally",
    "can't focus",
    "music recs?",
    "cat on the keyboard",
    "ok that's enough screen for today",
    "gm",
    "gn",
    "coffee machine broke",
    "fan noise unreal",
    "battery 3%",
  ];

  const orgs = (o) => (o.endsWith("s") ? `${o}'` : `${o}'s`);
  const recent = { org: [], weak: [] };
  function fresh(kind, list, keep) {
    let v;
    do v = pick(list);
    while (recent[kind].includes(v));
    recent[kind].push(v);
    if (recent[kind].length > keep) recent[kind].shift();
    return v;
  }
  const clock = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  function fill(tpl, ctx) {
    return tpl.replace(/\{org\}'s/g, "{orgs}").replace(/\{(\w+)\}/g, (_, k) => {
      switch (k) {
        case "org":
          return ctx.org;
        case "orgs":
          return orgs(ctx.org);
        case "asset":
          return ctx.asset || (ctx.asset = pick(ASSETS));
        case "weak":
          return fresh("weak", WEAK, 10);
        case "short":
          return pick(SHORT);
        case "access":
          return pick(ACCESS);
        case "when":
          return pick(WHEN);
        case "fail":
          return pick(FAIL_ACT);
        case "interj":
          return pick(INTERJ);
        case "n":
          return String(2 + rnd(98));
        case "h":
          return String(1 + rnd(9));
        case "m":
          return String(3 + rnd(55));
        case "day":
          return pick(DAYS);
        default:
          return "";
      }
    });
  }
  const react = (org) => (chance(0.3) ? fill(pick(REACT_T), { org }) : `${pick(INTERJ)} ${pick(COMMENT)}${pick(TAIL)}`);
  const banter = () => {
    const r = Math.random();
    if (r < 0.12) return `coffee #${2 + rnd(40)}${pick(TAIL)}`;
    if (r < 0.22) return `it's ${clock(new Date())} and i'm still here`;
    return `${chance(0.5) ? pick(INTERJ) + " " : ""}${pick(CORE)}${pick(TAIL)}`;
  };

  // ---------- memory: what this browser has already been shown ----------
  const KEY = "hcSeen";
  const hash = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36);
  };
  let stored = [];
  try {
    stored = (localStorage.getItem(KEY) || "").split(",").filter(Boolean);
  } catch (e) {}
  const seen = new Set(stored);
  let unsaved = 0;
  function save() {
    unsaved = 0;
    if (stored.length > 40000) stored = stored.slice(-40000);
    try {
      localStorage.setItem(KEY, stored.join(","));
    } catch (e) {}
  }
  function remember(text) {
    const h = hash(text);
    seen.add(h);
    stored.push(h);
    if (++unsaved >= 20) save();
  }

  // ---------- conversation ----------
  let last = { nick: "", org: "", kind: "", prev: "" };
  function speaker() {
    const pool = chance(0.9) && talkers.length > 3 ? talkers : online;
    let n;
    do n = pick(pool);
    while (n === last.nick);
    return n;
  }
  const mask = (n) => `~${n.replace(/_+$/, "")}@${cloak()}`;
  function compose() {
    if (chance(0.07)) {
      const joining = away.length && online.length < 306 && (online.length < 300 || chance(0.5));
      if (joining) {
        const n = away.splice(rnd(away.length), 1)[0];
        online.push(n);
        if (chance(0.3) && talkers.length < 48) talkers.push(n);
        return { system: `${n} (${mask(n)}) has joined #lobby`, users: true };
      }
      const n = pick(online.filter((x) => x !== last.nick && !OPS.has(x)));
      online = online.filter((x) => x !== n);
      talkers = talkers.filter((x) => x !== n);
      away.push(n);
      const why = pick([
        `Ping timeout: ${120 + rnd(200)} seconds`,
        "Quit: Leaving",
        "Quit: bye",
        "Connection reset by peer",
        "Quit: brb",
        "Read error: Connection timed out",
        "Read error: Broken pipe",
      ]);
      return { system: `${n} (${mask(n)}) has quit (${why})`, users: true };
    }
    const nick = speaker();
    if (last.kind === "ask" && chance(0.85))
      return { nick, kind: "answer", org: last.org, text: fill(pick(ANSWER), { org: last.org, asset: last.asset }) };
    if (["brag", "count", "answer"].includes(last.kind) && chance(0.6))
      return { nick, kind: "react", org: last.org, text: react(last.org) };
    if (last.kind === "react" && last.prev && online.includes(last.prev) && chance(0.35))
      return { nick: last.prev, kind: "follow", org: last.org, text: fill(pick(FOLLOW), { org: last.org }) };
    const r = Math.random();
    const org = fresh("org", ORGS, 8);
    if (r < 0.3) return { nick, kind: "brag", org, text: fill(pick(BRAG), { org }) };
    if (r < 0.44) {
      const ctx = { org };
      return { nick, kind: "ask", org, text: fill(pick(ASK), ctx), asset: ctx.asset };
    }
    if (r < 0.58) return { nick, kind: "fail", org, text: `${org} ${pick(FAIL_ACT)}. ${pick(FAIL_TAIL)}` };
    if (r < 0.7) return { nick, kind: "count", org, text: fill(pick(COUNT), { org }) };
    return { nick, kind: "banter", org: "", text: banter() };
  }
  function next() {
    for (let i = 0; i < 60; i++) {
      const m = compose();
      const key = m.system || m.text;
      if (seen.has(hash(key))) continue;
      remember(key);
      if (!m.system) last = { nick: m.nick, org: m.org, kind: m.kind, prev: last.nick, asset: m.asset };
      return m;
    }
    // practically unreachable: the grammar has millions of combinations
    const org = pick(ORGS);
    const text = `${org} ${pick(FAIL_ACT)}. ${pick(FAIL_TAIL)}, ${pick(FAIL_TAIL)}`;
    remember(text);
    return { nick: speaker(), kind: "fail", org, text };
  }

  // ---------- UI ----------
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const head = el("div", "hc-head");
  const count = el("span", "hc-count");
  head.append(el("span", "hc-chan", "#lobby"), count);
  const body = el("div", "hc-body");
  const log = el("ol", "hc-log");
  log.setAttribute("aria-live", "off");
  const users = el("ul", "hc-users");
  body.append(log, users);
  const typing = el("div", "hc-typing");
  root.append(head, body, typing);

  function renderUsers() {
    const list = [...online].sort((a, b) => OPS.has(b) - OPS.has(a) || a.localeCompare(b));
    users.replaceChildren(
      ...list.map((n) => {
        const li = el("li", null, `${OPS.has(n) ? "@" : " "}${n}`);
        li.style.color = nickColor(n);
        return li;
      })
    );
    count.textContent = `${list.length} users`;
  }

  function addLine(m, when, animate) {
    const li = el("li", m.system ? "hc-sys" : "");
    li.append(el("span", "hc-time", clock(when)));
    if (m.system) li.append(el("span", "hc-text", `* ${m.system}`));
    else {
      const who = el("span", "hc-nick", `<${OPS.has(m.nick) ? "@" : ""}${m.nick}>`);
      who.style.color = nickColor(m.nick);
      li.append(who, el("span", "hc-text", m.text));
    }
    if (animate && !reduceMotion) li.classList.add("is-new");
    const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    log.append(li);
    while (log.children.length > 80) log.firstElementChild.remove();
    if (stick) log.scrollTop = log.scrollHeight;
    if (m.users) renderUsers();
  }

  // a short backlog so the channel is never empty when the page opens
  renderUsers();
  const now = Date.now();
  const backlog = 10 + rnd(4);
  let t = now - backlog * 70000;
  for (let i = 0; i < backlog; i++) {
    t += 25000 + rnd(80000);
    addLine(next(), new Date(Math.min(t, now)), false);
  }
  log.scrollTop = log.scrollHeight;
  save();

  let timer = 0;
  let visible = false;
  let pending = null;
  function step() {
    timer = 0;
    if (!visible || document.hidden) return;
    if (!pending) {
      pending = next();
      if (!pending.system && !reduceMotion) {
        typing.textContent = `${pending.nick} is typing`;
        typing.classList.add("is-on");
        timer = setTimeout(step, 700 + Math.min(2600, pending.text.length * 45) + rnd(600));
        return;
      }
    }
    typing.classList.remove("is-on");
    addLine(pending, new Date(), true);
    pending = null;
    timer = setTimeout(step, 1500 + rnd(4500));
  }
  function sync() {
    const run = visible && !document.hidden;
    if (run && !timer) timer = setTimeout(step, 900);
    if (!run && timer) {
      clearTimeout(timer);
      timer = 0;
    }
    if (document.hidden) save();
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(root);
  }
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", save);
})();
