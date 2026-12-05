// Store links. Chrome, Edge and Whale all install from the Chrome Web Store; Firefox needs its own
// listing (AMO), which comes later. Fill each in when it goes live.
const STORES = {
  chrome: "https://chromewebstore.google.com/detail/jcidipbpgdolodpblhajmiblfailmcdh",
  firefox: "",   // addons.mozilla.org URL, once listed
};
const STORE_FOR = { chrome: "chrome", edge: "chrome", whale: "chrome", firefox: "firefox" };
// shown while a store link is empty
const PENDING = {
  chrome: { en: "In review", ko: "심사 중" },
  firefox: { en: "Coming soon", ko: "준비 중" },
};
const SOURCE_ZIP = "https://github.com/Jojorabbit21/Spreadsheet-Hoop/archive/refs/heads/main.zip";

(() => {
  const ua = navigator.userAgent;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // supported browsers by name; other Chromium browsers (Opera, Brave, Vivaldi, Arc) install from the Chrome Web Store
  const browser = /Whale\//.test(ua) ? "whale" : /Edg\//.test(ua) ? "edge" : /Firefox\//.test(ua) ? "firefox"
    : /OPR\/|Vivaldi|YaBrowser/.test(ua) || navigator.brave ? "chromium"
    : /Chrome\//.test(ua) ? "chrome" : /Safari\//.test(ua) ? "safari" : "other";
  const NAME = {
    chrome: { en: "Chrome", ko: "크롬" }, firefox: { en: "Firefox", ko: "파이어폭스" },
    edge: { en: "Edge", ko: "엣지" }, whale: { en: "Whale", ko: "웨일" },
  };
  // install rows can be hidden in the page (only Chrome is shown for now)
  const visible = (b) => !document.getElementById(`install-${b}`)?.hidden;
  const both = (en, ko) => `<span data-l="en">${en}</span><span data-l="ko">${ko}</span>`;

  // the hero button follows the visitor's browser
  const cta = document.getElementById("cta");
  const icon = document.getElementById("cta-icon");
  const label = document.getElementById("cta-label");
  const note = document.getElementById("cta-note");
  if (mobile) {
    icon.remove();
    label.innerHTML = both("How to install on a computer", "컴퓨터에서 설치하는 방법");
    cta.href = "#install";
    note.innerHTML = both("Browser extensions run on desktop browsers. Open this page on your computer to install.",
      "확장 프로그램은 데스크톱 브라우저에서만 쓸 수 있습니다. 컴퓨터에서 이 페이지를 열어 설치하세요.");
  } else if (browser === "safari" || browser === "other") {
    icon.remove();
    label.innerHTML = both("See supported browsers", "지원 브라우저 보기");
    cta.href = "#install";
    note.innerHTML = browser === "safari"
      ? both("Safari isn't supported yet. Use Chrome, Edge or Whale.", "사파리는 아직 지원하지 않습니다. 크롬, 엣지, 웨일에서 설치하세요.")
      : both("Use Chrome, Edge or Whale.", "크롬, 엣지, 웨일에서 설치하세요.");
  } else if (browser === "chromium") {
    icon.src = "img/chrome.png";
    label.innerHTML = both("Add from the Chrome Web Store", "Chrome 웹 스토어에서 추가");
    cta.href = STORES.chrome || "#install-chrome";
    note.innerHTML = both("Your browser can install extensions from the Chrome Web Store.", "사용 중인 브라우저는 Chrome 웹 스토어의 확장을 설치할 수 있습니다.");
  } else {
    icon.src = `img/${browser}.png`;
    label.innerHTML = both(`Add to ${NAME[browser].en}`, `${NAME[browser].ko}에 추가`);
    cta.href = STORES[STORE_FOR[browser]] || (visible(browser) ? `#install-${browser}` : "#install-chrome");
    if (browser === "firefox" && !STORES.firefox) {
      if (visible("firefox")) {
        note.innerHTML = both("The Firefox listing is coming later. You can load it from source for now.",
          "파이어폭스 스토어 버전은 준비 중입니다. 지금은 소스에서 불러와 쓸 수 있습니다.");
      } else {
        icon.remove();
        label.innerHTML = both("See how to install", "설치 방법 보기");
        note.innerHTML = both("A Firefox version is coming later. For now, install it in Chrome, Edge or Whale.",
          "파이어폭스 버전은 준비 중입니다. 지금은 크롬, 엣지, 웨일에서 설치할 수 있습니다.");
      }
    }
  }
  if (/^https?:/.test(cta.href) && !cta.href.startsWith(location.origin)) { cta.target = "_blank"; cta.rel = "noopener"; }

  document.querySelectorAll(".src").forEach((a) => { a.href = SOURCE_ZIP; });
  document.querySelectorAll("[data-store]").forEach((a) => {
    const url = STORES[a.dataset.store];
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; return; }
    a.classList.add("off");
    const p = PENDING[a.dataset.store];
    a.insertAdjacentHTML("beforeend", `<small>${both(p.en, p.ko)}</small>`);
  });
  // accordion: a status on each row, "you're using this" on the visitor's, which starts open
  const mine = browser === "chromium" || !visible(browser) ? "chrome" : browser;
  document.querySelectorAll(".acc").forEach((d) => {
    const store = STORE_FOR[d.dataset.browser];
    const live = !!STORES[store];
    const state = d.querySelector(".state");
    state.innerHTML = (d.dataset.browser === mine ? `<span class="you">${both("Your browser", "사용 중")}</span>` : "")
      + (live ? both("Available", "설치 가능") : both(PENDING[store].en, PENDING[store].ko));
    state.classList.toggle("live", live);
  });
  const openFromHash = () => {
    const d = location.hash.startsWith("#install-") ? document.querySelector(location.hash) : null;
    if (d instanceof HTMLDetailsElement && !d.hidden) { d.open = true; d.scrollIntoView({ block: "start" }); }
  };
  const first = document.querySelector(`.acc[data-browser="${mine}"]`) || document.querySelector(".acc");
  if (first) first.open = true;
  openFromHash();
  addEventListener("hashchange", openFromHash);
})();
