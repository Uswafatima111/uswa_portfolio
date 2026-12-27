export const PRELUDE_KEY = "uf-prelude";

/** How long the page waits for its scripts before showing itself without them. */
const SCRIPT_PATIENCE = 5000;

/**
 * Runs before first paint. The prelude only exists when this script asks for
 * it, so visitors without JavaScript, with reduced motion, or returning within
 * the session go straight to the page.
 *
 * It also owns the way out until React takes over (`data-live`). If the app
 * never starts, the intro and the scroll reveals are dropped, and "Skip intro"
 * works from the first moment.
 */
export const preludeGate = `try{(function(){var d=document.documentElement,s=d.dataset;s.js="";
function open(){if(s.prelude==="play")s.prelude="done"}
setTimeout(function(){if(!("live" in s)){delete s.js;open()}},${SCRIPT_PATIENCE});
addEventListener("click",function(e){if(!("live" in s)&&e.target.closest&&e.target.closest(".prelude-skip"))open()});
addEventListener("keydown",function(e){if(!("live" in s)&&e.key==="Escape")open()});
var seen=false;try{seen=sessionStorage.getItem("${PRELUDE_KEY}")}catch(e){}
if(location.pathname==="/"&&!location.hash&&!seen&&!matchMedia("(prefers-reduced-motion: reduce)").matches)s.prelude="play"})()}catch(e){}`;
