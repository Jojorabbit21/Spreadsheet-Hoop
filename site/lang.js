// Korean / English toggle: ?lang=ko|en, then the saved choice, then the browser language.
(() => {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search).get("lang");
  let lang = q || localStorage.getItem("sh-lang") || (navigator.language || "").slice(0, 2);
  const set = (l) => {
    lang = l === "ko" ? "ko" : "en";
    root.dataset.lang = lang;
    root.lang = lang;
    document.querySelectorAll("[data-set-lang]").forEach((b) => b.classList.toggle("on", b.dataset.setLang === lang));
    const t = document.querySelector(`meta[name="title-${lang}"]`);
    if (t) document.title = t.content;
  };
  set(lang);
  document.addEventListener("DOMContentLoaded", () => {
    set(lang);
    document.querySelectorAll("[data-set-lang]").forEach((b) => b.addEventListener("click", () => {
      set(b.dataset.setLang);
      localStorage.setItem("sh-lang", lang);
    }));
  });
})();
