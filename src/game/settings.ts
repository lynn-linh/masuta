// Player settings, saved in localStorage (PRD: Settings). Theme is saved separately (ui/theme.ts).
export interface Settings {
  units: "F" | "C";
  relaxed: boolean;
}

const KEY = "masuta-settings";
const DEFAULTS: Settings = { units: "F", relaxed: false };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings>) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const s = { ...loadSettings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  return s;
}

export const fmtTemp = (f: number, units: Settings["units"]): string =>
  units === "C" ? `${Math.round(((f - 32) * 5) / 9)} °C` : `${Math.round(f)} °F`;
