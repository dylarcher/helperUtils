export function initializeTheme() {
    console.log("Initializing theme...");
    const themeToggle = document.getElementById('theme-toggle-button');
    if (!themeToggle) {
        console.error("Theme toggle button not found!");
        return;
    }
    console.log("Theme toggle button found.");

    const htmlEl = document.documentElement;

    function applyTheme(isDark) {
        console.log(`Applying theme: ${isDark ? 'dark' : 'light'}`);
        if (isDark) {
            htmlEl.classList.add('dark');
        } else {
            htmlEl.classList.remove('dark');
        }
        themeToggle.setAttribute('aria-checked', String(isDark));
    }

    // Initialize theme on page load
    const storedTheme = localStorage.getItem('theme');
    console.log(`Stored theme: ${storedTheme}`);
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    console.log(`System prefers dark: ${systemPrefersDark}`);
    const isDarkModeOnLoad = storedTheme === 'dark' || (storedTheme === null && systemPrefersDark);
    applyTheme(isDarkModeOnLoad);

    // Attach event listener
    themeToggle.addEventListener('click', () => {
        console.log("Theme toggle clicked!");
        const isDarkMode = !htmlEl.classList.contains('dark');
        console.log(`Toggling to: ${isDarkMode ? 'dark' : 'light'}`);
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        applyTheme(isDarkMode);
    });
}
