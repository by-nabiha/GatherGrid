/*
 * GatherGrid – the event card used on the dashboard (read-only) and Published events (with actions).
 */
(function (GG) {
  const { escapeHtml, state } = GG;

  GG.renderEventCard = function (event, withActions) {
    const isTicketed = event.kind === "Tickets";
    const cover = state.coverImages[event.id];
    const eventId = escapeHtml(event.id);
    const price = isTicketed
      ? ` · From ${escapeHtml(event.currency || "USD")} ${escapeHtml(event.price)}`
      : "";
    const phase = GG.eventPhase(event);
    const regs = withActions ? GG.regs.forEvent(state.currentUser.email, event.id) : [];
    const seats = withActions ? GG.regs.availability(event, regs) : null;
    const regLine = withActions
      ? `<br>${seats.taken} registered · ${seats.left} seats left`
      : "";
    const deleteLabel = state.pendingDeleteId === event.id ? "Confirm delete" : "Delete";

    const actions = withActions
      ? `<div class="act">
           <button class="btn btn-o sm" data-copy-link="${eventId}">Copy sign-up link</button>
           <button class="btn btn-o sm" data-edit="${eventId}">Edit</button>
           <button class="btn btn-o sm" data-duplicate="${eventId}">Duplicate</button>
           <button class="btn btn-o sm" data-delete="${eventId}">${deleteLabel}</button>
         </div>`
      : "";
    const location =
      event.format === "online"
        ? "Online"
        : event.format === "hybrid"
          ? `Hybrid · ${event.venue || "Venue TBD"}`
          : event.venue || "Venue TBD";
    const time = [event.startTime || event.time, event.endTime]
      .filter(Boolean)
      .join("–");
    const dateRange = [
      event.date,
      event.endDate && event.endDate !== event.date ? event.endDate : "",
    ].filter(Boolean).join(" – ");

    return `<article class="card ev">
      ${cover ? `<img src="${escapeHtml(cover)}" alt="">` : ""}
      <span class="chip" style="background:${isTicketed ? "var(--purple)" : "var(--green)"}">${escapeHtml(event.category || event.kind)}</span>
      <span class="chip state-chip phase-${phase}">${GG.PHASE_LABELS[phase]}</span>
      <h3>${escapeHtml(event.title)}</h3>
      <p>${escapeHtml(dateRange)} · ${escapeHtml(time)} (${escapeHtml(event.timezone || "")})<br>${escapeHtml(location)} · ${escapeHtml(event.capacity)} seats${price}${regLine}</p>
      <details class="event-details">
        <summary>View details</summary>
        <p>${escapeHtml(event.description || "")}</p>
        ${event.address || event.city ? `<p>${escapeHtml([event.address, event.city].filter(Boolean).join(", "))}</p>` : ""}
        ${event.organizerName ? `<p>Organizer: ${escapeHtml(event.organizerName)}</p>` : ""}
        ${event.tags && event.tags.length ? `<p>Tags: ${escapeHtml(event.tags.join(", "))}</p>` : ""}
        ${event.registrationOpens || event.registrationCloses ? `<p>Registration window: ${escapeHtml(event.registrationOpens || "Not set")} – ${escapeHtml(event.registrationCloses || "Not set")}</p>` : ""}
        ${event.meetingLink ? `<p>Meeting link: ${escapeHtml(event.meetingLink)}</p>` : ""}
        ${event.tickets && event.tickets.length ? `<ul>${event.tickets.map((ticket) => `<li>${escapeHtml(ticket.name)} · ${escapeHtml(event.currency || "USD")} ${escapeHtml(ticket.price)} · ${escapeHtml(ticket.quantity)} available</li>`).join("")}</ul>` : ""}
      </details>
      ${actions}
    </article>`;
  };

  // Shown on the dashboard and Published events when the organizer has nothing yet.
  GG.EMPTY_EVENTS_HTML =
    '<div class="card empty"><p>No events yet. Create your first event in a few simple steps.</p>' +
    '<a class="btn btn-p" href="#create">Create event</a></div>';
})(window.GatherGrid);
