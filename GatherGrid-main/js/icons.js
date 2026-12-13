/*
 * GatherGrid – inline SVG icons.
 * Any element with data-i="name" in the HTML gets that icon injected on startup.
 */
(function (GG) {
  const ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2 .7 3.5 2.4 3.5 5.6"/>',
    ticket:
      '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  };

  const TENT_PATH =
    "M20 3.5a1 1 0 0 1 .65.24L35.5 16.5H33v2h2a1 1 0 0 1 0 2h-2.5V33H35a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2h2.5V20.5H5a1 1 0 0 1 0-2h2v-2H4.5L19.35 3.74A1 1 0 0 1 20 3.5Zm0 3.35L11.2 14.5h17.6L20 6.85ZM10.5 20.5V33h2.1c2.8-3.3 5-7.4 6.2-12.5H10.5Zm10.7 0c1.2 5.1 3.4 9.2 6.2 12.5h2.1V20.5h-8.3ZM20 22.8c-1.1 3.7-2.6 7-4.5 9.7h9c-1.9-2.7-3.4-6-4.5-9.7Z";

  GG.icon = function (name) {
    return (
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      ICON_PATHS[name] +
      "</svg>"
    );
  };

  GG.hydrateIcons = function () {
    document.querySelectorAll("[data-i]").forEach((node) => {
      node.innerHTML = GG.icon(node.dataset.i);
    });
    document.querySelectorAll('[data-logo="tent"]').forEach((node) => {
      node.innerHTML = `<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="${TENT_PATH}"/></svg>`;
    });
  };
})(window.GatherGrid);
