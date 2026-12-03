(function () {
  "use strict";

  if (
    location.protocol !== "file:" &&
    !/^(khayrullayev03\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname)
  ) {
    location.replace(`https://khayrullayev03.github.io/dashboard/${location.hash}`);
    return;
  }

  const data = window.PORTFOLIO;
  if (!data || !window.FX || !window.I18N) return;

  const { profile, contacts = [], skills = [], experience = [], certs = [] } = data;
  const { scramble, createAsciiArt, animate, easeInOut } = window.FX;
  const I18N = window.I18N;
  const { t, pick: L } = I18N;
  const SOUND = window.SOUND || { enabled: false, set() {}, key() {}, tick() {}, beep() {} };
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const LEVELS = { basic: 3, intermediate: 6, confident: 8, advanced: 9, expert: 10 };
  const PAGES = ["home", "services", "about", "info", "checklist", "guests", "contact"];
  const ALIASES = {
    who: "guests",
    guestbook: "guests",
    book: "guests",
    audit: "services/audit",
    pentest: "services/pentest",
    pentesting: "services/pentest",
    security: "services/pentest",
    office: "services/cctv",
    cctv: "services/cctv",
    cameras: "services/cctv",
    voip: "services/voip",
    telephony: "services/voip",
    pbx: "services/voip",
    skills: "about",
    experience: "about",
    projects: "about",
    terminal: "info",
    check: "checklist",
    checks: "checklist",
    tests: "checklist",
    ping: "checklist",
    speed: "checklist",
    guestbook: "guests",
    guest: "guests",
  };
  const SERVICE_IDS = (data.services || []).map((s) => s.id);
  // "#services/voip" → { page: "services", sub: "voip" }; old names go through ALIASES; unknown → null
  function route(raw) {
    const [head, ...rest] = String(raw || "")
      .replace(/^#/, "")
      .split("/");
    const target = PAGES.includes(head) ? [head, ...rest].join("/") : ALIASES[head];
    if (!target) return null;
    const [page, sub = ""] = target.split("/");
    return { page, sub: page === "services" && SERVICE_IDS.includes(sub) ? sub : "" };
  }
  const resolvePage = (id) => {
    const r = route(id);
    return r ? r.page : null;
  };
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const firstSkill = skills.find((s) => s.level === "advanced") || skills.find((s) => s.group === "admin") || skills[0];
  const state = { skill: firstSkill ? firstSkill.id : null, page: null, sub: "", nextSub: "" };

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "vars") for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child != null && child !== false) node.append(child);
    }
    return node;
  }

  const toastEl = $("[data-toast]");
  let toastTimer = 0;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = `[ ${message} ]`;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }

  function toggleMatrix() {
    if (!window.BG) return "contour";
    const mode = window.BG.toggleMatrix();
    toast(t(mode === "matrix" ? "toast.matrixOn" : "toast.matrixOff"));
    SOUND.beep();
    return mode;
  }

  const langButtons = $$("[data-lang]");
  const soundBtn = $("[data-sound-btn]");

  function syncControls() {
    langButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I18N.lang)));
    soundBtn.setAttribute("aria-pressed", String(SOUND.enabled));
    soundBtn.setAttribute("aria-label", t(SOUND.enabled ? "ctrl.soundOff" : "ctrl.soundOn"));
  }

  langButtons.forEach((b) =>
    b.addEventListener("click", () => {
      SOUND.tick();
      I18N.set(b.dataset.lang);
    })
  );
  soundBtn.addEventListener("click", () => {
    SOUND.set(!SOUND.enabled);
    syncControls();
    toast(t(SOUND.enabled ? "toast.soundOn" : "toast.soundOff"));
  });
  document.addEventListener("soundchange", syncControls);

  const logoBox = $("[data-home-logo]");
  const logo = window.ASCII_LOGO ? createAsciiArt(logoBox, window.ASCII_LOGO) : null;
  if (logo) logo.show();

  const homePage = $('[data-page="home"]');
  let heroShown = false;

  function renderHero() {
    const [last, ...first] = L(profile.name).split(" ");
    $("[data-hero-name]").replaceChildren(
      el("span", { text: last }),
      ...(first.length ? [el("span", { text: first.join(" ") })] : [])
    );
    $("[data-hero-role]").textContent = L(profile.role);
    $("[data-hero-tags]").replaceChildren(...(L(profile.tags) || []).map((tag) => el("li", { text: tag })));
    $("[data-hero-stat]").replaceChildren(
      el("span", {
        class: "stat-num",
        "data-count": data.clients || 0,
        "data-suffix": "+",
        text: `${data.clients || 0}+`,
      }),
      el("span", { class: "hero-stat-label", text: t("services.clients") })
    );
    const telegram = contacts.find((c) => c.label === "telegram");
    $("[data-hero-cta]").replaceChildren(
      ...[
        telegram &&
          el("a", {
            class: "cta-btn is-primary",
            href: telegram.href,
            target: "_blank",
            rel: "noopener",
            text: t("about.cta.tg"),
          }),
        el("a", { class: "cta-btn", href: "#services", text: t("hero.services") }),
      ].filter(Boolean)
    );
  }

  function playHeroText() {
    if (reduceMotion) return;
    $$("[data-hero-name] span").forEach((line, i) => {
      const text = line.textContent;
      line.textContent = "";
      setTimeout(() => scramble(line, text, 700), 520 + i * 160);
    });
    setTimeout(() => countUp(homePage), 900);
  }

  function showHero({ animate: withAnimation = true } = {}) {
    if (heroShown) return;
    heroShown = true;
    root.classList.remove("intro-lock");
    if (!withAnimation || reduceMotion) {
      dropIntroMark();
      homePage.classList.replace("is-intro", "is-hero");
      if (logo) logo.show();
      return;
    }
    if (logo) logo.show();
    const from = logoBox.getBoundingClientRect();
    dropIntroMark();
    homePage.classList.replace("is-intro", "is-hero");
    const to = logoBox.getBoundingClientRect();
    if (logo) logo.glitch(2.4);
    if (to.width > 0 && logoBox.animate) {
      logoBox.animate(
        [
          {
            transformOrigin: "top left",
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`,
          },
          { transformOrigin: "top left", transform: "none" },
        ],
        { duration: 1050, easing: "cubic-bezier(0.76, 0, 0.24, 1)" }
      );
    }
    SOUND.tick();
    playHeroText();
  }

  ["click", "keydown", "wheel", "touchstart"].forEach((type) =>
    window.addEventListener(type, () => state.page === "home" && showHero(), { passive: true })
  );

  const hardGlitch = () => logo && logo.glitch(2.4);
  logoBox.addEventListener("pointerenter", hardGlitch);
  logoBox.addEventListener("click", hardGlitch);

  if (logo && !reduceMotion) {
    (function schedule() {
      setTimeout(
        () => {
          if (!document.hidden && state.page === "home" && root.dataset.music !== "on")
            logo.glitch(Math.random() < 0.25 ? 2 : 0.7 + Math.random() * 0.6);
          schedule();
        },
        700 + Math.random() * 1500
      );
    })();
  }

  function renderProfile() {
    $$("[data-handle]").forEach((n) => (n.textContent = profile.handle || "user"));
    $("[data-footer]").replaceChildren(
      `© ${new Date().getFullYear()}`,
      el("span", { class: "footer-dot", text: " · " }),
      el("span", { class: "footer-handle", text: profile.handle || "" }),
      el("span", { class: "footer-dot", text: " · " }),
      el("span", { class: "footer-rights", text: t("footer.rights") })
    );
    $("[data-name]").textContent = L(profile.name);
    $("[data-role]").textContent = L(profile.role);
    $("[data-about]").textContent = L(profile.about);

    const cta = $("[data-about-cta]");
    cta.textContent = "";
    [
      ["telegram", "about.cta.tg", "cta-btn is-primary"],
      ["email", "about.cta.mail", "cta-btn"],
    ].forEach(([label, key, cls]) => {
      const contact = contacts.find((c) => c.label === label);
      if (!contact) return;
      const external = contact.href.startsWith("http");
      cta.append(
        el("a", {
          class: cls,
          href: contact.href,
          target: external ? "_blank" : null,
          rel: external ? "noopener" : null,
          text: t(key),
        })
      );
    });

    const levels = data.skillLevels || [];
    const total = levels.reduce((n, g) => n + g.items.length, 0);
    const advanced = levels
      .filter((g) => g.level === "advanced" || g.level === "expert")
      .reduce((n, g) => n + g.items.length, 0);
    const telegram = contacts.find((c) => c.label === "telegram");
    const specs = [
      ["about.spec.role", L(profile.role)],
      ["about.spec.focus", L(profile.focusLine)],
      ["about.spec.country", L(profile.country)],
      ["about.spec.level", t("about.levelValue", { n: advanced, total })],
      telegram && ["about.spec.contact", telegram.value, telegram.href],
    ].filter((row) => row && row[1]);
    const specsRoot = $("[data-about-specs]");
    specsRoot.textContent = "";
    specs.forEach(([key, value, href]) =>
      specsRoot.append(
        el(
          "div",
          { class: "spec" },
          el("dt", { text: t(key) }),
          el("dd", null, href ? el("a", { href, target: "_blank", rel: "noopener", text: value }) : value)
        )
      )
    );

    const stats = [
      [total, "about.stat.skills"],
      [advanced, "about.stat.advanced"],
      [(data.focus || []).length, "about.stat.areas"],
      [(data.services || []).length, "about.stat.services"],
    ];
    const statsRoot = $("[data-about-stats]");
    statsRoot.textContent = "";
    stats.forEach(([n, key]) =>
      statsRoot.append(
        el(
          "div",
          { class: "stat" },
          el("span", { class: "stat-num", "data-count": n, text: String(n) }),
          el("span", { class: "stat-label", text: t(key) })
        )
      )
    );
  }

  function countUp(scope) {
    $$(".stat-num", scope).forEach((node) => {
      const target = Number(node.dataset.count) || 0;
      const suffix = node.dataset.suffix || "";
      animate(900, (time, p) => {
        node.textContent = String(Math.round(easeInOut(p) * target)).padStart(String(target).length, "0");
      }).then(() => (node.textContent = String(target) + suffix));
    });
  }

  function renderServicesStats() {
    const root = $("[data-services-stats]");
    if (!root) return;
    root.textContent = "";
    const stats = [
      [data.clients || 0, "+", "services.clients"],
      [(data.services || []).length, "", "services.count"],
    ];
    stats.forEach(([n, suffix, key]) =>
      root.append(
        el(
          "div",
          { class: "term stat-card" },
          el("span", { class: "stat-num", "data-count": n, "data-suffix": suffix, text: String(n) + suffix }),
          el("span", { class: "stat-label", text: t(key) })
        )
      )
    );
  }

  const aboutCard = $(".about-hero");
  const matrixRain = { canvas: null, ctx: null, cols: [], raf: 0, last: 0, visible: false, w: 0, h: 0 };
  const RAIN = "01ABCDEF<>/\\{}[]=+*#$%&";
  const RAIN_PX = 14;

  function sizeMatrix() {
    const m = matrixRain;
    if (!m.canvas) return;
    // 1× resolution on purpose: the rain is a faint backdrop, and retina pixels would cost 4× more
    m.w = aboutCard.clientWidth;
    m.h = aboutCard.clientHeight;
    m.canvas.width = m.w;
    m.canvas.height = m.h;
    m.ctx.font = `700 ${RAIN_PX}px "JetBrains Mono", monospace`;
    m.ctx.textBaseline = "top";
    const step = RAIN_PX * 0.75;
    const count = Math.ceil(m.w / step);
    const rows = Math.ceil(m.h / RAIN_PX);
    m.cols = Array.from({ length: count }, (_, i) => ({
      x: i * step,
      y: Math.random() * rows * 1.1 - rows * 0.25,
      speed: 0.25 + Math.random() * 0.55,
      row: -1,
      prev: "",
    }));
  }

  function drawMatrix(now) {
    const m = matrixRain;
    m.raf = requestAnimationFrame(drawMatrix);
    if (now - m.last < (isLite() ? 90 : 45)) return;
    m.last = now;
    const { ctx, w, h } = m;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    const rows = Math.ceil(h / RAIN_PX);
    m.cols.forEach((c) => {
      c.y += c.speed;
      const row = Math.floor(c.y);
      if (row === c.row) return;
      if (c.row >= 0 && c.prev) {
        ctx.fillStyle = "rgba(242, 51, 74, 0.9)";
        ctx.fillText(c.prev, c.x, c.row * RAIN_PX);
      }
      c.row = row;
      if (row > rows + 4) {
        if (Math.random() < 0.08) {
          c.y = -Math.random() * 8;
          c.row = -1;
          c.speed = 0.25 + Math.random() * 0.55;
        }
        return;
      }
      if (row < 0) return;
      c.prev = RAIN[(Math.random() * RAIN.length) | 0];
      ctx.fillStyle = "#ffe8ec";
      ctx.fillText(c.prev, c.x, row * RAIN_PX);
    });
  }

  function syncMatrix() {
    const m = matrixRain;
    if (!m.canvas) return;
    const run = m.visible && !document.hidden && state.page === "about" && !reduceMotion;
    if (run && !m.raf) m.raf = requestAnimationFrame(drawMatrix);
    else if (!run && m.raf) {
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    }
  }

  function setupLogo3d() {
    const holder = $("[data-logo3d]");
    if (!holder || holder.dataset.ready) return;
    holder.dataset.ready = "1";
    const canvas = el("canvas", { class: "mark3d" });
    holder.replaceChildren(canvas);
    const mark = window.MARK3D && window.MARK3D.create(canvas, { lite: isLite(), speed: reduceMotion ? 0 : 0.55 });
    if (mark) {
      holder.classList.add("is-gl");
      let visible = false;
      const sync = () =>
        visible && !document.hidden && state.page === "about" && !reduceMotion ? mark.start() : mark.stop();
      if ("IntersectionObserver" in window)
        new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
          sync();
        }).observe(holder);
      else visible = true;
      document.addEventListener("visibilitychange", sync);
      document.addEventListener("pagechange", sync);
      holder.addEventListener("pointermove", (event) => {
        const r = holder.getBoundingClientRect();
        mark.pointer((event.clientX - r.left) / r.width - 0.5, (event.clientY - r.top) / r.height - 0.5);
      });
      holder.addEventListener("pointerleave", () => mark.pointer(0, 0));
      return;
    }
    if (reduceMotion) {
      holder.replaceChildren(el("img", { class: "about-logo", src: "assets/img/logo-mark.webp", alt: "" }));
      return;
    }
    const layers = isLite() ? 5 : 9;
    const depth = 8;
    const spin = el("div", { class: "logo3d-spin" });
    for (let i = 0; i < layers; i++) {
      const k = i / (layers - 1);
      const face = i === 0 || i === layers - 1;
      spin.append(
        el("img", {
          src: "assets/img/logo-mark.webp",
          alt: "",
          class: face ? "logo3d-face" : "logo3d-edge",
          vars: {
            "--z": `${((0.5 - k) * depth).toFixed(2)}px`,
            "--b": face ? "1" : (0.22 + 0.16 * Math.sin(k * Math.PI)).toFixed(2),
          },
        })
      );
    }
    spin.append(el("span", { class: "logo3d-shine" }));
    holder.replaceChildren(spin);
    holder.classList.add("is-3d");
  }

  function setupMatrix() {
    if (!aboutCard || matrixRain.canvas) return;
    const canvas = el("canvas", { class: "matrix-bg", "aria-hidden": "true" });
    aboutCard.prepend(canvas, el("div", { class: "matrix-fade", "aria-hidden": "true" }));
    matrixRain.canvas = canvas;
    matrixRain.ctx = canvas.getContext("2d");
    sizeMatrix();
    if ("ResizeObserver" in window) new ResizeObserver(sizeMatrix).observe(aboutCard);
    if ("IntersectionObserver" in window)
      new IntersectionObserver((entries) => {
        matrixRain.visible = entries.some((e) => e.isIntersecting);
        syncMatrix();
      }).observe(aboutCard);
    else matrixRain.visible = true;
    document.addEventListener("visibilitychange", syncMatrix);
    document.addEventListener("pagechange", syncMatrix);
    document.addEventListener("perfchange", sizeMatrix);
  }

  function renderFocus() {
    const list = $("[data-focus]");
    list.textContent = "";
    (data.focus || []).forEach((area, i) => {
      const icon =
        window.ICONS && window.ICONS.has("skill", area.icon)
          ? el("pre", { class: "asc focus-icon", "aria-hidden": "true" })
          : null;
      list.append(
        el(
          "li",
          { class: "focus-card term", "data-reveal": true },
          el(
            "div",
            { class: "term-bar", "aria-hidden": "true" },
            el("span", { text: `~/focus/${String(i + 1).padStart(2, "0")}` }),
            el("span", { class: "live", text: "●" })
          ),
          el(
            "div",
            { class: "focus-body" },
            icon && el("div", { class: "focus-art" }, icon),
            el("h4", { class: "focus-title", text: L(area.title) }),
            el(
              "ul",
              { class: "points focus-points" },
              (L(area.items) || []).map((item) => el("li", { text: item }))
            )
          )
        )
      );
      if (icon) window.ICONS.skill(icon, area.icon);
    });
  }

  function renderSkillLevels() {
    const root = $("[data-skill-levels]");
    const groups = data.skillLevels || [];
    root.textContent = "";
    let total = 0;
    groups.forEach((group) => {
      const score = LEVELS[group.level] || 5;
      const names = group.items.map((item) => L(item));
      total += names.length;
      const chips = names.map((name, i) => {
        const chip = el("li", { class: "skill-chip", vars: { "--i": i } }, name);
        chip.addEventListener("pointerenter", () => scramble(chip, name, 380));
        return chip;
      });
      root.append(
        el(
          "div",
          { class: "level-group" },
          el(
            "p",
            { class: "level-head" },
            el("span", { class: "level-name", text: t("skills.levelTitle", { level: t("level." + group.level) }) }),
            el(
              "span",
              { class: "meter-bar", "aria-hidden": "true" },
              "[",
              el("span", { class: "meter-fill", text: "█".repeat(score) }),
              el("span", { class: "meter-empty", text: "░".repeat(10 - score) }),
              "]"
            ),
            el("span", { class: "level-count", text: String(names.length) })
          ),
          el("ul", { class: "skill-chips" }, chips)
        )
      );
    });
    $("[data-skill-count]").textContent = `${total} ${t("skills.total")}`;
  }

  const servicesRoot = $("[data-services]");
  const officeBlock = $("[data-office]");
  const servicePlayers = new Map();

  function buildServiceRow(service, i, page) {
    const num = String(i + 1).padStart(2, "0");
    const text = el(
      "div",
      { class: "service-text" },
      el("span", { class: "service-num", text: num }),
      el("h3", { text: L(service.title) }),
      el("p", { class: "service-desc", text: L(service.desc) }),
      el(
        "ul",
        { class: "points" },
        (L(service.points) || []).map((p) => el("li", { text: p }))
      )
    );
    let art = null;
    if (service.scene && window.SCENES) {
      const pre = el("pre", { class: "scene-pre asc" });
      const player = window.SCENES.createPlayer(pre, service.scene);
      servicePlayers.set(service.id, { player, page });
      const toggle = el("button", { class: "anim-toggle", type: "button" });
      const syncToggle = () => {
        toggle.textContent = `[ ${t(player.paused ? "anim.play" : "anim.pause")} ]`;
        toggle.setAttribute("aria-pressed", String(!player.paused));
      };
      toggle.addEventListener("click", () => {
        player.setPaused(!player.paused);
        syncToggle();
        syncServiceScenes();
      });
      syncToggle();
      art = el(
        "div",
        { class: "service-art" },
        el("div", { class: "term-bar" }, el("span", { text: `$ ./${service.id}.sh` }), toggle),
        el("div", { class: "scene-screen", "aria-hidden": "true" }, pre)
      );
    }
    const row = el(
      "article",
      {
        class: `service term${service.feature && !service.scene ? " service-feature" : ""}${i % 2 ? " is-flipped" : ""}`,
        "data-reveal": true,
        "data-service": service.id,
      },
      el(
        "div",
        { class: "term-bar", "aria-hidden": "true" },
        el("span", { text: `~/${page}/${num}-${service.id}` }),
        el("span", { class: "live", text: "●" })
      ),
      el("div", { class: "service-body" }, art, text)
    );
    if (service.feature === "office" && officeBlock) row.append(officeBlock);
    if (service.feature === "voip" && window.VOIP) row.append(window.VOIP.create());
    if (service.feature === "secure" && window.SECURE) row.append(window.SECURE.create());
    if (service.feature === "audit" && window.AUDIT) row.append(window.AUDIT.create());
    if (service.feature === "pentest" && window.PENTEST) {
      if (window.PENTEST.banner) row.prepend(window.PENTEST.banner());
      if (window.PENTEST.explainer) row.append(window.PENTEST.explainer());
      row.append(window.PENTEST.create());
    }
    return row;
  }

  function renderServiceList(rootNode, page, list) {
    servicePlayers.forEach((entry, id) => {
      if (entry.page !== page) return;
      entry.player.stop();
      servicePlayers.delete(id);
    });
    rootNode.textContent = "";
    list.forEach((service, i) => rootNode.append(buildServiceRow(service, i, page)));
    observeServices();
  }

  function renderServices() {
    if (officeBlock) officeBlock.remove();
    renderServiceList(servicesRoot, "services", data.services || []);
    showService(state.sub, false);
  }

  // ---------- one page per service: #services/<id> ----------
  const servicesPage = $('[data-page="services"]');
  const svcCrumb = $("[data-svc-crumb]");
  const svcOthers = $("[data-svc-others]");
  const svcOthersList = $("[data-svc-others-list]");
  const svcStats = $("[data-services-stats]");
  const svcTitle = servicesPage && $(".title-text", servicesPage);

  function showService(sub, animate = true) {
    if (!servicesPage) return;
    const svc = (data.services || []).find((s) => s.id === sub) || null;
    const changed = (svc ? svc.id : "") !== state.sub;
    state.sub = svc ? svc.id : "";
    servicesPage.classList.toggle("is-single", !!svc);
    $$("[data-service]", servicesRoot).forEach((row) => (row.hidden = !!svc && row.dataset.service !== svc.id));
    $$("[data-svc-extra]", servicesPage).forEach(
      (node) => (node.hidden = !svc || !node.dataset.svcExtra.split(" ").includes(svc.id))
    );
    if (svcStats) svcStats.hidden = !!svc;
    if (svcTitle) {
      const text = svc ? L(svc.title) : t("services.title");
      if (animate && changed && !reduceMotion) scramble(svcTitle, text, 450);
      else svcTitle.textContent = text;
    }
    if (svcCrumb) {
      svcCrumb.hidden = !svc;
      svcCrumb.replaceChildren(
        ...(svc
          ? [el("a", { href: "#services", text: t("services.crumb") }), " / ", el("span", { text: L(svc.title) })]
          : [])
      );
    }
    if (svcOthers) {
      svcOthers.hidden = !svc;
      svcOthersList.replaceChildren(
        ...(svc
          ? (data.services || [])
              .filter((s) => s.id !== svc.id)
              .map((s) => el("a", { class: "sec-tab", href: `#services/${s.id}`, text: L(s.title) }))
          : [])
      );
    }
    if (state.page === "services") {
      if (brandPath) brandPath.textContent = svc ? `~/services/${svc.id}` : "~/services";
      if (animate && changed) window.scrollTo({ top: 0, behavior: "instant" });
      if (changed) {
        syncServiceScenes();
        document.dispatchEvent(new CustomEvent("servicechange", { detail: state.sub }));
      }
    }
    syncSvcMenu();
  }

  // ---------- the "services" menu in the header ----------
  const svcToggle = $("[data-svc-toggle]");
  const svcMenu = $("[data-svc-menu]");

  function renderSvcMenu() {
    if (!svcMenu) return;
    const list = data.services || [];
    svcMenu.replaceChildren(
      el("p", { class: "svc-menu-head", text: `${t("services.title")} · ${list.length}` }),
      el(
        "ul",
        { class: "svc-menu-list" },
        list.map((s, i) =>
          el(
            "li",
            null,
            el(
              "a",
              { href: `#services/${s.id}`, "data-svc-link": s.id },
              el("b", { text: String(i + 1).padStart(2, "0") }),
              el("span", { text: L(s.title) })
            )
          )
        )
      ),
      el("a", { class: "svc-menu-all", href: "#services", text: t("services.all") })
    );
    syncSvcMenu();
  }

  function syncSvcMenu() {
    if (!svcMenu) return;
    $$("[data-svc-link]", svcMenu).forEach((a) => {
      if (state.page === "services" && a.dataset.svcLink === state.sub) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function placeSvcMenu() {
    const header = svcMenu.offsetParent || document.body;
    const box = header.getBoundingClientRect();
    const r = svcToggle.getBoundingClientRect();
    const narrow = window.innerWidth < 700;
    svcMenu.style.top = `${Math.round(r.bottom - box.top + 8)}px`;
    if (narrow) {
      svcMenu.style.left = "12px";
      svcMenu.style.right = "12px";
    } else {
      const width = Math.min(640, window.innerWidth - 24);
      const left = Math.max(12, Math.min(r.left - box.left - 24, window.innerWidth - width - 12));
      svcMenu.style.left = `${Math.round(left)}px`;
      svcMenu.style.right = "auto";
    }
  }

  function setSvcMenu(open, focusFirst = false) {
    if (!svcMenu || !svcToggle) return;
    if (open && !svcMenu.childElementCount) renderSvcMenu();
    svcMenu.hidden = !open;
    svcToggle.setAttribute("aria-expanded", String(open));
    root.classList.toggle("svc-menu-open", open);
    if (open) {
      placeSvcMenu();
      if (focusFirst) {
        const first = $("a", svcMenu);
        if (first) first.focus();
      }
    }
  }

  if (svcToggle && svcMenu) {
    svcToggle.addEventListener("click", (event) => {
      event.preventDefault();
      setSvcMenu(svcMenu.hidden);
    });
    svcToggle.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSvcMenu(true, true);
      }
    });
    svcMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setSvcMenu(false);
    });
    svcMenu.addEventListener("keydown", (event) => {
      const links = $$("a", svcMenu);
      const i = links.indexOf(document.activeElement);
      if (event.key === "Escape") {
        setSvcMenu(false);
        svcToggle.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = links[(i + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length];
        if (next) next.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!svcMenu.hidden && !event.target.closest("[data-svc-menu], [data-svc-toggle]")) setSvcMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !svcMenu.hidden) setSvcMenu(false);
    });
    window.addEventListener("resize", () => !svcMenu.hidden && placeSvcMenu());
    document.addEventListener("langchange", renderSvcMenu);
    renderSvcMenu();
  }

  function renderVoipExtras() {
    const voip = data.voip || {};
    const table = $("[data-voip-compare]");
    if (table && voip.compare) {
      const cols = L(voip.compare.cols) || [];
      const head = el(
        "thead",
        null,
        el(
          "tr",
          null,
          el("th", { scope: "col" }),
          ...cols.map((c, i) => el("th", { scope: "col", class: `col-${i}`, text: c }))
        )
      );
      const body = el(
        "tbody",
        null,
        (L(voip.compare.rows) || []).map(([label, ...cells]) =>
          el(
            "tr",
            null,
            el("th", { scope: "row", text: label }),
            ...cells.map((c, i) => el("td", { class: `col-${i}`, text: c }))
          )
        )
      );
      table.replaceChildren(head, body);
    }
    const stack = $("[data-voip-stack]");
    if (stack)
      stack.replaceChildren(
        ...(voip.stack || []).map((name, i) => el("li", { class: "skill-chip", vars: { "--i": i } }, name))
      );
  }

  const visibleServices = new Set();
  let servicesObserver = null;
  function observeServices() {
    if (!("IntersectionObserver" in window)) return;
    if (servicesObserver) servicesObserver.disconnect();
    visibleServices.clear();
    servicesObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = entry.target.dataset.service;
        if (entry.isIntersecting) visibleServices.add(id);
        else visibleServices.delete(id);
      });
      syncServiceScenes();
    });
    $$("[data-service]").forEach((node) => servicesObserver.observe(node));
  }
  function syncServiceScenes() {
    servicePlayers.forEach(({ player, page }, id) => {
      if (visibleServices.has(id) && !document.hidden && state.page === page) player.start();
      else player.stop();
    });
  }
  document.addEventListener("visibilitychange", syncServiceScenes);

  const tabsRoot = $("[data-tabs]");
  const panelsRoot = $("[data-panels]");
  let tabs = [];
  let panels = [];
  const players = new Map();
  let panelsVisible = false;

  function buildPanel(skill) {
    const title = L(skill.title);
    const score = LEVELS[skill.level] || 5;
    const lines = skill.snippet ? skill.snippet.split("\n").length : 1;
    const scenePre = el("pre", { class: "scene-pre asc" });
    const player = window.SCENES ? window.SCENES.createPlayer(scenePre, skill.id) : null;
    const toggle = el("button", { class: "anim-toggle", type: "button" });
    const syncToggle = () => {
      if (!player) return;
      toggle.textContent = `[ ${t(player.paused ? "anim.play" : "anim.pause")} ]`;
      toggle.setAttribute("aria-pressed", String(!player.paused));
    };
    toggle.addEventListener("click", () => {
      if (!player) return;
      player.setPaused(!player.paused);
      syncToggle();
      syncScenes();
    });
    syncToggle();

    const panel = el(
      "div",
      {
        class: "panel term",
        role: "tabpanel",
        id: `panel-${skill.id}`,
        "aria-labelledby": `tab-${skill.id}`,
        tabindex: "0",
        hidden: true,
        "data-score": score,
        vars: { "--lines": lines },
      },
      el(
        "div",
        { class: "term-bar", "aria-hidden": "true" },
        el("span", { text: `~/skills/${skill.id}` }),
        el("span", { text: "─ □ ×" })
      ),
      el(
        "div",
        { class: "panel-inner" },
        el(
          "div",
          { class: "panel-head" },
          el(
            "div",
            { class: "panel-title" },
            el("h3", { text: title, "aria-label": title }),
            skill.summary && el("p", { class: "panel-summary", text: L(skill.summary) })
          ),
          skill.level &&
            el(
              "span",
              { class: "meter", "aria-label": `${t("skills.level")}: ${t("level." + skill.level)}` },
              el(
                "span",
                { class: "meter-bar", "aria-hidden": "true" },
                "[",
                el("span", { class: "meter-fill", text: "█".repeat(score) }),
                el("span", { class: "meter-empty", text: "░".repeat(10 - score) }),
                "]"
              ),
              el("span", { class: "meter-label", text: t("level." + skill.level) })
            )
        ),
        el(
          "div",
          { class: "panel-body" },
          el(
            "div",
            { class: "panel-points" },
            el("h4", { text: t("skills.canDo") }),
            el(
              "ul",
              { class: "points" },
              (L(skill.points) || []).map((p) => el("li", { text: p }))
            )
          ),
          el(
            "div",
            { class: "scene term" },
            el("div", { class: "term-bar" }, el("span", { text: `$ ./demo --${skill.id}` }), player && toggle),
            el("div", { class: "scene-screen", "aria-hidden": "true" }, scenePre)
          ),
          skill.snippet &&
            el(
              "div",
              { class: "snippet" },
              el("h4", { text: `$ cat ${skill.file || "example.txt"}` }),
              el("pre", null, el("code", { text: skill.snippet }))
            )
        )
      )
    );
    if (player) players.set(skill.id, player);
    return panel;
  }

  function renderSkills() {
    players.forEach((p) => p.stop());
    players.clear();
    tabsRoot.textContent = "";
    panelsRoot.textContent = "";
    tabsRoot.setAttribute("aria-label", t("skills.title"));
    tabs = [];
    [
      ["admin", "skills.admin"],
      ["web", "skills.web"],
    ].forEach(([group, key]) => {
      const items = skills
        .filter((s) => (s.group || "web") === group)
        .sort((a, b) => (LEVELS[b.level] || 5) - (LEVELS[a.level] || 5));
      if (!items.length) return;
      const row = el(
        "div",
        { class: "tab-group", role: "presentation" },
        el("span", { class: "tab-group-label", text: t(key), "aria-hidden": "true" })
      );
      items.forEach((skill) => {
        const score = LEVELS[skill.level] || 5;
        const icon =
          window.ICONS && window.ICONS.has("skill", skill.id)
            ? el("pre", { class: "asc skill-icon", "aria-hidden": "true" })
            : null;
        const tab = el(
          "button",
          {
            class: "tab skill-tile",
            type: "button",
            role: "tab",
            id: `tab-${skill.id}`,
            "aria-controls": `panel-${skill.id}`,
            "aria-selected": "false",
            tabindex: "-1",
            "data-skill": skill.id,
            onclick: () => {
              SOUND.tick();
              selectSkill(skill.id, { animate: true });
            },
          },
          icon,
          el("span", { class: "tile-title", text: L(skill.title) }),
          el(
            "span",
            { class: "tile-meter", "aria-hidden": "true" },
            el("span", { class: "meter-fill", text: "█".repeat(score) }),
            el("span", { class: "meter-empty", text: "░".repeat(10 - score) })
          )
        );
        if (icon) window.ICONS.skill(icon, skill.id);
        tabs.push(tab);
        row.append(tab);
      });
      tabsRoot.append(row);
    });
    panels = tabs.map((tab) => buildPanel(skillById.get(tab.dataset.skill)));
    panelsRoot.append(...panels);
    if (state.skill) selectSkill(state.skill);
  }

  function animateMeter(panel) {
    const fill = $(".meter-fill", panel);
    const empty = $(".meter-empty", panel);
    if (!fill || reduceMotion) return;
    const score = Number(panel.dataset.score);
    let n = 0;
    (function step() {
      fill.textContent = "█".repeat(n);
      empty.textContent = "░".repeat(10 - n);
      if (n++ < score) setTimeout(step, 45);
    })();
  }

  function animatePanel(panel) {
    if (reduceMotion || !panel) return;
    panel.classList.remove("is-drawing");
    void panel.offsetWidth;
    panel.classList.add("is-drawing");
    const title = $("h3", panel);
    scramble(title, title.getAttribute("aria-label"), 450);
    animateMeter(panel);
  }

  function syncScenes() {
    players.forEach((player, id) => {
      if (id === state.skill && panelsVisible && !document.hidden) player.start();
      else player.stop();
    });
  }

  function selectSkill(id, { focus = false, animate = false } = {}) {
    if (!skillById.has(id)) return;
    state.skill = id;
    tabs.forEach((tab, i) => {
      const active = tab.dataset.skill === id;
      const wasActive = !panels[i].hidden;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
      if (active && focus) tab.focus();
      if (active && animate && !wasActive) animatePanel(panels[i]);
    });
    syncScenes();
  }

  tabsRoot.addEventListener("keydown", (event) => {
    const current = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const last = tabs.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    SOUND.tick();
    selectSkill(tabs[next].dataset.skill, { focus: true, animate: true });
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      panelsVisible = entries[entries.length - 1].isIntersecting;
      syncScenes();
    }).observe(panelsRoot);
  }
  document.addEventListener("visibilitychange", syncScenes);

  function renderExperience() {
    const section = $("[data-exp-section]");
    if (section) {
      section.hidden = !experience.length && !certs.length;
      $(".log", section).hidden = !experience.length;
      $(".certs", section).hidden = !certs.length;
    }
    const list = $("[data-experience]");
    list.textContent = "";
    experience.forEach((job) =>
      list.append(
        el(
          "li",
          { class: "log-entry" },
          el("span", { class: "log-time", text: `[${L(job.period)}]` }),
          el(
            "div",
            { class: "log-body" },
            el(
              "p",
              { class: "log-head" },
              el("span", { class: "log-company", text: L(job.company) }),
              el("span", { class: "dim", text: " · " }),
              el("span", { class: "log-role", text: L(job.role) })
            ),
            el(
              "ul",
              { class: "log-points" },
              (L(job.points) || []).map((p) => el("li", { text: p }))
            )
          )
        )
      )
    );
    const certList = $("[data-certs]");
    certList.textContent = "";
    certs.forEach((c) =>
      certList.append(
        el(
          "li",
          null,
          el("span", { class: "cert-year", text: `[${c.year}]` }),
          " ",
          el("span", { class: "cert-name", text: L(c.name) }),
          el("span", { class: "cert-issuer", text: " — " + L(c.issuer) })
        )
      )
    );
  }

  function renderContacts() {
    const list = $("[data-contacts]");
    list.textContent = "";
    contacts.forEach((c) => {
      const external = c.href.startsWith("http");
      const art =
        window.ICONS && window.ICONS.has("contact", c.label)
          ? el("pre", { class: "asc contact-icon", "aria-hidden": "true" })
          : null;
      list.append(
        el(
          "li",
          { class: "contact-card term", "data-reveal": true },
          el(
            "div",
            { class: "term-bar", "aria-hidden": "true" },
            el("span", { text: `~/contacts/${c.label}` }),
            el("span", { class: "live", text: "●" })
          ),
          el(
            "a",
            { class: "contact", href: c.href, target: external ? "_blank" : null, rel: external ? "noopener" : null },
            art && el("div", { class: "contact-art" }, art),
            el("span", { class: "contact-key", text: c.label }),
            el("span", { class: "contact-value", text: c.value })
          )
        )
      );
      if (art) window.ICONS.contact(art, c.label);
    });
    renderContactExtra();
  }

  let clockTimer = 0;

  function tashkentNow() {
    const card = data.card || {};
    const tz = (card.hours && card.hours.tz) || "Asia/Tashkent";
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .reduce((o, x) => ((o[x.type] = x.value), o), {});
    return { h: Number(parts.hour), m: parts.minute, text: `${parts.hour}:${parts.minute}` };
  }

  function vcard() {
    const card = data.card || {};
    const en = (profile.name && profile.name.en) || L(profile.name);
    const [first, ...rest] = en.split(" ");
    // a one-word name (a nickname) goes into the given-name field of the vCard
    const line = (v) => String(v).replace(/[,;\\]/g, (c) => "\\" + c);
    const email = contacts.find((c) => c.label === "email");
    const social = contacts.filter((c) => c.href.startsWith("http"));
    return [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${line(rest.join(" "))};${line(first)};;;`,
      `FN:${line(L(profile.name))}`,
      `TITLE:${line(L(profile.role))}`,
      email ? `EMAIL;TYPE=INTERNET:${email.value}` : "",
      `URL:${card.url || location.href.split("#")[0]}`,
      ...social.map((c) => `X-SOCIALPROFILE;TYPE=${c.label}:${c.href}`),
      `NOTE:${line((profile.tags && L(profile.tags).join(" · ")) || "")}`,
      "END:VCARD",
    ]
      .filter(Boolean)
      .join("\r\n");
  }

  function qrSvg(rows) {
    const n = rows.length;
    const pad = 3;
    const size = n + pad * 2;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", t("contact.qr"));
    const bg = document.createElementNS(svg.namespaceURI, "rect");
    bg.setAttribute("width", size);
    bg.setAttribute("height", size);
    bg.setAttribute("fill", "#f4f4f6");
    let d = "";
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === "1") d += `M${x + pad} ${y + pad}h1v1h-1z`;
    });
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "#050506");
    svg.append(bg, path);
    return svg;
  }

  function renderContactExtra() {
    const root = $("[data-contact-extra]");
    if (!root) return;
    const card = data.card || {};
    const hours = card.hours || { from: 9, to: 22 };
    const pad2 = (n) => String(n).padStart(2, "0");
    const dot = el("span", { class: "status-dot" });
    const state = el("span", { class: "status-state" });
    const reply = el("p", { class: "status-reply" });
    const clock = el("span", { class: "status-clock" });
    const update = () => {
      const now = tashkentNow();
      const on = now.h >= hours.from && now.h < hours.to;
      dot.classList.toggle("is-on", on);
      state.textContent = t(on ? "contact.statusOn" : "contact.statusOff");
      reply.textContent = t(on ? "contact.replyOn" : "contact.replyOff");
      clock.textContent = now.text;
    };
    const save = el("button", { class: "cta-btn is-primary", type: "button", text: t("contact.vcard") });
    save.addEventListener("click", () => {
      const a = el("a", {
        href: URL.createObjectURL(new Blob([vcard()], { type: "text/vcard;charset=utf-8" })),
        download: `${profile.handle || "contact"}.vcf`,
      });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    const status = el(
      "div",
      { class: "term status-card", "data-reveal": true },
      el(
        "div",
        { class: "term-bar", "aria-hidden": "true" },
        el("span", { text: "~/status" }),
        el("span", { class: "live", text: "● live" })
      ),
      el(
        "div",
        { class: "status-body" },
        el("p", { class: "status-line" }, dot, state),
        reply,
        el(
          "p",
          { class: "status-time" },
          el("span", { text: t("contact.time") }),
          clock,
          el("span", {
            class: "status-hours",
            text: t("contact.hours", { from: pad2(hours.from), to: pad2(hours.to) }),
          })
        ),
        save
      )
    );
    const qr = el(
      "div",
      { class: "term qr-card", "data-reveal": true },
      el(
        "div",
        { class: "term-bar", "aria-hidden": "true" },
        el("span", { text: "~/qr/visit-card" }),
        el("span", { text: "scan me" })
      ),
      el(
        "div",
        { class: "qr-body" },
        el("div", { class: "qr-code" }, card.qr ? qrSvg(card.qr) : null),
        el("p", { class: "qr-note", text: t("contact.qr") })
      )
    );
    root.replaceChildren(status, qr);
    update();
    clearInterval(clockTimer);
    clockTimer = setInterval(() => state.isConnected && root.isConnected && update(), 30000);
  }

  const navLinks = $$(".nav a");
  const brandPath = $("[data-brand-path]");

  function enterAnimations(page) {
    $$("[data-reveal]", page).forEach((node, i) => {
      node.classList.remove("in");
      void node.offsetWidth;
      node.style.setProperty("--delay", `${Math.min(i, 10) * 60}ms`);
      node.classList.add("in");
    });
    const title = $(".title-text", page);
    if (title) scramble(title, title.textContent, 600);
    if (page.dataset.page === "about") {
      animatePanel(panels.find((p) => !p.hidden));
      countUp(page);
    }
    if (page.dataset.page === "services") countUp(page);
  }

  let lastPointer = null;
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.target.closest && event.target.closest('a[href^="#"]'))
        lastPointer = { x: event.clientX, y: event.clientY };
    },
    { passive: true }
  );

  function showPage(target, { animate: withAnimation = true } = {}) {
    const r = route(target) || { page: "home", sub: "" };
    const id = r.page;
    // old addresses (#voip, #telephony, #office…) become the canonical #services/<id>
    const canonical = r.sub ? `${r.page}/${r.sub}` : r.page;
    if (location.hash && location.hash.slice(1) !== canonical && route(location.hash.slice(1)))
      history.replaceState(null, "", `#${canonical}`);
    if (id === state.page) {
      if (id === "services") showService(r.sub);
      return;
    }
    state.nextSub = r.sub;
    if (withAnimation && state.page && window.TRANSITION && !reduceMotion) {
      const origin = lastPointer || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      lastPointer = null;
      SOUND.tick();
      document.dispatchEvent(new CustomEvent("pageleave", { detail: { from: state.page, to: id } }));
      window.TRANSITION.run(origin, id, () => applyPage(id, true));
      return;
    }
    applyPage(id, withAnimation);
  }

  function applyPage(id, withAnimation) {
    if (id === state.page) return;
    ensurePage(id);
    if (id === "services") showService(state.nextSub, false);
    const next = $(`[data-page="${id}"]`);
    $$("main [data-page]").forEach((page) => (page.hidden = page !== next));
    state.page = id;
    root.dataset.view = id;
    window.scrollTo({ top: 0, behavior: "instant" });
    navLinks.forEach((a) => {
      if (a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    // on phones the menu is a scrolling strip: bring the current item into view inside it
    const current = navLinks.find((a) => a.getAttribute("href") === `#${id}`);
    const strip = current && current.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth + 1) {
      const left = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
      strip.scrollTo({ left: Math.max(0, left), behavior: withAnimation ? "smooth" : "instant" });
    }
    if (brandPath)
      brandPath.textContent =
        id === "home" ? "~" : id === "services" && state.sub ? `~/services/${state.sub}` : `~/${id}`;
    syncSvcMenu();
    if (window.BG) window.BG.setScene(id === "home" ? "home" : "page");

    if (id === "home") {
      if (logo && withAnimation) logo.decode(1000);
      if (heroShown && withAnimation) playHeroText();
    } else if (withAnimation && !reduceMotion) {
      enterAnimations(next);
    }
    if (withAnimation && !reduceMotion) {
      next.classList.remove("page-enter");
      void next.offsetWidth;
      next.classList.add("page-enter");
    }
    syncServiceScenes();
    document.dispatchEvent(new CustomEvent("pagechange", { detail: id }));
  }

  function goTo(id) {
    const target = id === "top" ? "home" : route(id) ? id : "home";
    if (`#${target}` === location.hash) showPage(target);
    else location.hash = target;
  }

  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (id === "" || route(id)) showPage(id || "home");
  });

  const KONAMI = [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "b",
    "a",
  ];
  let konami = 0;
  document.addEventListener("keydown", (event) => {
    if (event.target.closest && event.target.closest("input, textarea")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    konami = key === KONAMI[konami] ? konami + 1 : key === KONAMI[0] ? 1 : 0;
    if (konami === KONAMI.length) {
      konami = 0;
      toggleMatrix();
    }
  });

  const PAGE_RENDER = {
    services: [renderServicesStats, renderServices, renderVoipExtras],
    about: [setupMatrix, setupLogo3d, renderFocus, renderSkillLevels, renderSkills, renderExperience],
    contact: [renderContacts],
  };
  const rendered = new Set();

  function ensurePage(id) {
    if (rendered.has(id)) return;
    rendered.add(id);
    (PAGE_RENDER[id] || []).forEach((render) => render());
  }

  function renderAll() {
    renderProfile();
    renderHero();
    rendered.forEach((id) => (PAGE_RENDER[id] || []).forEach((render) => render()));
    syncControls();
  }
  renderAll();

  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  setTimeout(
    () => ["services", "about", "contact"].forEach((id, i) => setTimeout(() => idle(() => ensurePage(id)), i * 800)),
    6000
  );
  document.addEventListener("langchange", () => {
    renderAll();
    if (window.ICONS) window.ICONS.prune();
    toast(I18N.lang.toUpperCase());
  });

  const perfBtn = $("[data-perf-toggle]");
  const isLite = () => root.dataset.perf === "lite";

  function syncPerf() {
    if (!perfBtn) return;
    perfBtn.textContent = `[ ${t(isLite() ? "perf.lite" : "perf.full")} ]`;
    perfBtn.setAttribute("aria-pressed", String(isLite()));
  }

  function setPerf(mode, auto) {
    if (root.dataset.perf === mode) return;
    root.dataset.perf = mode;
    try {
      if (auto) localStorage.setItem("perfAuto", JSON.stringify({ mode, until: Date.now() + 14 * 864e5 }));
      else {
        localStorage.setItem("perfMode", mode);
        localStorage.removeItem("perfAuto");
      }
    } catch (e) {}
    if (!auto) root.dataset.perfLocked = "1";
    syncPerf();
    document.dispatchEvent(new CustomEvent("perfchange", { detail: mode }));
    toast(t(mode === "full" ? "perf.fullOn" : auto ? "perf.autoLite" : "perf.liteOn"));
  }

  function watchFrames() {
    if (reduceMotion || isLite() || root.dataset.perfLocked) return;
    let start = 0;
    let prev = 0;
    let frames = 0;
    let slow = 0;
    let bad = 0;
    let windows = 0;
    const tick = (now) => {
      if (isLite() || root.dataset.perfLocked) return;
      if (document.hidden || (window.TRANSITION && window.TRANSITION.busy)) {
        start = 0;
        requestAnimationFrame(tick);
        return;
      }
      if (!start) {
        start = prev = now;
        frames = slow = 0;
      } else {
        if (now - prev > 34) slow++;
        prev = now;
        frames++;
      }
      if (now - start >= 2000) {
        const fps = (frames * 1000) / (now - start);
        bad = fps < 50 || slow > frames * 0.15 ? bad + 1 : 0;
        start = 0;
        windows++;
        if (bad >= 2) return setPerf("lite", true);
        if (windows > 60 && !bad) return;
      }
      requestAnimationFrame(tick);
    };
    setTimeout(() => requestAnimationFrame(tick), 1500);
  }

  if (perfBtn) perfBtn.addEventListener("click", () => setPerf(isLite() ? "full" : "lite"));
  document.addEventListener("langchange", syncPerf);
  syncPerf();
  watchFrames();

  const brandImg = $(".brand img");
  const flashEl = document.createElement("div");
  flashEl.className = "beat-flash";
  flashEl.setAttribute("aria-hidden", "true");
  document.body.append(flashEl);
  const kicks = new WeakMap();
  const lights = new WeakMap();

  function play(store, node, frames, options) {
    if (!node || !node.animate) return;
    const prev = store.get(node);
    if (prev) prev.cancel();
    store.set(node, node.animate(frames, options));
  }

  function shakeFrames(power, px, deg, punch) {
    const rest = "translate(0px, 0px) rotate(0deg) scale(1)";
    const frames = [{ transform: rest, offset: 0 }];
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const k = Math.pow(1 - i / steps, 1.5) * power;
      const x = (Math.random() * 2 - 1) * px * k;
      const y = (Math.random() * 2 - 1) * px * 0.55 * k;
      const r = (Math.random() * 2 - 1) * deg * k;
      frames.push({
        transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(1 + punch * k).toFixed(3)})`,
        offset: 0.06 + (i / steps) * 0.7,
      });
    }
    frames.push({ transform: rest, offset: 1 });
    return frames;
  }

  function beat({ strength, ms, strong, power }) {
    if (document.hidden || reduceMotion) return;
    const home = state.page === "home";
    const full = !isLite();
    if (home && logo) {
      logo.glitch(strength, ms);
      play(kicks, logoBox, shakeFrames(strong ? 1 : 0.45 + power * 0.3, 16, 2.6, 0.085), {
        duration: strong ? 360 : 220,
        easing: "linear",
      });
      if (strong && full)
        play(
          lights,
          logoBox,
          [
            {
              filter:
                "brightness(2.1) drop-shadow(0 0 26px rgba(255, 90, 110, 0.95)) drop-shadow(-7px 0 0 rgba(242, 51, 74, 0.9)) drop-shadow(7px 0 0 rgba(90, 210, 255, 0.65))",
            },
            {
              filter:
                "brightness(1) drop-shadow(0 0 0 rgba(255, 90, 110, 0)) drop-shadow(0 0 0 rgba(242, 51, 74, 0)) drop-shadow(0 0 0 rgba(90, 210, 255, 0))",
            },
          ],
          { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" }
        );
    } else if (window.BG && window.BG.glitch) window.BG.glitch(strength, ms);
    play(kicks, brandImg, shakeFrames(strong ? 1 : 0.5, 3, 8, 0.22), { duration: 300, easing: "linear" });
    if (window.BG && window.BG.flash) window.BG.flash(strong ? 1 : 0.25 + power * 0.25);
    if (strong && full) {
      let x = "78%";
      let y = "18%";
      if (home) {
        const r = logoBox.getBoundingClientRect();
        x = `${Math.round(r.left + r.width / 2)}px`;
        y = `${Math.round(r.top + r.height / 2)}px`;
      }
      flashEl.style.setProperty("--fx", x);
      flashEl.style.setProperty("--fy", y);
      play(lights, flashEl, [{ opacity: Math.min(1, 0.55 + power * 0.45) }, { opacity: 0 }], {
        duration: 460,
        easing: "cubic-bezier(0.1, 0.7, 0.3, 1)",
      });
    }
  }

  window.APP = {
    beat,
    logoGlitch(strength, ms) {
      if (logo && state.page === "home" && !document.hidden) logo.glitch(strength, ms);
    },
    selectSkill(id) {
      goTo("about");
      selectSkill(id, { animate: true });
    },
    goTo,
    toast,
    toggleMatrix,
    home() {
      goTo("home");
      if (logo && state.page === "home") logo.decode(1200);
    },
  };

  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    let pending = null;
    let frame = 0;
    document.addEventListener(
      "pointermove",
      (event) => {
        pending = event;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (isLite()) return;
          const card = pending.target.closest && pending.target.closest(".term, .skill-tile");
          if (!card) return;
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${(((pending.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
          card.style.setProperty("--my", `${(((pending.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
        });
      },
      { passive: true }
    );
  }

  let markCanvas = $("[data-home-mark]");
  let introMark = null;

  function startIntroMark() {
    if (!markCanvas || reduceMotion) return;
    markCanvas.classList.add("is-on");
    introMark = window.MARK3D
      ? window.MARK3D.create(markCanvas, { lite: isLite(), speed: 1.1, swing: 0.52, entry: true })
      : null;
    if (!introMark) {
      // no hardware WebGL: a light CSS version of the logo instead of the 3D mesh
      const img = el("img", { class: "home-mark is-on is-flat", src: "assets/img/logo-mark.webp", alt: "" });
      markCanvas.replaceWith(img);
      markCanvas = img;
      introMark = { start() {}, stop() {}, dispose() {} };
    }
    introMark.start();
    setTimeout(() => markCanvas.classList.add("is-shown"), 500);
  }

  function introHit() {
    if (heroShown || state.page !== "home") return;
    beat({ strength: 3, ms: 460, strong: true, power: 1 });
    if (window.BG && window.BG.glitch) window.BG.glitch(2.6, 420);
    if (markCanvas && markCanvas.animate)
      markCanvas.animate(shakeFrames(1, 18, 4, 0.08), { duration: 400, easing: "linear" });
  }

  function dropIntroMark() {
    if (!introMark) return;
    const mark = introMark;
    introMark = null;
    const target = $(".brand img");
    const from = markCanvas.getBoundingClientRect();
    if (!target || !from.width || !markCanvas.animate || reduceMotion) {
      mark.dispose();
      markCanvas.remove();
      return;
    }
    const to = target.getBoundingClientRect();
    Object.assign(markCanvas.style, {
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
    });
    markCanvas.classList.add("is-flying");
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const scale = Math.max(0.05, to.height / (from.height * 0.62));
    markCanvas.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) scale(${(1 + scale) / 2})`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 },
      ],
      { duration: 1100, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }
    ).onfinish = () => {
      mark.dispose();
      markCanvas.remove();
      target.animate(
        [
          { filter: "drop-shadow(0 0 0 transparent) brightness(1)" },
          { filter: "drop-shadow(0 0 14px rgba(242, 51, 74, 0.95)) brightness(1.8)" },
          { filter: "drop-shadow(0 0 6px rgba(255, 255, 255, 0.25)) brightness(1)" },
        ],
        { duration: 700, easing: "ease-out" }
      );
    };
  }

  document.addEventListener("pagechange", (event) => event.detail !== "home" && dropIntroMark());

  const startId = location.hash.slice(1);
  showPage(route(startId) ? startId : "home", { animate: false });
  if (state.page === "home" && logo && !reduceMotion) {
    // eclipse → the flower blooms → the wordmark appears → one hard glitch hit → hero
    root.classList.add("intro-lock");
    window.scrollTo(0, 0);
    logo.clear();
    if (window.BG && window.BG.eclipse) window.BG.eclipse(1900);
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    wait(650)
      .then(() => {
        if (logoBox.animate)
          logoBox.animate(
            [
              { transform: "scale(0.84) rotate(-9deg)", opacity: 0.5 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 1500, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
          );
        return logo.bloom(1500);
      })
      .then(() => wait(introMark ? 1100 : 500))
      .then(() => {
        introHit();
        return wait(380);
      })
      .then(() => showHero());
    setTimeout(startIntroMark, 1250);
  } else {
    showHero({ animate: false });
  }
})();
