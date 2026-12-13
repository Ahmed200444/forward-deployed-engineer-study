// v32 design layer: page-enter motion, home reveal, reading progress. Cosmetic only; the app never depends on it.
(function(){
  var view = document.getElementById("view"); if (!view) return;
  var root = document.documentElement;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var bar = document.createElement("div"); bar.className = "read-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function kind(){ var h = (location.hash || "").replace(/^#\/?/, ""); return /^lesson\//.test(h) ? "lesson" : (h === "" || h === "home") ? "home" : "page"; }
  function reveal(){
    if (kind() !== "home" || still || !("IntersectionObserver" in window)) return;
    var items = view.querySelectorAll(".home-practice, .home-stats, .view > h2, .pillars, .progress-summary, .phase-card, .callout, .about");
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    var i = 0;
    items.forEach(function(el){
      if (el.closest(".hero")) return;
      el.classList.add("rv"); el.style.setProperty("--d", Math.min(i++ % 6, 5) * 60 + "ms"); io.observe(el);
    });
    // Never leave anything hidden: show the rest after a moment even if it was never scrolled to.
    setTimeout(function(){ items.forEach(function(el){ el.classList.add("in"); }); io.disconnect(); }, 2500);
  }
  function enter(first){
    root.setAttribute("data-kind", kind());
    if (still) return;
    if (first){
      var hero = view.querySelector(".hero");
      if (hero){ hero.classList.add("h-intro"); setTimeout(function(){ hero.classList.remove("h-intro"); }, 1800); }
    } else {
      view.classList.remove("v-enter"); void view.offsetWidth; view.classList.add("v-enter");
    }
    reveal();
  }
  view.addEventListener("animationend", function(e){ if (e.target === view) view.classList.remove("v-enter"); });
  window.addEventListener("hashchange", function(){ enter(false); });
  enter(true);
})();
