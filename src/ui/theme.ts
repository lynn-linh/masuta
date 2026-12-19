// Day / Night, like the portfolio's toggle. Saved as masuta-theme; ?night / ?day force one.
export type Theme = "light" | "dark";
const KEY = "masuta-theme";

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(t: Theme, save = true): void {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#101d17" : "#173f2e");
  if (save) {
    try { localStorage.setItem(KEY, t); } catch { /* private mode */ }
  }
}

// Pixel crescent (Night) and sparkle (Day), drawn on a 7×7 grid.
const CRESCENT = "M2 0h3v1h-2v1h-1v3h1v1h2v1h-3v-1h-1v-1h-1v-3h1v-1h1z";
const SPARKLE = "M3 0h1v2h-1zM3 5h1v2h-1zM0 3h2v1h-2zM5 3h2v1h-2zM2 2h3v3h-3z";

export function themeToggle(): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "icon-btn";
  const draw = () => {
    const night = currentTheme() === "dark";
    b.setAttribute("aria-label", night ? "Switch to Day" : "Switch to Night");
    b.innerHTML = `<svg viewBox="0 0 7 7" width="21" height="21" aria-hidden="true" shape-rendering="crispEdges"><path fill="${night ? "var(--butter)" : "var(--ink)"}" d="${night ? SPARKLE : CRESCENT}"/></svg>`;
  };
  draw();
  b.addEventListener("click", () => {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
    draw();
  });
  return b;
}
