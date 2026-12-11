/*
 * GatherGrid – organizer views that currently have no registration records.
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;

  function renderAttendees() {
    byId("p-attendees").innerHTML = `
      <h1 tabindex="-1">Attendees</h1>
      <p>Manage registration records and approval decisions for your events.</p>
      <div class="card empty management-empty">
        <div class="si" aria-hidden="true">${GG.icon("users")}</div>
        <h2>No attendee records yet</h2>
        <p>GatherGrid has no registration records to show. Registration collection and approval require a connected registration service.</p>
      </div>`;
  }

  function renderTickets() {
    byId("p-tickets").innerHTML = `
      <h1 tabindex="-1">Tickets &amp; check-in</h1>
      <p>Ticket issuance and attendance verification for your events.</p>
      <div class="card empty management-empty">
        <div class="si" aria-hidden="true">${GG.icon("ticket")}</div>
        <h2>No issued tickets</h2>
        <p>Ticket categories can be configured on each event. No registration-backed tickets exist yet, so QR verification and check-in are not available in this browser-only prototype.</p>
      </div>`;
  }

  function renderAnalytics() {
    const published = state.events.filter((event) => event.status !== "draft");
    const drafts = state.events.filter((event) => event.status === "draft");
    const capacity = published.reduce((total, event) => total + (Number(event.capacity) || 0), 0);
    const cards = [
      ["Published events", published.length],
      ["Drafts", drafts.length],
      ["Published capacity", capacity],
    ];
    byId("p-analytics").innerHTML = `
      <h1 tabindex="-1">Event analytics</h1>
      <p>Overview based on saved organizer event records.</p>
      <div class="stats analytics-stats">${cards
        .map(([label, value]) => `<div class="card st"><b>${value}</b><span>${escapeHtml(label)}</span></div>`)
        .join("")}</div>
      <div class="card analytics-note">
        <h2>Registration and attendance metrics unavailable</h2>
        <p>Registration totals, trends, attendance, and ticket revenue are not shown because this project has no registration or check-in records. No sample statistics are being substituted.</p>
      </div>`;
  }

  GG.managementViews = {
    renderAttendees,
    renderTickets,
    renderAnalytics,
  };
})(window.GatherGrid);
