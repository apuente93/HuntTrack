"use client";
import { useCallback, useSyncExternalStore } from "react";

export const modes = ["dark", "light", "system"] as const;
export type Theme = typeof modes[number];
export const themeKey = "hunttrack-theme";

function read(): Theme {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "system") return saved;
  } catch {}
  return "dark";
}
function subscribe(cb: () => void) {
  window.addEventListener("hunttrack-theme", cb);
  window.addEventListener("storage", cb);
  const media = matchMedia("(prefers-color-scheme: light)");
  const apply = () => {
    const mode = read();
    document.documentElement.dataset.theme = mode === "system" ? (media.matches ? "light" : "dark") : mode;
    cb();
  };
  media.addEventListener("change", apply);
  return () => {
    window.removeEventListener("hunttrack-theme", cb);
    window.removeEventListener("storage", cb);
    media.removeEventListener("change", apply);
  };
}
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const set = useCallback((value: Theme) => {
    try { localStorage.setItem(themeKey, value); } catch {}
    document.documentElement.dataset.theme = value === "system"
      ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
      : value;
    window.dispatchEvent(new Event("hunttrack-theme"));
  }, []);
  return [theme, set] as const;
}
