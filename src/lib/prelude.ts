export const PRELUDE_KEY = "uf-prelude";

/**
 * Runs before first paint. The prelude only exists when this script asks for
 * it, so visitors without JavaScript, with reduced motion, or returning within
 * the session go straight to the page.
 */
export const preludeGate = `try{var d=document.documentElement;d.dataset.js="";if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("${PRELUDE_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.prelude="play"}catch(e){}`;
