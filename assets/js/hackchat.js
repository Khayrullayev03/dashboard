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
  // Nicks are built in different styles (plain words, names with digits, word pairs, a little leet,
  // |afk and [m] bridge suffixes) and every stem is used once, so the list reads like a real channel.
  const OWNER = "ULTRAVIOLENCE";
  const WORDS = [
    "kernelpanic",
    "segfault",
    "bluescreen",
    "coldbrew",
    "nightowl",
    "darkmatter",
    "entropy",
    "stderr",
    "localhost",
    "packetloss",
    "jitter",
    "subnet",
    "deadlock",
    "glitch",
    "obsidian",
    "quartz",
    "basalt",
    "tundra",
    "aurora",
    "nebula",
    "quasar",
    "pulsar",
    "eclipse",
    "solstice",
    "equinox",
    "monsoon",
    "typhoon",
    "drizzle",
    "frost",
    "ember",
    "cinder",
    "smoke",
    "mirage",
    "specter",
    "wraith",
    "banshee",
    "raven",
    "magpie",
    "falcon",
    "kestrel",
    "heron",
    "lynx",
    "ocelot",
    "jackal",
    "coyote",
    "badger",
    "otter",
    "marten",
    "ferret",
    "mantis",
    "hornet",
    "cicada",
    "moth",
    "beetle",
    "nibble",
    "bitflip",
    "checksum",
    "cronjob",
    "daemon",
    "zombie",
    "orphan",
    "socket",
    "buffer",
    "cookie",
    "proxy",
    "tunnel",
    "relay",
    "netmask",
    "gateway",
    "bastion",
    "sandbox",
    "honeypot",
    "loopback",
    "uptime",
    "latency",
    "bandwidth",
    "firmware",
    "bootloader",
    "kernel",
    "syscall",
    "mutex",
    "semaphore",
    "pointer",
    "register",
    "opcode",
    "bytecode",
    "lambda",
    "closure",
    "recursion",
    "iterator",
    "vector",
    "matrix",
    "tensor",
    "voxel",
    "pixel",
    "shader",
    "sprite",
    "polygon",
    "vertex",
    "nomad",
    "drifter",
    "wanderer",
    "stranger",
    "outsider",
    "lurker",
    "insomniac",
    "hermit",
    "ronin",
    "samurai",
    "monk",
    "oracle",
    "prophet",
    "alchemist",
    "tinker",
    "cobbler",
    "glassblower",
    "ferryman",
    "lamplighter",
    "nightshift",
    "graveyard",
    "overclock",
    "underscore",
    "backslash",
    "semicolon",
    "tilde",
    "caret",
    "ampersand",
    "asterisk",
    "kelvin",
    "joule",
    "tesla",
    "ohm",
    "ampere",
    "hertz",
    "decibel",
    "lumen",
    "photon",
    "neutrino",
    "boson",
    "gluon",
    "quark",
    "muon",
    "isotope",
    "catalyst",
    "solvent",
    "reagent",
    "titanium",
    "cobalt",
    "nickel",
    "bismuth",
    "gallium",
    "argon",
    "xenon",
    "krypton",
    "radon",
    "helium",
    "carbon",
    "silicon",
    "graphite",
  ];
  const FIRST = [
    "alex",
    "max",
    "dima",
    "sasha",
    "nikita",
    "artem",
    "ilya",
    "roma",
    "anton",
    "kirill",
    "oleg",
    "denis",
    "pavel",
    "igor",
    "vlad",
    "bogdan",
    "emil",
    "jan",
    "lukas",
    "erik",
    "marco",
    "luca",
    "matteo",
    "hugo",
    "leo",
    "noah",
    "liam",
    "ethan",
    "ryan",
    "kevin",
    "jason",
    "chris",
    "mike",
    "tom",
    "ben",
    "sam",
    "jack",
    "adam",
    "daniel",
    "viktor",
    "andrei",
    "stefan",
    "milan",
    "tomas",
    "pieter",
    "lars",
    "nils",
    "sven",
    "kai",
    "yuki",
    "hiro",
    "kenji",
    "ren",
    "jun",
    "chen",
    "wei",
    "lin",
    "arjun",
    "rahul",
    "omar",
    "karim",
    "yusuf",
    "emre",
    "arda",
    "burak",
    "timo",
    "jussi",
    "mateus",
    "diego",
    "pablo",
    "javi",
    "rafa",
    "nico",
    "felix",
    "oskar",
    "axel",
    "marek",
    "pavol",
    "rasmus",
    "joel",
  ];
  const ADJ = [
    "dark",
    "cold",
    "quiet",
    "lazy",
    "sleepy",
    "silent",
    "lost",
    "broken",
    "rusty",
    "blue",
    "grey",
    "late",
    "tiny",
    "old",
    "wild",
    "pale",
    "lucky",
    "sad",
    "odd",
    "slow",
  ];
  const NOUN = [
    "otter",
    "moth",
    "fox",
    "owl",
    "cat",
    "wolf",
    "crow",
    "bear",
    "frog",
    "toad",
    "goat",
    "seal",
    "hare",
    "duck",
    "yak",
    "ant",
    "eel",
    "bee",
    "pug",
    "elk",
  ];
  const TECH = [
    "0xdeadbeef",
    "0xc0ffee",
    "0xbadf00d",
    "chmod777",
    "dev_null",
    "sigkill",
    "sigterm",
    "eof",
    "nop_sled",
    "tty0",
    "127001",
    "rm_rf",
    "void_main",
    "exit0",
    "int3",
    "ret2home",
    "null_byte",
    "sudo_su",
    "printf",
    "malloc",
  ];
  const used = new Set();
  const fresh1 = (list) => {
    const free = list.filter((w) => !used.has(w));
    if (!free.length) return null;
    const w = pick(free);
    used.add(w);
    return w;
  };
  const digits = () =>
    pick([
      String(rnd(100)).padStart(2, "0"),
      String(1985 + rnd(22)),
      String(1985 + rnd(22)).slice(2),
      String(rnd(1000)),
      "7",
      "1",
    ]);
  const leet = (w) => w.replace(/[oeai]/g, (c) => (chance(0.45) ? { o: "0", e: "3", a: "4", i: "1" }[c] : c));
  const STYLES = [
    [24, () => fresh1(WORDS)],
    [
      14,
      () => {
        const w = fresh1(WORDS);
        return w && w + digits();
      },
    ],
    [
      13,
      () => {
        const f = fresh1(FIRST);
        return f && `${f}${pick(["_", "", "-"])}${pick("abcdefghiklmnoprstvz")}`;
      },
    ],
    [
      9,
      () => {
        const f = fresh1(FIRST);
        return f && f + digits();
      },
    ],
    [
      8,
      () => {
        const w = fresh1(WORDS);
        return w && leet(w);
      },
    ],
    [10, () => `${pick(ADJ)}${pick(["", "_"])}${pick(NOUN)}`],
    [5, () => fresh1(TECH)],
    [
      6,
      () => {
        const w = fresh1(WORDS);
        return w && w[0].toUpperCase() + w.slice(1);
      },
    ],
    [
      6,
      () => {
        const w = fresh1(chance(0.5) ? WORDS : FIRST);
        return w && w + pick(["|afk", "|away", "[m]", "[m]", "`", "^", "_", "__", "-"]);
      },
    ],
    [
      5,
      () => {
        const f = fresh1(FIRST);
        return f && f[0].toUpperCase() + f.slice(1);
      },
    ],
  ];
  const styleTotal = STYLES.reduce((a, [w]) => a + w, 0);
  function makeNick() {
    let r = rnd(styleTotal);
    for (const [w, fn] of STYLES) {
      if ((r -= w) < 0) return fn();
    }
    return null;
  }
  const ALL = [];
  const seenNick = new Set([OWNER.toLowerCase()]);
  for (let guard = 0; ALL.length < 420 && guard < 30000; guard++) {
    const n = makeNick();
    if (!n || n.length > 16 || seenNick.has(n.toLowerCase())) continue;
    seenNick.add(n.toLowerCase());
    ALL.push(n);
  }
  // the channel starts empty: the owner joins first (op, never leaves, doesn't post), then ~300 people
  let online = [];
  const away = [...ALL];
  const OPS = new Set([OWNER, ...ALL.slice(0, 2)]);
  const TALK = new Set(ALL.slice(2, 44));
  const TARGET = 285 + rnd(31);
  let ramped = false;
  const COLORS = ["#f2334a", "#e8e8ea", "#9aa0a8", "#ff7d8c", "#c9a7ff", "#7fd1ff", "#ffb36b", "#8fe3b0"];
  const nickColor = (nick) =>
    nick === OWNER ? "#f2334a" : COLORS[[...nick].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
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
    // nobody speaks before their join line is on screen
    const here = online.filter((n) => n !== OWNER && n !== last.nick && !joinBuf.includes(n));
    const talk = here.filter((n) => TALK.has(n));
    if (here.length) return pick(talk.length >= 3 && chance(0.9) ? talk : here);
    return pick(online.filter((n) => n !== OWNER)) || "lurker";
  }
  const mask = (n) =>
    `~${
      n
        .replace(/[^a-z0-9]/gi, "")
        .slice(0, 10)
        .toLowerCase() || "user"
    }@${cloak()}`;
  function compose() {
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

  let usersQueued = 0;
  function queueUsers() {
    if (!usersQueued) usersQueued = setTimeout(() => ((usersQueued = 0), renderUsers()), 180);
  }
  function renderUsers() {
    const list = [...online].sort(
      (a, b) => (b === OWNER) - (a === OWNER) || OPS.has(b) - OPS.has(a) || a.localeCompare(b)
    );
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
    if (m.users) queueUsers();
  }
  function system(text, keep = true) {
    if (keep && seen.has(hash(text))) return;
    if (keep) remember(text);
    addLine({ system: text }, new Date(), true);
  }

  count.textContent = "0 users";

  // ---------- joins: from 0 to ~300, never the same rhythm twice ----------
  // single joins with short or long gaps, now and then a netsplit that brings a whole crowd back;
  // quiet joins are folded into one line ("a, b, c and 9 others have joined"), as IRC clients do
  let joinTimer = 0;
  let joinBuf = [];
  let opsQueue = [];
  let started = false;
  function joinOne() {
    const n = away.splice(rnd(away.length), 1)[0];
    online.push(n);
    if (OPS.has(n)) opsQueue.push(n);
    return n;
  }
  function flushJoins() {
    const names = joinBuf;
    joinBuf = [];
    if (names.length === 1) system(`${names[0]} (${mask(names[0])}) has joined #lobby`);
    else if (names.length > 1 && names.length <= 4)
      system(`${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} have joined`);
    else if (names.length > 4) system(`${names.slice(0, 3).join(", ")} and ${names.length - 3} others have joined`);
    opsQueue.splice(0).forEach((n) => system(`ChanServ sets mode: +o ${n}`));
  }
  function joinTick() {
    joinTimer = 0;
    if (!visible || document.hidden) return;
    if (!started) {
      started = true;
      system("Now talking on #lobby", false);
      online.push(OWNER);
      away.splice(away.indexOf(OWNER), 1);
      system(`${OWNER} (${mask(OWNER)}) has joined #lobby`);
      system(`ChanServ sets mode: +o ${OWNER}`);
      queueUsers();
      joinTimer = setTimeout(joinTick, 600 + rnd(1200));
      return;
    }
    const left = TARGET - online.length;
    if (left <= 0) {
      flushJoins();
      queueUsers();
      ramped = true;
      churnTimer = setTimeout(churnTick, 2000 + rnd(4000));
      return;
    }
    const r = Math.random();
    let delay;
    if (r < 0.08 && left > 8) {
      flushJoins();
      const names = Array.from({ length: Math.min(left, 6 + rnd(20)) }, joinOne);
      system(`Netsplit over, joins: ${names.slice(0, 4).join(", ")} (+${names.length - 4} more)`);
      opsQueue.splice(0).forEach((n) => system(`ChanServ sets mode: +o ${n}`));
      delay = 900 + rnd(1800);
    } else {
      joinBuf.push(joinOne());
      if (joinBuf.length >= 3 + rnd(12) || chance(0.12)) flushJoins();
      delay = r < 0.18 ? 2200 + rnd(4000) : 60 + rnd(chance(0.5) ? 380 : 1100);
    }
    queueUsers();
    joinTimer = setTimeout(joinTick, delay);
  }

  // ---------- life after the crowd is in: people leave, others come, nicks change ----------
  // the online count drifts toward a goal that moves every few minutes, so it is never the same
  const QUIT = [
    () => `Ping timeout: ${120 + rnd(200)} seconds`,
    () => "Quit: Leaving",
    () => "Quit: bye",
    () => "Connection reset by peer",
    () => "Quit: brb",
    () => "Read error: Connection timed out",
    () => "Read error: Broken pipe",
    () => "Quit: gn",
    () => "Remote host closed the connection",
    () => `Quit: ${pick(["reboot", "updates...", "battery", "later", "work", "lunch", "sleep"])}`,
    () => "Client Quit",
  ];
  let churnTimer = 0;
  let goal = TARGET;
  let goalUntil = 0;
  let splitBack = null;
  const leavable = () => online.filter((n) => !OPS.has(n) && n !== last.nick && !(pending && pending.nick === n));
  function leave(n) {
    online.splice(online.indexOf(n), 1);
    away.push(n);
  }
  function churnTick() {
    churnTimer = 0;
    if (!visible || document.hidden) return;
    const now = Date.now();
    if (now > goalUntil) {
      goal = 262 + rnd(70);
      goalUntil = now + 90000 + rnd(240000);
    }
    if (splitBack && now > splitBack.at) {
      const back = splitBack.names.filter((n) => away.includes(n));
      splitBack = null;
      back.forEach((n) => {
        away.splice(away.indexOf(n), 1);
        online.push(n);
      });
      if (back.length)
        system(
          `Netsplit over, joins: ${back.slice(0, 4).join(", ")}${back.length > 4 ? ` (+${back.length - 4} more)` : ""}`
        );
    } else {
      const r = Math.random();
      const pJoin = Math.min(0.85, Math.max(0.15, 0.5 + (goal - online.length) / 50));
      if (r < 0.03 && !splitBack && online.length > 120) {
        const gone = [];
        for (let k = 5 + rnd(18); k > 0; k--) {
          const n = pick(leavable());
          if (n) {
            leave(n);
            gone.push(n);
          }
        }
        system(
          `Netsplit ${pick(["hub", "irc", "relay"])}.lobby.net <-> ${pick(["leaf", "edge", "eu", "us"])}${1 + rnd(4)}.lobby.net, quits: ${gone.slice(0, 4).join(", ")} (+${gone.length - 4} more)`
        );
        splitBack = { names: gone, at: now + 15000 + rnd(45000) };
      } else if (r < 0.09) {
        const n = pick(leavable().filter((x) => !TALK.has(x)));
        if (n) {
          const base = n.replace(/(\|afk|\|away|_afk|`)$/, "");
          const to = base === n ? `${n}${pick(["|afk", "|away", "_afk", "`"])}` : base;
          const line = `${n} is now known as ${to}`;
          if (to.length <= 16 && !online.includes(to) && !away.includes(to) && !seen.has(hash(line))) {
            online[online.indexOf(n)] = to;
            system(line);
          }
        }
      } else if (chance(pJoin) && away.length) {
        const n = away.splice(rnd(away.length), 1)[0];
        online.push(n);
        if (chance(0.25) && TALK.size < 50) TALK.add(n);
        system(`${n} (${mask(n)}) has joined #lobby`);
      } else {
        const n = pick(leavable());
        if (n) {
          leave(n);
          system(`${n} (${mask(n)}) has quit (${pick(QUIT)()})`);
        }
      }
    }
    queueUsers();
    churnTimer = setTimeout(churnTick, 2500 + rnd(rnd(3) ? 8000 : 20000));
  }

  let timer = 0;
  let visible = false;
  let pending = null;
  function step() {
    timer = 0;
    if (!visible || document.hidden) return;
    // the talk starts once a handful of people are in
    if (online.filter((n) => n !== OWNER && !joinBuf.includes(n)).length < 6) {
      timer = setTimeout(step, 900);
      return;
    }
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
    if (run && !ramped && !joinTimer) joinTimer = setTimeout(joinTick, started ? 300 : 500);
    if (!run && joinTimer) {
      clearTimeout(joinTimer);
      joinTimer = 0;
    }
    if (run && ramped && !churnTimer) churnTimer = setTimeout(churnTick, 1500);
    if (!run && churnTimer) {
      clearTimeout(churnTimer);
      churnTimer = 0;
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

  // [ expand ]: the chat fills the screen; Esc or the same button brings it back
  const panel = root.closest(".hackchat");
  const expand = panel && panel.querySelector("[data-hc-expand]");
  const I18N = window.I18N;
  function setOpen(open) {
    panel.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("hc-lock", open);
    expand.dataset.i18n = open ? "chat.collapse" : "chat.expand";
    expand.textContent = I18N ? I18N.t(expand.dataset.i18n) : open ? "[ collapse ]" : "[ expand ]";
    expand.setAttribute("aria-expanded", String(open));
    log.scrollTop = log.scrollHeight;
  }
  if (expand) {
    expand.addEventListener("click", () => setOpen(!panel.classList.contains("is-open")));
    document.addEventListener(
      "keydown",
      (e) => e.key === "Escape" && panel.classList.contains("is-open") && setOpen(false)
    );
    document.addEventListener("pagechange", () => panel.classList.contains("is-open") && setOpen(false));
  }
})();
