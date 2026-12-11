/*
 * GatherGrid – published event and draft lists with organizer actions.
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;

  function noticeHtml() {
    const notice = state.eventsNotice
      ? `<div class="ok" role="status">${escapeHtml(state.eventsNotice)}</div>`
      : "";
    state.eventsNotice = "";
    return notice;
  }

  function render() {
    const events = state.events.filter((event) => event.status !== "draft");
    const list = events.length
      ? `<div class="evs">${events.map((event) => GG.renderEventCard(event, true)).join("")}</div>`
      : state.events.some((event) => event.status === "draft")
        ? '<div class="card empty"><p>No published events yet. Resume a draft or create an event.</p><a class="btn btn-o" href="#drafts">View drafts</a> <a class="btn btn-p" href="#create">Create event</a></div>'
        : GG.EMPTY_EVENTS_HTML;
    byId("p-events").innerHTML =
      `<h1 tabindex="-1">Published events</h1><p>Manage your published events.</p>${noticeHtml()}<div class="event-list">${list}</div>`;
  }

  function renderDrafts() {
    const drafts = state.events.filter((event) => event.status === "draft");
    const list = drafts.length
      ? `<div class="evs">${drafts
          .map(
            (event) => `<article class="card ev">
              <span class="chip draft-chip">Draft</span>
              <h3>${escapeHtml(event.title || "Untitled draft")}</h3>
              <p>${escapeHtml(event.category || "Category not set")} · ${escapeHtml(event.date || "Date not set")}${event.endDate && event.endDate !== event.date ? ` – ${escapeHtml(event.endDate)}` : ""}</p>
              <div class="act">
                <button class="btn btn-o sm" data-edit="${escapeHtml(event.id)}">Resume editing</button>
                <button class="btn btn-o sm" data-delete="${escapeHtml(event.id)}">${state.pendingDeleteId === event.id ? "Confirm delete" : "Delete"}</button>
              </div>
            </article>`,
          )
          .join("")}</div>`
      : '<div class="card empty"><p>No drafts yet. Save an event as a draft to continue later.</p><a class="btn btn-p" href="#create">Create event</a></div>';
    byId("p-drafts").innerHTML =
      `<h1 tabindex="-1">Drafts</h1><p>Resume an unfinished event or remove a draft.</p>${noticeHtml()}<div class="event-list">${list}</div>`;
  }

  function renderPosted() {
    const allEvents = GG.data.loadPublishedEvents();
    const myEmail = state.currentUser.email.toLowerCase();
    const myEvents = allEvents.filter(
      (event) => event.ownerEmail.toLowerCase() === myEmail,
    );
    const scope = state.postedScope === "mine" ? "mine" : "all";
    const events = scope === "mine" ? myEvents : allEvents;
    const cards = events
      .map((event) => {
        const isMine = event.ownerEmail.toLowerCase() === myEmail;
        const image = isMine && state.coverImages[event.id]
          ? `<div class="post-media"><img src="${escapeHtml(state.coverImages[event.id])}" alt="${escapeHtml(event.title)}"></div>`
          : '<div class="post-media post-media-placeholder" aria-hidden="true"></div>';
        const place =
          event.format === "online"
            ? "Online event"
            : [event.venue, event.city].filter(Boolean).join(" · ");
        const access =
          event.kind === "Tickets"
            ? `Paid tickets · ${escapeHtml(event.currency)} ${Number(event.price || (event.tickets[0] && event.tickets[0].price) || 0).toLocaleString()}`
            : "Free registration";
        const dateRange = [
          event.date,
          event.endDate && event.endDate !== event.date ? event.endDate : "",
        ].filter(Boolean).join(" – ");
        const timeRange = [event.startTime || event.time, event.endTime]
          .filter(Boolean)
          .join("–");
        const schedule = [dateRange, timeRange]
          .filter(Boolean)
          .map(escapeHtml)
          .join(" · ");
        return `<article class="post-card">
          ${image}
          <div class="post-header">
            <span class="chip">${escapeHtml(event.category || "Event")}</span>
            <span class="post-owner">${isMine ? "Your event" : escapeHtml(event.organizerName)}</span>
          </div>
          <h2 class="post-title">${escapeHtml(event.title || "Untitled event")}</h2>
          <div class="post-body">
            ${event.description ? `<p class="post-desc">${escapeHtml(event.description)}</p>` : ""}
            <div class="post-meta">
              ${schedule ? `<span>${schedule}</span>` : ""}
              <span>${escapeHtml(place || "Location to be announced")}</span>
              <span>${escapeHtml(event.kind === "Tickets" ? "Ticketed" : "Registration")} · ${Number(event.capacity) || 0} seats</span>
            </div>
          </div>
          <div class="post-foot">
            <button type="button" class="btn btn-p post-price-pill" data-post-act="${escapeHtml(event.id)}">${access}</button>
            <span class="post-notice" id="post-notice-${escapeHtml(event.id)}" aria-live="polite"></span>
          </div>
        </article>`;
      })
      .join("");
    const content = cards
      ? `<div class="posts-feed">${cards}</div>`
      : scope === "mine" && allEvents.length
        ? '<div class="card empty"><p>You have not posted an event yet.</p><a class="btn btn-p" href="#create">Create event</a></div>'
        : '<div class="card empty"><p>No published events are saved in this browser yet.</p><a class="btn btn-p" href="#create">Create event</a></div>';
    byId("p-posted").innerHTML =
      `<h1 tabindex="-1">Posted events</h1>
      <p>Browse published events saved in this browser, or filter to your own.</p>
      <div class="posted-toolbar">
        <div class="posted-filters" role="group" aria-label="Filter posted events">
          <button type="button" class="posted-filter" data-post-scope="all" aria-pressed="${scope === "all"}">All events <span>${allEvents.length}</span></button>
          <button type="button" class="posted-filter" data-post-scope="mine" aria-pressed="${scope === "mine"}">My events <span>${myEvents.length}</span></button>
        </div>
        <span class="posted-count" aria-live="polite">${events.length} ${events.length === 1 ? "event" : "events"}</span>
      </div>
      ${content}`;
  }

  function renderCurrentList() {
    if (location.hash === "#drafts") renderDrafts();
    else render();
  }

  function handleDelete(id) {
    if (state.pendingDeleteId !== id) {
      state.pendingDeleteId = id;
      renderCurrentList();
      return;
    }

    const removed = GG.data.findEvent(id);
    if (!removed) return;
    const remaining = state.events.filter((event) => event.id !== id);
    try {
      GG.data.saveEvents(remaining);
    } catch (error) {
      state.pendingDeleteId = null;
      state.appNotice = `Could not delete the event: ${error.message}`;
      GG.showAppNotice(state.appNotice);
      renderCurrentList();
      return;
    }
    state.events = remaining;
    state.pendingDeleteId = null;
    try {
      GG.data.logActivity(`Deleted ${removed.status === "draft" ? "draft" : "event"} "${removed.title || "Untitled"}"`);
    } catch (error) {
      state.appNotice = `The event was deleted, but activity history could not be updated: ${error.message}`;
      GG.showAppNotice(state.appNotice);
    }
    state.eventsNotice = removed.status === "draft" ? "Draft deleted." : "Event deleted.";
    if (state.coverImages[id]) {
      GG.imageStore.remove(id).catch((error) => {
        state.appNotice = `The event was deleted, but its cover image could not be removed: ${error.message}`;
        GG.showAppNotice(state.appNotice);
      });
    }
    renderCurrentList();
  }

  async function duplicateEvent(id) {
    const original = GG.data.findEvent(id);
    if (!original) return;
    const sourceTitle = original.title || "Untitled event";
    const duplicate = {
      ...original,
      id: GG.data.nextEventId(),
      title: `${sourceTitle.slice(0, 93)} (Copy)`,
      status: "draft",
      tags: [...(original.tags || [])],
      tickets: (original.tickets || []).map((ticket) => ({ ...ticket })),
      attendeeFields: { ...(original.attendeeFields || {}) },
      customQuestions: [...(original.customQuestions || [])],
    };
    try {
      GG.data.saveEvents([duplicate, ...state.events]);
    } catch (error) {
      GG.showAppNotice(`Could not duplicate the event: ${error.message}`);
      return;
    }
    state.events.unshift(duplicate);
    if (state.coverImages[id]) {
      try {
        await GG.imageStore.copy(id, duplicate.id);
      } catch (error) {
        state.appNotice = `The draft was created, but its cover image could not be copied: ${error.message}`;
        GG.showAppNotice(state.appNotice);
      }
    }
    try {
      GG.data.logActivity(`Duplicated "${original.title || "Untitled event"}" as a draft`);
    } catch (error) {
      state.appNotice = `The draft was created, but activity history could not be updated: ${error.message}`;
      GG.showAppNotice(state.appNotice);
    }
    state.eventsNotice = "Event duplicated as a draft.";
    location.hash = "drafts";
  }

  function handleClick(event) {
    const scopeButton = event.target.closest("[data-post-scope]");
    if (scopeButton) {
      state.postedScope = scopeButton.dataset.postScope === "mine" ? "mine" : "all";
      renderPosted();
      return;
    }

    const previewButton = event.target.closest("[data-post-act]");
    if (previewButton) {
      const eventRecord = GG.data.findEvent(Number(previewButton.dataset.postAct));
      const notice = byId(`post-notice-${previewButton.dataset.postAct}`);
      if (eventRecord && notice) {
        notice.textContent =
          eventRecord.kind === "Tickets"
            ? `Audience preview: tickets from ${eventRecord.currency} ${Number(eventRecord.price || 0).toLocaleString()}.`
            : "Audience preview: free registration.";
      }
      return;
    }

    const button = event.target.closest("[data-edit], [data-delete], [data-duplicate]");
    if (!button) return;

    if (button.dataset.edit) GG.createEvent.beginEdit(Number(button.dataset.edit));
    else if (button.dataset.duplicate) duplicateEvent(Number(button.dataset.duplicate));
    else handleDelete(Number(button.dataset.delete));
  }

  GG.eventsView = {
    render,
    renderDrafts,
    renderPosted,
    init() {
      byId("p-events").addEventListener("click", handleClick);
      byId("p-drafts").addEventListener("click", handleClick);
      byId("p-posted").addEventListener("click", handleClick);
    },
  };
})(window.GatherGrid);
