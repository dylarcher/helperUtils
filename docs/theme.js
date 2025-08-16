export function initializeTheme() {
  const themeToggle = document.getElementById("theme-toggle");
  if (!themeToggle) return;

  const htmlEl = document.documentElement;

  function applyTheme(isDark) {
    if (isDark) {
      htmlEl.classList.add("dark");
    } else {
      htmlEl.classList.remove("dark");
    }
    themeToggle.checked = isDark;
  }

  const storedTheme = localStorage.getItem("theme");
  const systemPrefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)",
  ).matches;
  const isDarkModeOnLoad =
    storedTheme === "dark" || (storedTheme === null && systemPrefersDark);
  applyTheme(isDarkModeOnLoad);

  themeToggle.addEventListener("change", (e) => {
    const isDarkMode = e.target.checked;
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
    applyTheme(isDarkMode);
  });
}
