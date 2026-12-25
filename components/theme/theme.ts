export type Theme = "light" | "dark";

export const DEFAULT_THEME: Theme = "dark";
export const THEME_KEY = "paws-theme";

export function readTheme(value: string | null | undefined): Theme | undefined {
  return value === "light" || value === "dark" ? value : undefined;
}
