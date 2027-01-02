import React, { lazy, useState } from 'react';

// Each page is downloaded only when it is needed, so the first screen opens faster.
// Once a page has been downloaded it is shown at once, without a blank moment.
const all = [];

const RELOAD_KEY = 'eg-chunk-reload';
// After a new Publish the old page files are gone. A visitor with the site still open gets one fresh reload.
function reloadOnce(err) {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last > 60000) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return new Promise(() => {});
    }
  } catch (e) { /* storage blocked: show the normal error box */ }
  throw err;
}

export function lazyPage(load) {
  let Ready = null;
  const get = () => load().then((m) => { Ready = m.default; return m; });
  const Later = lazy(() => get().catch(reloadOnce));
  all.push(get);
  return function Page(props) {
    const [Comp] = useState(() => Ready || Later);
    return <Comp {...props} />;
  };
}

// Quietly fetch the other pages after the first one is done, so moving around stays instant.
export function warmPages() {
  const c = typeof navigator !== 'undefined' ? navigator.connection : null;
  if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  all.reduce((p, get) => p.then(() => get().catch(() => {})), Promise.resolve());
}
