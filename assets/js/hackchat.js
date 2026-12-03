(function () {
  "use strict";

  // Checklist page: a simulated IRC-style chat. Every company is a fictional sample name used in IT
  // training material (Contoso, Fabrikam, Northwind…), there is no leaked data and no how-to: the lines
  // only name the classic mistakes from the checklist (no MFA, open RDP, backups on the domain…).
  // Lines are generated from a grammar, never repeat within a visit, and stop while off screen.
  const root = document.querySelector("[data-hackchat]");
  if (!root) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (list) => list[rnd(list.length)];
  const chance = (p) => Math.random() < p;

  const NICKS = [
    "kr4ken",
    "n0va",
    "gh0st_",
    "vex",
    "nullptr",
    "r00tkid",
    "sh4dow",
    "p1xel",
    "m0th",
    "d3vnull",
    "hex",
    "tr1x",
    "synack",
    "static_",
    "warden",
  ];
  const OPS = new Set(["kr4ken", "vex"]);
  const COLORS = ["#f2334a", "#e8e8ea", "#9aa0a8", "#ff7d8c", "#c9a7ff", "#7fd1ff", "#ffb36b", "#8fe3b0"];
  const nickColor = (nick) => COLORS[[...nick].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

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
  ];
  const WEAK = [
    "helpdesk reset a password over the phone, zero questions",
    "rdp open to the whole internet. in 2026",
    "admin/admin on the printer. the PRINTER",
    "backups on the same domain. all of them",
    "flat network, the cashier pc can see the dc",
    "no mfa on the vpn",
    "vpn box not patched since 2022",
    "service account with domain admin, password in a txt on the share",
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
  ];
  const FAIL = [
    "{org} has mfa on everything now. skipping",
    "{org}'s soc caught me in {m} min. respect honestly",
    "{org} rotated every password overnight. burned",
    "edr at {org} killed my session twice, moving on",
    "{org} hired someone competent, it's over",
    "{org} segmented the network. nothing talks to anything",
    "they patched the vpn at {org} an hour after i looked. coincidence?",
    "{org} restored from offline backups in a day. waste of a week",
    "{org} has a real blue team now. not worth it",
    "{org} locked accounts after 5 tries, no spraying there",
  ];
  const BRAG = [
    "{org} done. {access} {when}. {weak}",
    "got {access} at {org} {when} lol",
    "{org}: {weak}. {access} {when}",
    "{org} again. {weak}. some people never learn",
    "{org} fell {when}. {weak}",
    "ok {org} was too easy. {weak}",
  ];
  // short failure lines for answers ("dont bother. their soc caught me in 7 min")
  const FAIL_SHORT = [
    "they have mfa on everything now",
    "their soc caught me in {m} min",
    "they rotated every password overnight",
    "edr killed my session twice",
    "they have a real blue team now",
    "accounts lock after 5 tries",
    "they restored from offline backups in a day",
    "the network is segmented, nothing talks to anything",
  ];
  const COUNT = [
    "pulled {n}k rows from {org}",
    "{org}: {n} GB off the file share",
    "{org} has {n} mailboxes and not one has mfa",
    "{n} vms in {org}'s vcenter, all reachable",
    "{org}'s backup server had {n} TB and zero passwords",
  ];
  const ASK = [
    "anyone touched {org}?",
    "{org}, worth it?",
    "who has eyes on {org}?",
    "is {org} still soft?",
    "what's {org} running on the edge?",
    "{org} anyone? asking for a friend",
    "has anyone looked at {org} since the merger?",
  ];
  const ANSWER = [
    "{org}? {weak}",
    "tried {org} last month. {fail}",
    "{org} is easy. {weak}",
    "dont bother. {fail}",
    "{org} yes. {weak}. go",
    "last i checked {org}: {weak2}",
  ];
  const REACT = [
    "how long?",
    "nice",
    "gg",
    "{access}? damn",
    "lol of course",
    "classic",
    "screenshot or it didn't happen",
    "every single time",
    "and they pay for a security audit lmao",
    "source?",
    "rip {org}",
    "ok that's actually funny",
    "hahaha",
    "same story everywhere",
    "{weak_short} again?",
    "bro",
    "unreal",
    "they never learn",
  ];
  const BANTER = [
    "coffee #{n}",
    "who's still on?",
    "gm",
    "brb food",
    "patch tuesday next week, enjoy it while it lasts",
    "my vpn dropped again lol",
    "it's {time} and i'm still here",
    "ok who broke the bot",
    "quiet tonight",
    "anyone else's isp dying rn",
    "need sleep",
    "kek",
    "monday again",
    "this channel is the only thing keeping me sane",
    "lag is insane today",
    "someone pin the rules pls",
    "back",
    "f",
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
  ];

  const fill = (tpl, ctx) =>
    tpl.replace(/\{org\}'s/g, "{orgs}").replace(/\{(\w+)\}/g, (_, k) => {
      if (k === "org") return ctx.org;
      if (k === "orgs") return ctx.org.endsWith("s") ? `${ctx.org}'` : `${ctx.org}'s`;
      if (k === "weak") return freshWeak();
      if (k === "weak2") return freshWeak().replace(/\.$/, "");
      if (k === "weak_short") return pick(SHORT);
      if (k === "access") return ctx.access || pick(ACCESS);
      if (k === "when") return pick(WHEN);
      if (k === "fail") return pick(FAIL_SHORT).replace("{m}", String(3 + rnd(12)));
      if (k === "m") return String(3 + rnd(12));
      if (k === "n") return String(2 + rnd(98));
      if (k === "time") return clock(new Date());
      return "";
    });

  const clock = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const used = new Set();
  const recentOrgs = [];
  const recentWeak = [];
  function freshWeak() {
    let w;
    do w = pick(WEAK);
    while (recentWeak.includes(w));
    recentWeak.push(w);
    if (recentWeak.length > 8) recentWeak.shift();
    return w;
  }
  let online = NICKS.filter(() => chance(0.7));
  let last = { nick: "", org: "", kind: "" };

  function freshOrg() {
    let org;
    do org = pick(ORGS);
    while (recentOrgs.includes(org));
    recentOrgs.push(org);
    if (recentOrgs.length > 6) recentOrgs.shift();
    return org;
  }
  function speaker() {
    const pool = online.length > 2 ? online : NICKS;
    let n;
    do n = pick(pool);
    while (n === last.nick);
    return n;
  }

  // one new line; follow-ups reference the previous message so it reads like a conversation
  function compose() {
    if (chance(0.06)) {
      const joining = chance(0.5) || online.length < 4;
      const away = NICKS.filter((n) => !online.includes(n));
      if (joining && away.length) {
        const n = pick(away);
        online.push(n);
        return { system: `${n} has joined #lobby` };
      }
      const n = pick(online.filter((x) => x !== last.nick));
      online = online.filter((x) => x !== n);
      return {
        system: chance(0.5) ? `${n} has quit (Ping timeout: ${120 + rnd(200)} seconds)` : `${n} has left #lobby`,
      };
    }
    const nick = speaker();
    if (last.kind === "ask" && chance(0.85))
      return { nick, kind: "answer", org: last.org, text: fill(pick(ANSWER), { org: last.org }) };
    if ((last.kind === "brag" || last.kind === "count" || last.kind === "answer") && chance(0.6))
      return { nick, kind: "react", org: last.org, text: fill(pick(REACT), { org: last.org }) };
    if (last.kind === "react" && chance(0.35) && last.org)
      return {
        nick: last.prev || nick,
        kind: "react2",
        org: last.org,
        text: pick([
          "{n}h total",
          "like {n} min tbh",
          "already reported it to nobody lol",
          "writing it up",
          "it's always the basics",
          "they'll patch it next year",
          "told you",
        ]).replace("{n}", String(1 + rnd(9))),
      };
    const r = Math.random();
    const org = freshOrg();
    if (r < 0.32) return { nick, kind: "brag", org, text: fill(pick(BRAG), { org }) };
    if (r < 0.46) return { nick, kind: "ask", org, text: fill(pick(ASK), { org }) };
    if (r < 0.6) return { nick, kind: "fail", org, text: fill(pick(FAIL), { org }) };
    if (r < 0.72) return { nick, kind: "count", org, text: fill(pick(COUNT), { org }) };
    return { nick, kind: "banter", org: "", text: fill(pick(BANTER), {}) };
  }
  function next() {
    for (let i = 0; i < 40; i++) {
      const m = compose();
      const key = m.system || m.text;
      if (used.has(key)) continue;
      used.add(key);
      if (!m.system) last = { nick: m.nick, org: m.org, kind: m.kind, prev: last.nick };
      return m;
    }
    return { nick: speaker(), kind: "banter", text: `${pick(BANTER).replace("{n}", "")} ${used.size}` };
  }

  // ---------- UI ----------
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const head = el("div", "hc-head");
  const chan = el("span", "hc-chan", "#lobby");
  const topic = el("span", "hc-topic", "rules: no doxxing · no real names · be nice to the bot");
  const count = el("span", "hc-count");
  head.append(chan, topic, count);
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
    while (log.children.length > 60) log.firstElementChild.remove();
    if (stick) log.scrollTop = log.scrollHeight;
    renderUsers();
  }

  // a short backlog so the channel is never empty when the page opens
  const now = Date.now();
  const backlog = 9 + rnd(4);
  let t = now - backlog * 75000;
  for (let i = 0; i < backlog; i++) {
    t += 30000 + rnd(90000);
    addLine(next(), new Date(Math.min(t, now)), false);
  }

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
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(root);
  }
  document.addEventListener("visibilitychange", sync);
})();
