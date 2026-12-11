/*
 * GatherGrid – History: the organizer's recent activity (published, edited, deleted).
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;

  function render() {
    const content = state.history.length
      ? `<ul class="hist">${state.history
          .map((entry) => `<li>${escapeHtml(entry.message)}<small>${escapeHtml(entry.time)}</small></li>`)
          .join("")}</ul>`
      : '<div class="card empty" style="margin-top:18px"><p style="margin:0">No activity yet.</p></div>';

    byId("p-history").innerHTML = `<h1 tabindex="-1">History</h1><p>Your recent activity.</p>${content}`;
  }

  GG.historyView = { render };
})(window.GatherGrid);
