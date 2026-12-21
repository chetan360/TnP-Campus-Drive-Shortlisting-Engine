const preferenceKey = "campusflow-motion-paused";

export function systemReducesMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function motionPaused() {
  try {
    return systemReducesMotion() || localStorage.getItem(preferenceKey) === "true";
  } catch {
    return systemReducesMotion();
  }
}

export function syncMotionPreference() {
  const paused = motionPaused();
  document.documentElement.dataset.cfMotion = paused ? "reduced" : "full";
  return paused;
}

export function setMotionPaused(paused) {
  try { localStorage.setItem(preferenceKey, String(paused)); } catch {}
  const reduced = paused || systemReducesMotion();
  document.documentElement.dataset.cfMotion = reduced ? "reduced" : "full";
  return reduced;
}

export function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({
    block: "start",
    behavior: document.documentElement.dataset.cfMotion === "reduced" || systemReducesMotion() ? "instant" : "smooth",
  });
}
