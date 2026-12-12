/*
 * GatherGrid – published event and draft lists with organizer actions.
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;

  function noticeHtml() {
    if (state.eventsNotice) GG.toast({ type: "success", title: state.eventsNotice });
    state.eventsNotice = "";
    return "";
  }

  const ownFilters = { q: "", category: "all", format: "all", access: "all", when: "all" };
  const postedFilters = { q: "", category: "all", format: "all", access: "all", when: "open" };

  function ownListHtml() {
    const all = state.events.filter((event) => event.status !== "draft");
    const events = GG.filterEvents(all, ownFilters);
    return events.length
      ? `<div class="evs">${events.map((event) => GG.renderEventCard(event, true)).join("")}</div>`
      : '<div class="card empty"><p>No events match your search or filters.</p></div>';
  }

  function render() {
    const events = state.events.filter((event) => event.status !== "draft");
    const list = events.length
      ? `${GG.filterBarHtml("own", ownFilters, true)}<div id="own-results">${ownListHtml()}</div>`
      : state.events.some((event) => event.status === "draft")
        ? '<div class="card empty"><p>No published events yet. Resume a draft or create an event.</p><a class="btn btn-o" href="#drafts">View drafts</a> <a class="btn btn-p" href="#create">Create event</a></div>'
        : GG.EMPTY_EVENTS_HTML;
    byId("p-events").innerHTML =
      `<h1 tabindex="-1">My events</h1><p>Manage your published events and share their sign-up links.</p>${noticeHtml()}<div class="event-list">${list}</div>`;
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

  const signupLink = (ownerEmail, id) =>
    `#register/${encodeURIComponent(ownerEmail)}/${id}`;

  function postedFeedHtml(allEvents, myEmail, scope) {
    const base = scope === "mine" ? allEvents.filter((e) => e.ownerEmail.toLowerCase() === myEmail) : allEvents;
    const events = GG.filterEvents(base, postedFilters);
    const cards = events
      .map((event) => {
        const isMine = event.ownerEmail.toLowerCase() === myEmail;
        const phase = GG.eventPhase(event);
        const image = isMine && state.coverImages[event.id]
          ? `<div class="post-media"><img src="${escapeHtml(state.coverImages[event.id])}" alt="${escapeHtml(event.title)}"></div>`
          : '<div class="post-media post-media-placeholder" aria-hidden="true"></div>';
        const place = event.format === "online" ? "Online event" : [event.venue, event.city].filter(Boolean).join(" · ");
        const access =
          event.kind === "Tickets"
            ? `Tickets from ${escapeHtml(event.currency)} ${Number(event.price || (event.tickets[0] && event.tickets[0].price) || 0).toLocaleString()}`
            : "Free registration";
        const dateRange = [event.date, event.endDate && event.endDate !== event.date ? event.endDate : ""].filter(Boolean).join(" – ");
        const timeRange = [event.startTime || event.time, event.endTime].filter(Boolean).join("–");
        const schedule = [dateRange, timeRange].filter(Boolean).map(escapeHtml).join(" · ");
        const regs = GG.regs.forEvent(event.ownerEmail, event.id);
        const closed = GG.regs.closedReason(event, regs);
        const left = GG.regs.availability(event, regs).left;
        const action = closed
          ? `<span class="post-closed">${escapeHtml(closed)}</span>`
          : `<a class="btn btn-p post-price-pill" href="${signupLink(event.ownerEmail, event.id)}">Register · ${access}</a>`;
        return `<article class="post-card">
          ${image}
          <div class="post-header">
            <span class="chip">${escapeHtml(event.category || "Event")}</span>
            <span class="chip phase-chip phase-${phase}">${GG.PHASE_LABELS[phase]}</span>
            <span class="post-owner">${isMine ? "Your event" : escapeHtml(event.organizerName)}</span>
          </div>
          <h2 class="post-title">${escapeHtml(event.title || "Untitled event")}</h2>
          <div class="post-body">
            ${event.description ? `<p class="post-desc">${escapeHtml(event.description)}</p>` : ""}
            <div class="post-meta">
              ${schedule ? `<span>${schedule}</span>` : ""}
              <span>${escapeHtml(place || "Location to be announced")}</span>
              <span>${escapeHtml(event.kind === "Tickets" ? "Ticketed" : "Free")} · ${left} of ${Number(event.capacity) || 0} seats left</span>
            </div>
          </div>
          <div class="post-foot">${action}</div>
        </article>`;
      })
      .join("");
    const count = `${events.length} ${events.length === 1 ? "event" : "events"}`;
    const content = cards
      ? `<div class="posts-feed">${cards}</div>`
      : base.length
        ? '<div class="card empty"><p>No events match your search or filters.</p></div>'
        : scope === "mine"
          ? '<div class="card empty"><p>You have not posted an event yet.</p><a class="btn btn-p" href="#create">Create event</a></div>'
          : '<div class="card empty"><p>No published events are saved in this browser yet.</p><a class="btn btn-p" href="#create">Create event</a></div>';
    return { content, count };
  }

  function renderPosted() {
    const allEvents = GG.data.loadPublishedEvents();
    const myEmail = state.currentUser.email.toLowerCase();
    const myCount = allEvents.filter((e) => e.ownerEmail.toLowerCase() === myEmail).length;
    const scope = state.postedScope === "mine" ? "mine" : "all";
    const feed = postedFeedHtml(allEvents, myEmail, scope);
    byId("p-posted").innerHTML =
      `<h1 tabindex="-1">Browse events</h1>
      <p>Find published events saved in this browser and register for them.</p>
      <div class="posted-toolbar">
        <div class="posted-filters" role="group" aria-label="Show events from">
          <button type="button" class="posted-filter" data-post-scope="all" aria-pressed="${scope === "all"}">All events <span>${allEvents.length}</span></button>
          <button type="button" class="posted-filter" data-post-scope="mine" aria-pressed="${scope === "mine"}">My events <span>${myCount}</span></button>
        </div>
        <span class="posted-count" id="posted-count" aria-live="polite">${feed.count}</span>
      </div>
      ${GG.filterBarHtml("posted", postedFilters, true)}
      <div id="posted-results">${feed.content}</div>`;
  }

  function refreshFiltered(bar) {
    if (bar === "posted") {
      const allEvents = GG.data.loadPublishedEvents();
      const feed = postedFeedHtml(allEvents, state.currentUser.email.toLowerCase(), state.postedScope === "mine" ? "mine" : "all");
      byId("posted-results").innerHTML = feed.content;
      byId("posted-count").textContent = feed.count;
    } else {
      byId("own-results").innerHTML = ownListHtml();
    }
  }

  function handleFilter(event) {
    const input = event.target.closest("[data-filter]");
    const bar = input && input.closest("[data-filter-bar]");
    if (!bar) return;
    const target = bar.dataset.filterBar === "posted" ? postedFilters : ownFilters;
    target[input.dataset.filter] = input.value;
    refreshFiltered(bar.dataset.filterBar);
  }

  async function copyLink(id) {
    const link = location.href.split("#")[0] + signupLink(state.currentUser.email, id);
    try {
      await navigator.clipboard.writeText(link);
      GG.toast({ type: "success", title: "Sign-up link copied", items: [{ text: "It works in this browser only (this prototype has no server)." }] });
    } catch (error) {
      GG.toast({ type: "info", title: "Copy this sign-up link", items: [{ text: link }], timeout: 15000 });
    }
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
      const owner = state.currentUser.email;
      GG.regs.save(owner, GG.regs.load(owner).filter((r) => r.eventId !== id));
    } catch (error) {
      /* registrations are best-effort here; the event itself is already deleted */
    }
    try {
      GG.data.logActivity(`Deleted ${removed.status === "draft" ? "draft" : "event"} "${removed.title || "Untitled"}"`);
    } catch (error) {
      state.appNotice = `The event was deleted, but activity history could not be updated: ${error.message}`;
      GG.showAppNotice(state.appNotice);
    }
    state.eventsNotice = removed.status === "draft" ? `Draft deleted: “${removed.title || "Untitled"}”` : `Event deleted: “${removed.title || "Untitled"}”`;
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
    state.eventsNotice = "Event duplicated as a draft. Edit the dates before publishing.";
    location.hash = "drafts";
  }

  function handleClick(event) {
    const scopeButton = event.target.closest("[data-post-scope]");
    if (scopeButton) {
      state.postedScope = scopeButton.dataset.postScope === "mine" ? "mine" : "all";
      renderPosted();
      return;
    }

    const linkButton = event.target.closest("[data-copy-link]");
    if (linkButton) {
      copyLink(Number(linkButton.dataset.copyLink));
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
      ["p-events", "p-posted"].forEach((id) => {
        byId(id).addEventListener("input", handleFilter);
        byId(id).addEventListener("change", handleFilter);
      });
    },
  };
})(window.GatherGrid);
