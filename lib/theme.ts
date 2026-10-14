export type Theme = "light" | "dark";

// Runs in <head> before the page paints, so night mode never flashes white.
// Uses the saved choice if there is one, otherwise follows the system and keeps following it.
export const themeScript = `(function () {
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    var dark = saved === "dark" || (saved !== "light" && media.matches);
    document.documentElement.classList.toggle("dark", dark);
  }
  apply();
  media.addEventListener("change", apply);
})();`;

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  // Picking what the system already shows means "follow the system" again
  if (theme === systemTheme()) localStorage.removeItem("theme");
  else localStorage.setItem("theme", theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}
