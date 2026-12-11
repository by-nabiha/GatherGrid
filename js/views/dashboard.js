/*
 * GatherGrid – Dashboard: welcome banner, event metrics, calendar, and recent activity.
 */
(function (GG) {
  const { byId, escapeHtml, state, todayISO } = GG;

  // Which month the calendar shows, and which day (if any) is selected.
  const calendar = {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    selectedDay: "",
  };

  const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
  const pad2 = (number) => ("0" + number).slice(-2);

  // Count events per day of the visible month, split by registration vs tickets.
  function countEventsByDay(monthPrefix) {
    const counts = {};
    state.events.forEach((event) => {
      if (event.status === "draft" || !event.date || event.date.slice(0, 8) !== monthPrefix) return;
      const day = Number(event.date.slice(8));
      const entry = (counts[day] = counts[day] || { registration: 0, tickets: 0 });
      if (event.kind === "Tickets") entry.tickets++;
      else entry.registration++;
    });
    return counts;
  }

  function renderDay(day, monthPrefix, counts) {
    const key = monthPrefix + pad2(day);
    const todayClass = key === todayISO() ? " td" : "";
    const entry = counts[day];
    const total = entry ? entry.registration + entry.tickets : 0;

    if (!total) return `<span class="dy${todayClass}"><span class="day-number">${day}</span></span>`;

    const selectedClass = calendar.selectedDay === key ? " sel" : "";
    const label = `${day}, ${total} ${total > 1 ? "events" : "event"}${entry.registration && entry.tickets ? ", registration and ticketed" : entry.tickets ? ", ticketed" : ", registration"}`;
    const markers = [
      entry.registration ? '<i class="event-marker registration-marker"></i>' : "",
      entry.tickets ? '<i class="event-marker ticket-marker"></i>' : "",
    ].join("");
    return `<button type="button" class="dy event-day${todayClass}${selectedClass}" data-day="${key}" aria-label="${label}"><span class="day-number">${day}</span><span class="event-markers" aria-hidden="true">${markers}</span></button>`;
  }

  function renderSelectedDayDetails() {
    if (!calendar.selectedDay) return "";
    const rows = state.events
      .filter((event) => event.status !== "draft" && event.date === calendar.selectedDay)
      .map(
        (event) =>
          `<p><b>${escapeHtml(event.title)}</b> · ${escapeHtml(event.time)} · ${escapeHtml(event.venue)}</p>`,
      )
      .join("");
    return `<div class="dl" role="status">${rows}</div>`;
  }

  function renderCalendar() {
    const firstOfMonth = new Date(calendar.year, calendar.month, 1);
    const daysInMonth = new Date(calendar.year, calendar.month + 1, 0).getDate();
    const monthPrefix = `${calendar.year}-${pad2(calendar.month + 1)}-`;
    const counts = countEventsByDay(monthPrefix);
    const monthName = firstOfMonth.toLocaleString(undefined, { month: "long" });

    const weekdayHeaders = WEEKDAY_LETTERS.map(
      (letter) => `<span class="wd" aria-hidden="true">${letter}</span>`,
    ).join("");
    const leadingBlanks = "<span></span>".repeat(firstOfMonth.getDay());
    let days = "";
    for (let day = 1; day <= daysInMonth; day++) days += renderDay(day, monthPrefix, counts);

    return `<div class="card cal">
      <div class="ch2"><b>Event Calendar</b><a href="#events">See events</a></div>
      <div class="cn">
        <button type="button" class="cb" data-cal="-1" aria-label="Previous month">‹</button>
        <span>${monthName} <strong>${calendar.year}</strong></span>
        <button type="button" class="cb" data-cal="1" aria-label="Next month">›</button>
      </div>
      <div class="cg">${weekdayHeaders}${leadingBlanks}${days}</div>
      ${renderSelectedDayDetails()}
      <div class="lg"><i class="cb1"></i><span>Registration</span><i class="cb2"></i><span>Tickets</span></div>
    </div>`;
  }

  function renderStats() {
    const published = state.events.filter((event) => event.status !== "draft");
    const drafts = state.events.filter((event) => event.status === "draft");
    const stats = [
      {
        label: "Published events",
        value: published.length,
        color: "var(--green)",
        icon: "list",
        className: "st-featured",
        summary: published.length
          ? "Your live events at a glance."
          : "Your published events will appear here.",
      },
      {
        label: "Upcoming & live",
        value: published.filter((event) => GG.eventPhase(event) !== "completed").length,
        color: "var(--yellow)",
        icon: "calendar",
        className: "st-upcoming",
      },
      {
        label: "Ticketed events",
        value: published.filter((event) => event.kind === "Tickets").length,
        color: "var(--purple)",
        icon: "ticket",
        className: "st-ticketed",
      },
      {
        label: "Total seats",
        value: published.reduce((sum, event) => sum + (Number(event.capacity) || 0), 0),
        color: "var(--peach)",
        icon: "users",
        className: "st-seats",
      },
      {
        label: "Drafts",
        value: drafts.length,
        color: "var(--yellow)",
        icon: "edit",
        className: "st-drafts",
      },
    ];

    return stats
      .map(
        (stat) => `<div class="card st ${stat.className}">
          <div class="si" style="background:color-mix(in srgb,${stat.color} 24%,var(--card))" aria-hidden="true">${GG.icon(stat.icon)}</div>
          <b>${stat.value}</b><span>${stat.label}</span>
          ${stat.summary ? `<small>${stat.summary}</small>` : ""}
        </div>`,
      )
      .join("");
  }

  function renderRecentEvents(published) {
    if (!published.length && state.events.some((event) => event.status === "draft")) {
      return '<div class="card empty"><p>No published events yet. Continue working on your saved draft.</p><a class="btn btn-o" href="#drafts">View drafts</a></div>';
    }
    if (!published.length) return GG.EMPTY_EVENTS_HTML;
    const cards = published
      .slice(0, 4)
      .map((event) => GG.renderEventCard(event))
      .join("");
    return `<div class="evs one">${cards}</div>`;
  }

  function renderRecentActivity() {
    if (!state.history.length) {
      return '<div class="card empty"><p>No activity yet.</p></div>';
    }
    return `<ul class="hist dashboard-history">${state.history
      .slice(0, 4)
      .map((entry) => `<li>${escapeHtml(entry.message)}<small>${escapeHtml(entry.time)}</small></li>`)
      .join("")}</ul>`;
  }

  function render() {
    const firstName = state.currentUser.name.split(" ")[0];
    const publishedEvents = state.events.filter((event) => event.status !== "draft");
    const recentEventsCardClass = publishedEvents.length
      ? ""
      : " card dashboard-recent-empty";
    byId("p-dashboard").innerHTML = `
      <div class="wb">
        <div><h1 tabindex="-1">Welcome, ${escapeHtml(firstName)}</h1><p>Here is an overview of your events.</p></div>
      </div>
      <div class="stats">${renderStats()}</div>
      <div class="dg">
        ${renderCalendar()}
        <div class="dash-recent">
          <section class="dashboard-recent-events${recentEventsCardClass}" aria-labelledby="recent-events-heading">
            <div class="dash-section-heading"><h2 id="recent-events-heading">Recent events</h2><a href="#events">View all</a></div>
            ${renderRecentEvents(publishedEvents)}
          </section>
          <section class="dashboard-activity" aria-labelledby="activity-heading">
            <div class="dash-section-heading"><h2 id="activity-heading">Recent activity</h2><a href="#history">History</a></div>
            ${renderRecentActivity()}
          </section>
        </div>
      </div>`;
  }

  // Re-render, then put keyboard focus back on the button that was just used.
  function renderAndRefocus(selector) {
    render();
    const target = document.querySelector(selector);
    if (target) target.focus();
  }

  function handleClick(event) {
    const monthButton = event.target.closest("[data-cal]");
    if (monthButton) {
      const step = Number(monthButton.dataset.cal);
      calendar.month += step;
      if (calendar.month < 0) {
        calendar.month = 11;
        calendar.year--;
      }
      if (calendar.month > 11) {
        calendar.month = 0;
        calendar.year++;
      }
      calendar.selectedDay = "";
      renderAndRefocus(`[data-cal="${step}"]`);
      return;
    }

    const dayButton = event.target.closest("[data-day]");
    if (dayButton) {
      const day = dayButton.dataset.day;
      calendar.selectedDay = calendar.selectedDay === day ? "" : day;
      renderAndRefocus(`[data-day="${day}"]`);
    }
  }

  GG.dashboard = {
    render,
    init() {
      byId("p-dashboard").addEventListener("click", handleClick);
    },
  };
})(window.GatherGrid);
