const header = document.querySelector(".header");
const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".nav");

const onScroll = () => {
  header.classList.toggle("is-stuck", window.scrollY > 12);
};

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  });
});

const tabs = [...document.querySelectorAll("[data-tab]")];
const panels = [...document.querySelectorAll("[data-panel]")];

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const id = tab.getAttribute("aria-controls");
    tabs.forEach((item) => item.setAttribute("aria-selected", "false"));
    panels.forEach((panel) => {
      panel.hidden = panel.id !== id;
    });
    tab.setAttribute("aria-selected", "true");
  });
});

const form = document.querySelector("#ask-form");
const ok = document.querySelector("#ask-ok");
const error = document.querySelector("#ask-error");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const message = String(data.get("message") || "").trim();
  const consent = data.get("consent");

  if (!name || !email.includes("@") || message.length < 8 || !consent) {
    error.classList.remove("hidden");
    return;
  }

  error.classList.add("hidden");
  localStorage.setItem(
    "academy-question",
    JSON.stringify({ name, email, message, at: new Date().toISOString() })
  );
  form.classList.add("hidden");
  ok.classList.remove("hidden");
  ok.querySelector("strong").textContent = name;
});

const motionOk = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const plural = (n, one, few, many) => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
};

const deadline = new Date("2027-02-08T18:00:00+02:00").getTime();
const countRoot = document.querySelector(".count");

const paintCount = () => {
  const left = deadline - Date.now();
  const parts = countRoot.querySelectorAll("[data-part]");
  if (left <= 0) {
    countRoot.querySelector(".count-label").textContent = "Курс уже стартував";
    parts.forEach((node) => {
      node.textContent = "00";
    });
    return;
  }
  const total = Math.floor(left / 1000);
  const values = {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
  const labels = {
    days: plural(values.days, "день", "дні", "днів"),
    hours: plural(values.hours, "година", "години", "годин"),
    minutes: plural(values.minutes, "хвилина", "хвилини", "хвилин"),
    seconds: plural(values.seconds, "секунда", "секунди", "секунд"),
  };
  parts.forEach((node) => {
    const key = node.dataset.part;
    const next = String(values[key]).padStart(2, "0");
    if (node.textContent !== next) {
      node.textContent = next;
      if (motionOk) {
        node.classList.remove("is-tick");
        void node.offsetWidth;
        node.classList.add("is-tick");
      }
    }
    countRoot.querySelector(`[data-label="${key}"]`).textContent = labels[key];
  });
  if (values.seconds === 0) {
    countRoot.querySelector("[data-count-text]").textContent =
      `До старту ${values.days} ${labels.days}, ${values.hours} ${labels.hours}, ${values.minutes} ${labels.minutes}`;
  }
};

if (countRoot) {
  paintCount();
  setInterval(paintCount, 1000);
}

const setDetails = (details, open) => {
  const fold = details.querySelector(".fold");
  const inner = fold.querySelector(".fold-inner");
  fold.style.transition = motionOk ? "" : "none";
  if (!open) {
    fold.style.height = `${fold.scrollHeight}px`;
    void fold.offsetHeight;
    fold.style.height = "0px";
    const close = (event) => {
      if (event && event.propertyName !== "height") return;
      details.open = false;
      fold.removeEventListener("transitionend", close);
    };
    if (motionOk) fold.addEventListener("transitionend", close);
    else close();
    return;
  }
  if (details.classList.contains("step")) {
    document.querySelectorAll(".step[open]").forEach((other) => {
      if (other !== details) setDetails(other, false);
    });
  }
  details.open = true;
  fold.style.height = "0px";
  void fold.offsetHeight;
  fold.style.height = `${inner.scrollHeight}px`;
  const done = (event) => {
    if (event && event.propertyName !== "height") return;
    fold.style.height = "auto";
    fold.removeEventListener("transitionend", done);
  };
  if (motionOk) fold.addEventListener("transitionend", done);
  else fold.style.height = "auto";
};

document.querySelectorAll("details").forEach((details) => {
  const summary = details.querySelector("summary");
  const fold = document.createElement("div");
  const inner = document.createElement("div");
  fold.className = "fold";
  inner.className = "fold-inner";
  [...details.children].filter((node) => node !== summary).forEach((node) => inner.append(node));
  fold.append(inner);
  details.append(fold);
  fold.style.height = details.open ? "auto" : "0px";

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    setDetails(details, !details.open);
  });
});

const carousel = document.querySelector("[data-carousel]");
const view = carousel.querySelector(".carousel-view");
const track = carousel.querySelector(".carousel-track");
const slides = [...track.children];
const dots = carousel.querySelector("[data-dots]");
let page = 0;
let timer;

const perView = () => {
  if (window.innerWidth < 640) return 1;
  if (window.innerWidth < 900) return 2;
  return 3;
};

const pageCount = () => Math.max(1, Math.ceil(slides.length / perView()));

const renderCarousel = () => {
  page = ((page % pageCount()) + pageCount()) % pageCount();
  const n = perView();
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  const width = (view.clientWidth - gap * (n - 1)) / n;
  slides.forEach((slide) => {
    slide.style.flex = `0 0 ${width}px`;
  });
  track.style.transform = `translateX(${-page * n * (width + gap)}px)`;
  dots.querySelectorAll("button").forEach((dot, index) => {
    dot.hidden = index >= pageCount();
    if (index === page) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
};

slides.forEach((_, index) => {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.setAttribute("aria-label", `Слайд ${index + 1}`);
  dot.addEventListener("click", () => {
    page = index;
    renderCarousel();
  });
  dots.append(dot);
});

const step = (dir) => {
  page = (page + dir + pageCount()) % pageCount();
  renderCarousel();
};

carousel.querySelector("[data-prev]").addEventListener("click", () => step(-1));
carousel.querySelector("[data-next]").addEventListener("click", () => step(1));

const play = () => {
  if (!motionOk) return;
  clearInterval(timer);
  timer = setInterval(() => step(1), 4500);
};

carousel.addEventListener("mouseenter", () => clearInterval(timer));
carousel.addEventListener("mouseleave", play);
carousel.addEventListener("focusin", () => clearInterval(timer));
carousel.addEventListener("focusout", play);

let startX = 0;
view.addEventListener("pointerdown", (event) => {
  startX = event.clientX;
});
view.addEventListener("pointerup", (event) => {
  const delta = event.clientX - startX;
  if (delta > 48) step(-1);
  if (delta < -48) step(1);
});

window.addEventListener("resize", renderCarousel);
renderCarousel();
play();
