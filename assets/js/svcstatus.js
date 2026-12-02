// Are popular services up right now: official status pages, collected and cached for 2 minutes
// by our Supabase function `feeds` (src=status). Incident titles are shown as the service wrote them.
(function () {
  "use strict";

  const I18N = window.I18N;
  const box = document.querySelector("[data-svc]");
  if (!I18N || !box) return;
  const { t } = I18N;
  const root = document.documentElement;
  const site = window.SITE_CONFIG || {};
  const FEEDS =
    site.supabaseUrl && site.supabaseKey ? `${site.supabaseUrl.replace(/\/+$/, "")}/functions/v1/feeds` : "";

  const COLORS = { ok: "#45d483", minor: "#ffd23f", major: "#f2334a", maintenance: "#6fa8ff", unknown: "#8f9198" };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const safeUrl = (u) => (/^https:\/\//.test(String(u || "")) ? String(u) : "");
  const when = (iso) => {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return "";
    const min = Math.round((Date.now() - d.getTime()) / 60000);
    if (min < 1) return t("svc.justNow");
    if (min < 60) return t("online.min", { n: min });
    if (min < 48 * 60) return t("online.hour", { n: Math.round(min / 60) });
    return { date: d.toLocaleDateString(I18N.locale) };
  };

  let data = null;
  let failed = false;
  let loading = false;
  let timer = 0;
  let visible = false;
  let retried = false;

  async function load() {
    if (loading || !FEEDS) return;
    loading = true;
    try {
      const headers = { apikey: site.supabaseKey };
      if (site.supabaseKey.startsWith("eyJ")) headers.Authorization = `Bearer ${site.supabaseKey}`;
      const res = await fetch(`${FEEDS}?src=status`, { headers, cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
      failed = false;
      // a stale copy means the server is fetching fresh pages right now: ask again in a few seconds
      if (data.stale && !retried) {
        retried = true;
        setTimeout(() => {
          loading = false;
          load();
        }, 6000);
      } else if (!data.stale) retried = false;
    } catch (e) {
      failed = true;
    }
    loading = false;
    render();
  }

  function render() {
    box.textContent = "";
    if (!data) {
      box.append(el("p", "net-note", failed ? t("net.error") : t("net.loading")));
      return;
    }
    const list = data.services || [];
    const ok = list.filter((s) => s.state === "ok").length;
    const head = el("p", "svc-head");
    const checked = new Date(data.fetched_at);
    head.append(
      el("b", null, t("svc.summary", { ok, all: list.length })),
      " · ",
      t("svc.checked", {
        t: Number.isNaN(checked.getTime())
          ? "—"
          : checked.toLocaleTimeString(I18N.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      })
    );
    if (data.stale) head.append(" · ", el("span", "svc-stale", t("svc.stale")));
    box.append(head);

    const grid = el("div", "svc-grid");
    list.forEach((s, i) => {
      const state = COLORS[s.state] ? s.state : "unknown";
      const card = el("div", `term svc-card is-${state}`);
      card.style.setProperty("--c", COLORS[state]);
      card.style.setProperty("--i", i);
      const top = el("div", "svc-top");
      const dot = el("span", "svc-dot");
      dot.setAttribute("aria-hidden", "true");
      const url = safeUrl(s.url);
      const name = url ? el("a", "svc-name", s.name) : el("span", "svc-name", s.name);
      if (url) {
        name.href = url;
        name.target = "_blank";
        name.rel = "noopener noreferrer";
      }
      top.append(dot, name, el("span", "svc-state", t(`svc.${state}`)));
      card.append(top);
      (s.issues || []).slice(0, 2).forEach((issue) => {
        const line = el("p", "svc-issue");
        const link = safeUrl(issue.url);
        const text = link ? el("a", null, issue.name) : el("span", null, issue.name);
        if (link) {
          text.href = link;
          text.target = "_blank";
          text.rel = "noopener noreferrer";
        }
        text.lang = "en";
        line.append(text);
        if (issue.status) line.append(el("span", "svc-issue-status", ` · ${String(issue.status).replace(/_/g, " ")}`));
        card.append(line);
      });
      if (s.degradedCount > 0) card.append(el("p", "svc-meta", t("svc.degraded", { n: s.degradedCount })));
      if (s.extra && s.extra.tashkent)
        card.append(el("p", "svc-meta", t("svc.tashkent", { s: String(s.extra.tashkent).replace(/_/g, " ") })));
      const changed = when(s.updated);
      if (changed)
        card.append(
          el("p", "svc-meta", changed.date ? t("svc.changedOn", { t: changed.date }) : t("svc.changed", { t: changed }))
        );
      grid.append(card);
    });
    box.append(grid, el("p", "net-note", t("svc.note")));
  }

  function sync() {
    const on = root.dataset.view === "checklist" && !document.hidden && visible;
    clearInterval(timer);
    if (!on) return;
    if (!data || Date.now() - new Date(data.fetched_at).getTime() > 60000) load();
    timer = setInterval(load, 60000);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        sync();
      },
      { rootMargin: "300px" }
    ).observe(box);
  } else visible = true;
  document.addEventListener("pagechange", sync);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("langchange", render);
  render();
})();
