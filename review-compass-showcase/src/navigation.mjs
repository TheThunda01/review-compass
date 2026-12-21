// An empty fragment has no destination. Decode copied links once, without
// treating an invalid escape as a reason to stop the rest of the page.
export function fragmentTarget(hash, root = document) {
  if (!hash.startsWith("#") || hash.length < 2) return null;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
  return root.getElementById(id);
}

// Arrow keys move across the tab list. Keep one history entry and store
// only the static tab identifier, never the contents of a form.
export function bookmarkTab(id, browser = window) {
  const {location, history} = browser;
  if (!/^tab-[a-z-]+$/.test(id) || location.hash === "#" + id) return;
  if (!["http:", "https:"].includes(location.protocol)) return;
  try {
    history.replaceState(history.state, "", "#" + id);
  } catch (error) {
    // A browser may throttle rapid history changes during key repeat.
    if (error.name !== "SecurityError") throw error;
  }
}
