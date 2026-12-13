/*
 * GatherGrid – shared app state and the data layer (users, events, activity history).
 *
 * Data is stored per organizer in localStorage:
 *   gg-users          every account
 *   gg-ev-<email>     that organizer's events
 *   gg-hi-<email>     that organizer's activity history (latest 50)
 *
 * Older versions stored short field names (t, d, tm...). The normalize* functions
 * accept both shapes so existing saved data keeps working.
 */
(function (GG) {
  const HISTORY_LIMIT = 50;

  const state = {
    users: [],
    currentUser: null,
    events: [],
    history: [],
    coverImages: {}, // eventId -> object URL backed by IndexedDB.
    postedScope: "all",
    loginNotice: "", // one-time message shown on the login screen (e.g. after sign up)
    eventsNotice: "", // one-time message shown on the Published events screen
    pendingDeleteId: null, // event waiting for a second click to confirm deletion
    appNotice: "", // one-time organizer-app warning or storage notice
  };

  function normalizeUser(raw) {
    return {
      name: raw.name !== undefined ? raw.name : raw.n,
      email: raw.email !== undefined ? raw.email : raw.e,
      password: raw.password !== undefined ? raw.password : raw.p,
    };
  }

  function normalizeEvent(raw) {
    const event =
      raw.title !== undefined
        ? raw
        : {
            id: raw.id,
            title: raw.t,
            description: raw.desc,
            venue: raw.v,
            date: raw.d,
            time: raw.tm,
            capacity: raw.c,
            kind: raw.k,
            price: raw.pr,
          };
    const ticketed = event.kind === "Tickets" || event.kind === "paid";
    return {
      ...event,
      status: event.status === "draft" ? "draft" : "published",
      category: event.category || "Other",
      tags: Array.isArray(event.tags) ? event.tags : [],
      eventType: event.eventType || "Professional",
      organizerName: event.organizerName || "",
      organizerEmail: event.organizerEmail || "",
      format: event.format || "physical",
      address: event.address || "",
      city: event.city || "",
      meetingLink: event.meetingLink || "",
      endDate: event.endDate !== undefined ? event.endDate : event.date || "",
      startTime: event.startTime || event.time || "",
      endTime: event.endTime || "",
      timezone:
        event.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      registrationOpens: event.registrationOpens || "",
      registrationCloses: event.registrationCloses || "",
      minAttendees: Number(event.minAttendees) || 0,
      approvalMode: event.approvalMode || "automatic",
      attendeeFields: {
        fullName: true,
        email: true,
        phone: false,
        organization: false,
        ...(event.attendeeFields || {}),
      },
      customQuestions: Array.isArray(event.customQuestions)
        ? event.customQuestions
        : [],
      kind: ticketed ? "Tickets" : "Registration",
      currency: event.currency || "PKR",
      tickets: Array.isArray(event.tickets)
        ? event.tickets
        : ticketed && Number(event.price) > 0
          ? [
              {
                id: "standard",
                name: "Standard",
                price: Number(event.price),
                quantity: Number(event.capacity) || 0,
                salesOpen: "",
                salesClose: "",
              },
            ]
          : [],
      price: Number(event.price) || 0,
      time: event.startTime || event.time || "",
    };
  }

  function normalizeHistoryEntry(raw) {
    return {
      time: raw.time !== undefined ? raw.time : raw.t,
      message: raw.message !== undefined ? raw.message : raw.m,
    };
  }

  const eventsKey = () => "gg-ev-" + state.currentUser.email;
  const historyKey = () => "gg-hi-" + state.currentUser.email;
  const nextEventId = () => {
    const ids = new Set(state.events.map((event) => String(event.id)));
    let id = Date.now();
    while (ids.has(String(id))) id++;
    return id;
  };

  GG.state = state;

  GG.data = {
    loadUsers() {
      state.users = GG.storage.load("gg-users", []).map(normalizeUser);
    },

    saveUsers() {
      GG.storage.save("gg-users", state.users);
    },

    // Restore the session after a page refresh.
    restoreSession() {
      const email = GG.storage.getSessionEmail();
      state.currentUser = state.users.find((user) => user.email === email) || null;
      if (state.currentUser) GG.data.loadOrganizerData();
    },

    loadOrganizerData() {
      state.events = GG.storage.load(eventsKey(), []).map(normalizeEvent);
      state.history = GG.storage.load(historyKey(), []).map(normalizeHistoryEntry);
    },

    loadPublishedEvents() {
      return state.users.flatMap((user) =>
        GG.storage
          .load("gg-ev-" + user.email, [])
          .map(normalizeEvent)
          .filter((event) => event.status !== "draft")
          .map((event) => ({
            ...event,
            ownerEmail: user.email,
            organizerName: event.organizerName || user.name,
          })),
      );
    },

    saveEvents(events = state.events) {
      GG.storage.save(eventsKey(), events);
    },

    logActivity(message) {
      state.history.unshift({ time: new Date().toLocaleString(), message });
      state.history = state.history.slice(0, HISTORY_LIMIT);
      GG.storage.save(historyKey(), state.history);
    },

    findEvent(id) {
      return state.events.find((event) => event.id === id);
    },

    nextEventId,
  };
})(window.GatherGrid);
