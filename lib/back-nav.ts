import Router from "next/router";

// Back/forward navigation detection. Going "back" to a page should show it
// as it was left, not replay its entrance animations. Next.js re-mounts the
// page on popstate, so components ask isBackNav() while mounting.
//
// The listeners are registered at module load (imported from _app), i.e.
// before Next's own popstate handler renders the previous page.
let popAt = -Infinity;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popAt = performance.now();
  });
  // A navigation that does NOT follow a popstate (link click, router.push)
  // is a normal visit: animations should play again, even right after a back
  Router.events.on("routeChangeStart", () => {
    if (performance.now() - popAt > 150) popAt = -Infinity;
  });
}

// `windowMs` covers how long rendering the previous page may take on a slow phone
export function isBackNav(windowMs = 4000): boolean {
  return typeof window !== "undefined" && performance.now() - popAt < windowMs;
}
