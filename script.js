const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
let z = 5,
  k = 1;
const small = () => innerWidth <= 760;
$("#bg").innerHTML =
  [
    [3, 8],
    [72, 4],
    [-4, 55],
    [80, 68],
    [35, 88],
  ]
    .map(
      (p, i) =>
        `<i class="c" style="left:${p[0]}%;top:${p[1]}%;animation-delay:-${i * 3}s"></i>`,
    )
    .join("") +
  [
    [6, 30],
    [95, 28],
    [90, 52],
    [3, 80],
    [50, 3],
    [62, 94],
  ]
    .map(
      (p, i) =>
        `<i class="s" style="left:${p[0]}%;top:${p[1]}%;animation-delay:-${i}s">✦</i>`,
    )
    .join("");
function fit() {
  const f = $("#fit");
  k = small()
    ? 1
    : Math.min(
        1.25,
        (innerWidth * 0.86) / 1040,
        Math.max(0.6, (innerHeight - 100) / 640),
      );
  $("#stage").style.transform = `scale(${k})`;
  f.style.width = 1040 * k + "px";
  f.style.height = 640 * k + "px";
}
addEventListener("resize", () => {
  fit();
  $$(".win").forEach((w) => w.style.left && move(w, w.offsetLeft, w.offsetTop));
});
fit();
const sync = () =>
  $$(".dock button").forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      !$("#" + b.dataset.open).classList.contains("gone"),
    ),
  );
