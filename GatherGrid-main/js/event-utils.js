/*
 * GatherGrid – event phase (upcoming / live / completed) and list filtering.
 */
(function (GG) {
  // Local Date for the end (or start) of an event; null when the event has no date.
  function boundary(event, which) {
    const date = which === "end" ? event.endDate || event.date : event.date;
    if (!date) return null;
    const time = (which === "end" ? event.endTime : event.startTime || event.time) || (which === "end" ? "23:59" : "00:00");
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = /^\d{2}:\d{2}$/.test(time) ? time.split(":").map(Number) : which === "end" ? [23, 59] : [0, 0];
    return new Date(y, m - 1, d, hh, mm);
  }

  GG.eventPhase = function (event) {
    if (event.status === "draft") return "draft";
    const start = boundary(event, "start");
    const end = boundary(event, "end");
    const now = new Date();
    if (end && end < now) return "completed";
    if (start && start <= now) return "live";
    return "upcoming";
  };

  GG.PHASE_LABELS = { draft: "Draft", upcoming: "Upcoming", live: "Happening now", completed: "Completed" };

  // filters: { q, category, format, access, when: all | open | upcoming | completed }
  GG.filterEvents = function (events, filters) {
    const q = (filters.q || "").trim().toLowerCase();
    return events.filter((event) => {
      const phase = GG.eventPhase(event);
      if (q) {
        const haystack = [event.title, event.description, event.venue, event.city, event.organizerName, (event.tags || []).join(" ")]
          .join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (filters.category && filters.category !== "all" && event.category !== filters.category) return false;
      if (filters.format && filters.format !== "all" && event.format !== filters.format) return false;
      if (filters.access && filters.access !== "all" && event.kind !== filters.access) return false;
      if (filters.when === "open" && phase === "completed") return false;
      if (filters.when === "upcoming" && phase !== "upcoming") return false;
      if (filters.when === "completed" && phase !== "completed") return false;
      return true;
    });
  };

  GG.filterBarHtml = function (prefix, filters, withWhen) {
    const opt = (value, label, current) => `<option value="${value}"${current === value ? " selected" : ""}>${label}</option>`;
    const cats = ["Workshop", "Seminar", "Hackathon", "Conference", "Sports", "Entertainment", "Other"];
    return `<div class="filter-bar" role="search" data-filter-bar="${prefix}">
      <input class="in" type="search" data-filter="q" placeholder="Search title, venue, tags…" aria-label="Search events" value="${GG.escapeHtml(filters.q || "")}">
      <select class="in" data-filter="category" aria-label="Category">${opt("all", "All categories", filters.category)}${cats.map((c) => opt(c, c, filters.category)).join("")}</select>
      <select class="in" data-filter="format" aria-label="Format">${opt("all", "Any format", filters.format)}${opt("physical", "Physical", filters.format)}${opt("online", "Online", filters.format)}${opt("hybrid", "Hybrid", filters.format)}</select>
      <select class="in" data-filter="access" aria-label="Entry">${opt("all", "Free & paid", filters.access)}${opt("Registration", "Free", filters.access)}${opt("Tickets", "Paid", filters.access)}</select>
      ${withWhen ? `<select class="in" data-filter="when" aria-label="When">${opt("open", "Upcoming & live", filters.when)}${opt("upcoming", "Upcoming only", filters.when)}${opt("completed", "Completed", filters.when)}${opt("all", "All dates", filters.when)}</select>` : ""}
    </div>`;
  };
})(window.GatherGrid);
