/**
 * Portfolio JavaScript
 * Theme toggle, navigation, scroll reveal, system filters,
 * hero terminal playback and impact counters.
 */

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

// Theme: dark by default, user choice persisted.
const ThemeManager = {
  init() {
    const btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        /* storage unavailable */
      }
    });
  },
};

// Navigation: scrolled state, mobile menu, smooth anchor scroll, scroll-spy.
const NavManager = {
  init() {
    this.navbar = document.querySelector(".navbar");
    this.links = Array.from(document.querySelectorAll(".nav-links a"));
    this.sections = this.links
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    this.bindMobileMenu();
    this.bindSmoothScroll();

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          this.onScroll();
          ticking = false;
        });
      },
      { passive: true },
    );
    this.onScroll();
  },

  onScroll() {
    this.navbar?.classList.toggle("scrolled", window.scrollY > 20);

    const y = window.scrollY + 120;
    let current = "";
    this.sections.forEach((section) => {
      if (section.offsetTop <= y) current = section.id;
    });
    this.links.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${current}`);
    });
  },

  bindMobileMenu() {
    const btn = document.querySelector(".mobile-menu-btn");
    const menu = document.querySelector(".nav-links");
    if (!btn || !menu) return;

    const close = () => {
      menu.classList.remove("active");
      btn.classList.remove("active");
      btn.setAttribute("aria-expanded", "false");
    };

    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = menu.classList.toggle("active");
      btn.classList.toggle("active", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  },

  bindSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        const target = href === "#" ? null : document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    });
  },
};

// Reveal-on-scroll.
const ScrollReveal = {
  init() {
    const elements = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("active"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    elements.forEach((el) => observer.observe(el));
  },
};

// System filters: items carry data-cat; groups hide when empty.
const SystemFilter = {
  init() {
    this.buttons = document.querySelectorAll(".filter-btn");
    this.items = document.querySelectorAll("#systems [data-cat]");
    this.groups = document.querySelectorAll("#systems .sys-group");
    if (!this.buttons.length) return;

    this.buttons.forEach((btn) => {
      const filter = btn.dataset.filter;
      const count =
        filter === "all"
          ? document.querySelectorAll("#systems article[data-cat]").length
          : filter === "client"
            ? document.querySelectorAll("#systems tbody tr").length
            : document.querySelectorAll(`#systems article[data-cat="${filter}"]`).length;
      const badge = document.createElement("span");
      badge.className = "count";
      badge.textContent = count;
      btn.appendChild(badge);

      btn.setAttribute("aria-pressed", btn.classList.contains("active") ? "true" : "false");
      btn.addEventListener("click", () => this.apply(btn));
    });
  },

  apply(activeBtn) {
    const filter = activeBtn.dataset.filter;
    this.buttons.forEach((b) => {
      const on = b === activeBtn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });

    this.items.forEach((item) => {
      const show = filter === "all" || item.dataset.cat === filter;
      item.classList.toggle("is-hidden", !show);
      if (show) item.classList.add("active"); // ensure revealed
    });

    this.groups.forEach((group) => {
      if (group.hasAttribute("data-cat")) return; // self-filtered above
      const visible = group.querySelector("[data-cat]:not(.is-hidden)");
      group.classList.toggle("is-hidden", !visible);
    });
  },
};

// Hero terminal: replays the static lines, typing the commands.
const Terminal = {
  init() {
    const body = document.getElementById("terminal");
    if (!body || prefersReducedMotion) return;

    const lines = Array.from(body.querySelectorAll(".line"));
    const plan = lines.map((line) => {
      const cmd = line.querySelector(".t-cmd");
      return { line, cmd, text: cmd ? cmd.textContent : "" };
    });

    plan.forEach(({ line, cmd }) => {
      line.style.display = "none";
      if (cmd) cmd.textContent = "";
    });

    const cursor = document.createElement("span");
    cursor.className = "t-cursor";

    let i = 0;
    const next = () => {
      if (i >= plan.length) return;
      const { line, cmd, text } = plan[i++];
      line.style.display = "";

      if (!cmd) {
        setTimeout(next, line.classList.contains("last") ? 0 : 70);
        return;
      }

      cmd.after(cursor);
      let c = 0;
      const type = () => {
        cmd.textContent = text.slice(0, ++c);
        if (c < text.length) {
          setTimeout(type, 38 + Math.random() * 40);
        } else {
          setTimeout(() => {
            cursor.remove();
            next();
          }, 320);
        }
      };
      setTimeout(type, 350);
    };

    // Start once the terminal is on screen.
    const start = () => setTimeout(next, 400);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      });
      io.observe(body);
    } else {
      start();
    }
  },
};

// Impact counters.
const CounterAnimation = {
  init() {
    const counters = document.querySelectorAll(".counter");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.animate(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 },
    );
    counters.forEach((el) => observer.observe(el));
  },

  animate(el) {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || "";
    const duration = 1400;
    const start = performance.now();
    const format = (n) => n.toLocaleString("en-US") + suffix;

    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};

document.addEventListener("DOMContentLoaded", () => {
  ThemeManager.init();
  NavManager.init();
  ScrollReveal.init();
  SystemFilter.init();
  Terminal.init();
  CounterAnimation.init();

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
