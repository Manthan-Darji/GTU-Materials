/* GTU-Materials motion layer — hand-rolled, zero dependencies.
   Inspired by Motion (motiondivision/motion) and anime.js easing/stagger,
   from @maxinspo's "Static UI is dead" repo list, saved 14 Dec 2026.
   Entrance stagger, card shine sweep, press feedback, Don't Click wiggle.
   Text, layout, colours and fonts are untouched. */
(function () {
  var css = [
    "@keyframes mo-in{from{opacity:0;transform:translateY(16px) scale(.99)}to{opacity:1;transform:translateY(0) scale(1)}}",
    "@keyframes mo-top{from{transform:scaleX(0)}to{transform:scaleX(1)}}",
    "@keyframes mo-wiggle{0%,91%,100%{transform:rotate(0)}93%{transform:rotate(-4deg)}95%{transform:rotate(4deg)}97%{transform:rotate(-2deg)}99%{transform:rotate(1deg)}}",
    ".mo{animation:mo-in .65s cubic-bezier(.22,1,.36,1) backwards}",
    ".topbar{transform-origin:left;animation:mo-top 1s cubic-bezier(.22,1,.36,1) both}",
    "a.card{position:relative;overflow:hidden}",
    "a.card::after{content:'';position:absolute;top:0;left:0;width:45%;height:100%;pointer-events:none;",
    "background:linear-gradient(105deg,transparent,rgba(26,255,140,.13),rgba(147,51,234,.10),transparent);",
    "transform:translateX(-160%) skewX(-18deg);transition:transform .7s cubic-bezier(.22,1,.36,1)}",
    "a.card:hover::after{transform:translateX(320%) skewX(-18deg)}",
    "a.card:active{transform:translateY(0) scale(.985)}",
    ".dontclick a{display:inline-block;animation:mo-wiggle 7s ease-in-out 3.5s infinite}",
    "@media (prefers-reduced-motion:reduce){.mo,.topbar,.dontclick a{animation:none}",
    "a.card::after{display:none}a.card:active{transform:none}}"
  ].join("");
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function run() {
    var els = document.querySelectorAll(
      "main h1, main p, main a.card, main a.back, main .dontclick, main footer");
    for (var i = 0; i < els.length; i++) {
      els[i].style.animationDelay = Math.min(i * 55, 550) + "ms";
      els[i].classList.add("mo");
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
