import type { ThemeMode } from "@/types";

export const palettes = {
  light: {
    background: "#f3f6f4",
    surface: "#ffffff",
    primary: "#176b5b",
    primaryDark: "#125448",
    primarySoft: "#e5eee8",
    text: "#1d3029",
    muted: "#64736d",
    border: "#e1e8e4",
    danger: "#b34d4d",
  },
  dark: {
    background: "#111a16",
    surface: "#1b2821",
    primary: "#8ecfb2",
    primaryDark: "#b7e6cd",
    primarySoft: "#2a4035",
    text: "#e6eee9",
    muted: "#a6b5ac",
    border: "#35463b",
    danger: "#ffb4ab",
  },
};

export function getPalette(theme: ThemeMode) {
  return palettes[theme];
}
