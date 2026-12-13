/*
 * GatherGrid – light / dark theme toggle. The choice is remembered in localStorage.
 */
(function (GG) {
  const THEME_KEY = "gg-theme";

  function applyTheme(theme, remember) {
    const toggle = GG.byId("theme-toggle");
    document.documentElement.setAttribute("data-theme", theme);
    toggle.innerHTML = GG.icon(theme === "dark" ? "sun" : "moon");
    toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (remember) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        const message = `Theme changed for this session, but could not be saved: ${error.message}`;
        GG.state.appNotice = message;
        if (document.body.classList.contains("inapp")) GG.showAppNotice(message);
        else console.error(message, error);
      }
    }
  }

  GG.initTheme = function () {
    let saved = "light";
    try {
      saved = localStorage.getItem(THEME_KEY) || "light";
    } catch (error) {
      const message = `Saved theme preference could not be loaded: ${error.message}`;
      GG.state.appNotice = message;
      console.error(message, error);
    }
    applyTheme(saved === "dark" ? "dark" : "light", false);

    GG.byId("theme-toggle").addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      applyTheme(isDark ? "light" : "dark", true);
    });
  };
})(window.GatherGrid);
