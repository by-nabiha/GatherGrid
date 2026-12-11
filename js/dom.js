/*
 * GatherGrid – small DOM and formatting helpers shared by every module.
 * All modules attach themselves to one global namespace: window.GatherGrid.
 */
window.GatherGrid = window.GatherGrid || {};

(function (GG) {
  GG.byId = function (id) {
    return document.getElementById(id);
  };

  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

  // Always escape user-typed text before putting it inside an HTML string.
  GG.escapeHtml = function (value) {
    return String(value).replace(/[&<>"]/g, (char) => HTML_ESCAPES[char]);
  };

  // Today's date as YYYY-MM-DD (matches the value of <input type="date">).
  GG.todayISO = function () {
    return new Date().toISOString().slice(0, 10);
  };

  // Focus the main heading of a screen so keyboard and screen-reader users land at the top.
  GG.focusHeading = function (container) {
    const heading = container.querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
  };

  GG.showAppNotice = function (message) {
    const notice = GG.byId("app-notice");
    notice.hidden = !message;
    notice.setAttribute("role", message ? "alert" : "status");
    notice.textContent = message || "";
    notice.classList.toggle("warning", Boolean(message));
  };
})(window.GatherGrid);
