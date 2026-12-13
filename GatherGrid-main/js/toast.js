/*
 * GatherGrid – pop-up notifications.
 *   GG.toast({ type, title, items, timeout })
 *   type: "success" | "error" | "warning" | "info"
 *   items: [{ text, hint, focus }]  -> problem list; clicking an item focuses the field.
 * The container is a popover, so toasts stay visible above open dialogs (e.g. the preview).
 */
(function (GG) {
  const ICONS = { success: "✓", error: "!", warning: "!", info: "i" };
  let host;
  let current = null;

  function ensureHost() {
    if (host) return host;
    host = GG.byId("toasts");
    return host;
  }

  function bringToFront() {
    if (!host.showPopover) return;
    try {
      if (host.matches(":popover-open")) host.hidePopover();
      host.showPopover();
    } catch (error) {
      /* popover unsupported: fixed positioning still shows the toast */
    }
  }

  // Once the person starts fixing things, the error pop-up gets out of the way.
  document.addEventListener("input", (event) => {
    if (current && !event.target.closest("#toasts")) current.remove(), (current = null);
  });

  GG.toast = function (options) {
    const { type = "info", title = "", items = [], timeout } = options;
    ensureHost();
    if (type === "error" && current) current.remove();
    const node = document.createElement("div");
    node.className = `toast toast-${type}`;
    node.setAttribute("role", type === "error" || type === "warning" ? "alert" : "status");
    node.innerHTML = `<span class="toast-ico" aria-hidden="true">${ICONS[type]}</span>
      <div class="toast-body"><strong>${GG.escapeHtml(title)}</strong>
      ${items.length ? `<ul>${items.map((item, i) => `<li><button type="button" data-toast-item="${i}">${GG.escapeHtml(item.text)}</button>${item.hint ? `<small>${GG.escapeHtml(item.hint)}</small>` : ""}</li>`).join("")}</ul>` : ""}</div>
      <button type="button" class="toast-x" aria-label="Dismiss notification">×</button>`;

    const close = () => {
      node.remove();
      if (current === node) current = null;
    };
    node.querySelector(".toast-x").addEventListener("click", close);
    node.addEventListener("click", (event) => {
      const button = event.target.closest("[data-toast-item]");
      if (!button) return;
      const item = items[Number(button.dataset.toastItem)];
      const target = item && item.focus && GG.byId(item.focus);
      if (target) {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
        target.focus({ preventScroll: true });
      }
    });

    host.appendChild(node);
    if (type === "error") current = node;
    bringToFront();
    const ms = timeout !== undefined ? timeout : type === "error" ? 20000 : type === "warning" ? 9000 : 5000;
    if (ms) setTimeout(close, ms);
    return { close };
  };
})(window.GatherGrid);