const front = (w) => (w.style.zIndex = ++z);
function open(w) {
  w.classList.remove("gone");
  front(w);
  sync();
  w.querySelector(".bar").focus({ preventScroll: true });
  if (small()) w.scrollIntoView({ block: "nearest" });
}
function hide(w) {
  const d = $(`.dock [data-open=${w.id}]`);
  if (!small()) {
    const a = w.getBoundingClientRect(),
      b = d.getBoundingClientRect();
    w.style.transformOrigin = `${(b.x + b.width / 2 - a.x) / k}px ${(b.y - a.y) / k}px`;
  }
  w.classList.add("gone");
  sync();
  d.focus({ preventScroll: true });
}
// Windows may go anywhere on the visible background, not only inside the desk
function move(w, x, y) {
  if (small()) return;
  const r = $("#stage").getBoundingClientRect(),
    vw = document.documentElement.clientWidth,
    clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  w.style.left =
    clamp(x, -r.x / k - 5, (vw - r.x) / k - 5 - w.offsetWidth) + "px";
  w.style.top =
    clamp(y, -(r.y + scrollY) / k - 5, (innerHeight - r.y) / k - 50) + "px";
}
// Default spot, mirrored for Arabic
function place(w) {
  const x = parseFloat(w.dataset.x);
  w.style.left =
    (document.documentElement.dir === "rtl"
      ? $("#stage").clientWidth - x - parseFloat(w.dataset.w)
      : x) + "px";
  w.style.top = w.dataset.y;
}
function resizeWindow(w, edges, dx, dy, start) {
  let width = start.width,
    height = start.height,
    left = start.left,
    top = start.top;
  if (edges.includes("e")) width = Math.max(230, start.width + dx);
  if (edges.includes("w")) {
    width = Math.max(230, start.width - dx);
    left = start.left + start.width - width;
  }
  if (edges.includes("s")) height = Math.max(140, start.height + dy);
  if (edges.includes("n")) {
    height = Math.max(140, start.height - dy);
    top = start.top + start.height - height;
  }
  w.style.width = `${width}px`;
  w.style.height = `${height}px`;
  w.style.left = `${left}px`;
  w.style.top = `${top}px`;
}
$$(".win").forEach((w) => {
  const bar = w.querySelector(".bar"),
    name = w.getAttribute("aria-label");
  [
    ["–", "Minimize", () => hide(w)],
    [
      "□",
      "Maximize or restore",
      () => {
        w.classList.toggle("max");
        front(w);
      },
    ],
    [
      "×",
      "Close",
      () => {
        w.classList.remove("max");
        place(w);
        hide(w);
      },
    ],
  ].forEach(([t, l, f]) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.setAttribute("aria-label", l + " " + name);
    b.onclick = f;
    bar.append(b);
  });
  w.dataset.x = w.style.left;
  w.dataset.w = w.style.width;
  w.dataset.y = w.style.top;
  w.addEventListener("pointerdown", () => front(w));
  ["n", "s", "e", "w", "nw", "ne", "sw", "se"].forEach((edges) => {
    const handle = document.createElement("div");
    handle.className = `resize-handle resize-${edges}`;
    handle.dataset.resize = edges;
    handle.setAttribute("role", "button");
    handle.tabIndex = 0;
    handle.setAttribute("aria-label", `Resize ${name} window ${edges}`);
    handle.addEventListener("pointerdown", (e) => {
      if (small() || w.classList.contains("max")) return;
      e.preventDefault();
      e.stopPropagation();
      front(w);
      const start = {
        width: w.offsetWidth,
        height: w.offsetHeight,
        left: w.offsetLeft,
        top: w.offsetTop,
        x: e.clientX,
        y: e.clientY,
      };
      handle.setPointerCapture(e.pointerId);
      const onMove = (event) =>
        resizeWindow(
          w,
          edges,
          (event.clientX - start.x) / k,
          (event.clientY - start.y) / k,
          start,
        );
      const stop = () => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", stop);
        handle.removeEventListener("pointercancel", stop);
        handle.removeEventListener("lostpointercapture", stop);
      };
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", stop);
      handle.addEventListener("pointercancel", stop);
      handle.addEventListener("lostpointercapture", stop);
    });
    handle.addEventListener("keydown", (e) => {
      const steps = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[e.key];
      if (!steps || small() || w.classList.contains("max")) return;
      e.preventDefault();
      resizeWindow(
        w,
        edges,
        steps[0] * (e.shiftKey ? 40 : 10),
        steps[1] * (e.shiftKey ? 40 : 10),
        {
          width: w.offsetWidth,
          height: w.offsetHeight,
          left: w.offsetLeft,
          top: w.offsetTop,
        },
      );
    });
    w.append(handle);
  });
  bar.onpointerdown = (e) => {
    if (small() || e.target.closest("button") || w.classList.contains("max"))
      return;
    const x = e.clientX,
      y = e.clientY,
      l = w.offsetLeft,
      t = w.offsetTop;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (m) =>
      move(w, l + (m.clientX - x) / k, t + (m.clientY - y) / k);
    bar.onlostpointercapture = () => (bar.onpointermove = null);
  };
  bar.onkeydown = (e) => {
    if (e.key === "Escape") return hide(w);
    const d = {
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
    }[e.key];
    if (d && e.target === bar && !small()) {
      e.preventDefault();
      move(w, w.offsetLeft + d[0], w.offsetTop + d[1]);
    }
  };
});
$$("[data-open]").forEach(
  (b) => (b.onclick = () => open($("#" + b.dataset.open))),
);
sync();
const certificateViewer = $("#certificate-viewer");
const certificateViewerContent = $("#certificate-viewer-content");
$$("[data-certificate]").forEach((button) => {
  button.addEventListener("click", () => {
    $("#certificate-viewer-title").textContent = button.dataset.title;
    const preview = document.createElement("img");
    preview.src = button.dataset.src;
    preview.alt = button.querySelector("img").alt;
    certificateViewerContent.replaceChildren(preview);
    certificateViewer.showModal();
  });
});
$("#certificate-viewer-close").addEventListener("click", () => {
  certificateViewer.close();
});
certificateViewer.addEventListener("click", (e) => {
  if (e.target === certificateViewer) certificateViewer.close();
});
$("#all").onclick = (e) => {
  const m = $("#more");
  m.hidden = !m.hidden;
  allText.en = m.hidden ? "View all 6" : "Show fewer";
  translate();
  e.target.setAttribute("aria-expanded", !m.hidden);
};
const night = (n) => {
  document.documentElement.classList.toggle("night", n);
  $("#theme").textContent = n ? "☀️" : "🌙";
};
const save = (key, v) => {
    try {
      localStorage.setItem(key, v);
    } catch (e) {}
  },
  load = (key) => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  };
night(load("theme") === "night"); // light unless the visitor chose night
$("#theme").onclick = () => {
  const n = !document.documentElement.classList.contains("night");
  night(n);
  save("theme", n ? "night" : "light");
};
if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
  addEventListener(
    "pointermove",
    (e) =>
      ($("#bg").style.translate =
        `${(e.clientX / innerWidth - 0.5) * -18}px ${(e.clientY / innerHeight - 0.5) * -12}px`),
  );

