/*
 * GatherGrid – localStorage / sessionStorage wrappers.
 * Storage failures are surfaced to the caller instead of silently losing changes.
 */
(function (GG) {
  GG.storage = {
    load(key, fallback) {
      const value = localStorage.getItem(key);
      if (value === null) return fallback;
      const parsed = JSON.parse(value);
      return parsed === null ? fallback : parsed;
    },

    save(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },

    // The logged-in user's email lives in sessionStorage, so closing the tab logs out.
    getSessionEmail() {
      return sessionStorage.getItem("gg-me");
    },

    setSessionEmail(email) {
      sessionStorage.setItem("gg-me", email);
    },

    clearSession() {
      sessionStorage.removeItem("gg-me");
    },
  };
})(window.GatherGrid);