// ---------- Languages: add every new English line here with its Arabic ----------
const AR = {
  About: "نبذة عني",
  Projects: "المشاريع",
  Education: "التعليم",
  "Education and training": "التعليم والتدريب",
  Certificates: "الشهادات",
  Contact: "تواصل معي",
  "About me": "عني",
  "Hey, I’m Samah!": "أهلًا، أنا سماح!",
  "Front-End Developer | React & Angular | Growing Full-Stack Developer":
    "مطوّرة واجهات أمامية | React و Angular | في طريقي لتطوير الـ Full-Stack",
  "I build digital experiences with code & creativity.":
    "أصنع تجارب رقمية بالكود والإبداع.",
  "View my projects": "شاهد مشاريعي",
  "View my skills": "شاهد مهاراتي",
  "View on GitHub": "عرض على GitHub",
  "Smart Greenhouse": "الصوبة الذكية",
  "Climate digital twin dashboard": "لوحة تحكم لتوأم رقمي لمناخ الصوبة",
  "Multi-agent marketing, ongoing graduation project":
    "تسويق متعدد الوكلاء، مشروع تخرج قيد التنفيذ",
  "Purchase Predictor": "متنبئ الشراء",
  "E-commerce purchase intent with ML": "توقّع نية الشراء بالتعلّم الآلي",
  "AG News text classification": "تصنيف نصوص AG News",
  "Collaborative MEAN e-commerce": "متجر إلكتروني جماعي بتقنية MEAN",
  "Full-stack web app": "تطبيق ويب متكامل",
  "View all 6": "عرض المشاريع الستة",
  "Show fewer": "عرض أقل",
  "Keep learning, keep building, one little window at a time!":
    "استمري في التعلّم والبناء، نافذة صغيرة كل مرة!",
  "Current quest": "مهمتي الحالية",
  "Growing from front-end to full-stack":
    "من الواجهات الأمامية إلى الـ Full-Stack",
  Skills: "المهارات",
  Frontend: "الواجهة الأمامية",
  Backend: "الواجهة الخلفية",
  "Languages and data": "اللغات والبيانات",
  Journey: "رحلتي",
  "Faculty of Computers and Informatics": "كلية الحاسبات والمعلومات",
  "University studies": "الدراسة الجامعية",
  "Information Technology Institute (ITI)": "معهد تكنولوجيا المعلومات (ITI)",
  "Professional training": "تدريب مهني",
  "The certificate gallery is being prepared.": "معرض الشهادات قيد التجهيز.",
  "The letter box isn’t open yet. A contact form is coming soon.":
    "صندوق الرسائل لم يُفتح بعد. نموذج التواصل قريبًا.",
  Note: "ملاحظة",
  Quest: "المهمة",
  "Sticky note": "ورقة ملاحظات",
  Minimize: "تصغير",
  "Maximize or restore": "تكبير أو استعادة",
  Close: "إغلاق",
};
const texts = [],
  walker = (n) => {
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode;
      if (/[A-Za-z]/.test(t.nodeValue) && t.parentElement.id !== "lang")
        texts.push({ node: t, en: t.nodeValue });
    }
  };
walker($("#stage"));
walker($(".dock"));
const allText = texts.find((t) => t.node.parentElement.id === "all");
const labels = $$(".win").map((w) => ({
  w,
  name: w.getAttribute("aria-label"),
  btns: [...w.querySelectorAll(".bar button")],
}));
let lang = load("lang") || "en";
const tr = (s) => (lang === "ar" && AR[s]) || s;
function translate() {
  texts.forEach(({ node, en }) => {
    const core = en.replace(/^[^A-Za-z]+|[^A-Za-z0-9).!]+$/g, "");
    node.nodeValue = en.replace(core, () => tr(core));
  });
  labels.forEach(({ w, name, btns }) => {
    w.setAttribute("aria-label", tr(name));
    ["Minimize", "Maximize or restore", "Close"].forEach((a, i) =>
      btns[i].setAttribute("aria-label", tr(a) + " " + tr(name)),
    );
  });
}
function setLang(l) {
  lang = l;
  const h = document.documentElement;
  h.lang = l;
  h.dir = l === "ar" ? "rtl" : "ltr";
  $("#lang").textContent = l === "ar" ? "EN" : "ع";
  $("#lang").setAttribute("aria-label", l === "ar" ? "English" : "العربية");
  translate();
  $$(".win").forEach(place);
  save("lang", l);
}
$("#lang").onclick = () => setLang(lang === "ar" ? "en" : "ar");
setLang(lang);
