/*
 * GatherGrid – create, edit, draft, preview, and publish organizer events.
 */
(function (GG) {
  const { byId, escapeHtml, state, todayISO } = GG;
  const TICKETS = "Tickets";
  const MAX_COVER_SIZE = 5 * 1024 * 1024;
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const VENUE_OPTIONS = [
    "AHA Auditorium",
    "Faculty Club",
    "Guest House",
    "Cafe Lawn",
    "FCSE/FEE",
    "Sports Complex",
    "New Academic Block Lab 1",
    "New Academic Block Lab 2",
    "New Academic Block Lab 3",
  ];
  const FORMAT_LABELS = {
    physical: "Physical",
    online: "Online",
    hybrid: "Hybrid",
  };
  let dirty = false;
  let editingId = null;
  let editRequested = false;
  let pendingCover = null;
  let pendingCoverUrl = "";
  let removeCover = false;
  let customQuestions = [];
  let scheduleConfirmed = false;
  let endTimeTouched = false;
  let selectingEndDate = false;
  let visibleVenueOptions = [];
  let activeVenueOption = -1;
  let calendar = {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    selectedDate: "",
    selectedEndDate: "",
    selectedTime: "3:00 PM",
    query: "",
  };

  function selectedAccessType() {
    return document.querySelector("input[name=access-type]:checked").value;
  }

  function isTicketed() {
    return selectedAccessType() === TICKETS;
  }

  function field(id) {
    return byId(id).value.trim();
  }

  function closeVenueOptions() {
    const input = byId("event-venue");
    byId("venue-options").hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeVenueOption = -1;
  }

  function renderVenueOptions() {
    const input = byId("event-venue");
    const list = byId("venue-options");
    const query = input.value.trim().toLowerCase();
    visibleVenueOptions = VENUE_OPTIONS.filter((venue) =>
      venue.toLowerCase().includes(query),
    );
    activeVenueOption = -1;
    list.innerHTML = visibleVenueOptions
      .map(
        (venue, index) => `<button
          class="ce-venue-option"
          type="button"
          role="option"
          tabindex="-1"
          id="venue-option-${index}"
          data-venue-option="${index}"
          aria-selected="false"
        >${escapeHtml(venue)}</button>`,
      )
      .join("");
    list.hidden = visibleVenueOptions.length === 0;
    input.setAttribute("aria-expanded", String(!list.hidden));
    input.removeAttribute("aria-activedescendant");
  }

  function setActiveVenueOption(index) {
    if (!visibleVenueOptions.length) return;
    const options = [...byId("venue-options").querySelectorAll(".ce-venue-option")];
    activeVenueOption = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      const active = optionIndex === activeVenueOption;
      option.setAttribute("aria-selected", String(active));
      option.classList.toggle("active", active);
    });
    const input = byId("event-venue");
    input.setAttribute("aria-activedescendant", options[activeVenueOption].id);
    options[activeVenueOption].scrollIntoView({ block: "nearest" });
  }

  function chooseVenueOption(index) {
    const venue = visibleVenueOptions[index];
    if (!venue) return;
    const input = byId("event-venue");
    input.value = venue;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    closeVenueOptions();
    input.focus();
  }

  function handleVenueKeydown(event) {
    const list = byId("venue-options");
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (list.hidden) renderVenueOptions();
      if (visibleVenueOptions.length) {
        const nextIndex =
          event.key === "ArrowDown"
            ? activeVenueOption + 1
            : activeVenueOption < 0
              ? visibleVenueOptions.length - 1
              : activeVenueOption - 1;
        setActiveVenueOption(nextIndex);
        event.preventDefault();
      }
      return;
    }
    if (event.key === "Enter" && !list.hidden && activeVenueOption >= 0) {
      chooseVenueOption(activeVenueOption);
      event.preventDefault();
    } else if (event.key === "Escape" && !list.hidden) {
      closeVenueOptions();
      event.preventDefault();
    } else if (event.key === "Tab") {
      closeVenueOptions();
    }
  }

  function syncTicketDrafts() {
    return [...byId("ticket-list").querySelectorAll(".ticket-row")].map((row) => ({
      name: row.querySelector('[data-ticket-field="name"]').value.trim(),
      price: Number(row.querySelector('[data-ticket-field="price"]').value),
      quantity: Number(row.querySelector('[data-ticket-field="quantity"]').value),
      salesOpen: row.querySelector('[data-ticket-field="salesOpen"]').value,
      salesClose: row.querySelector('[data-ticket-field="salesClose"]').value,
    }));
  }

  function renderTickets(tickets) {
    const list = byId("ticket-list");
    list.innerHTML = tickets
      .map(
        (ticket, index) => `<fieldset class="ticket-row" data-ticket-index="${index}">
          <div class="ticket-heading"><legend>Ticket ${index + 1}</legend><button class="text-button" type="button" data-remove-ticket="${index}">Remove</button></div>
          <div class="form-grid">
            <div><label for="ticket-name-${index}">Ticket name <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="ticket-name-${index}" data-ticket-field="name" value="${escapeHtml(ticket.name || "")}" maxlength="60" aria-required="true"></div>
            <div><label for="ticket-price-${index}">Ticket price <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="ticket-price-${index}" data-ticket-field="price" type="number" min="1" step="1" value="${Number(ticket.price) || ""}" aria-required="true"></div>
            <div><label for="ticket-quantity-${index}">Available quantity <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="ticket-quantity-${index}" data-ticket-field="quantity" type="number" min="1" step="1" value="${Number(ticket.quantity) || ""}" aria-required="true"></div>
            <div><label for="ticket-open-${index}">Sales open <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="ticket-open-${index}" data-ticket-field="salesOpen" type="date" value="${escapeHtml(ticket.salesOpen || "")}" aria-required="true"></div>
            <div><label for="ticket-close-${index}">Sales close <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="ticket-close-${index}" data-ticket-field="salesClose" type="date" value="${escapeHtml(ticket.salesClose || "")}" aria-required="true"></div>
          </div>
        </fieldset>`,
      )
      .join("");
  }

  function syncQuestions() {
    customQuestions = [...byId("custom-questions").querySelectorAll("[data-question]")].map(
      (input) => input.value.trim(),
    );
  }

  function renderQuestions() {
    byId("custom-questions").innerHTML = customQuestions
      .map(
        (question, index) => `<div class="question-row">
          <label for="custom-question-${index}">Custom question ${index + 1}</label>
          <div><input class="in" id="custom-question-${index}" data-question="${index}" maxlength="120" value="${escapeHtml(question)}">
          <button class="text-button" type="button" data-remove-question="${index}">Remove</button></div>
        </div>`,
      )
      .join("");
  }

  function setFormatFields() {
    closeVenueOptions();
    const format = byId("event-format").value;
    document.querySelectorAll(".format-fields").forEach((group) => {
      group.hidden = !group.dataset.format.split(" ").includes(format);
    });
  }

  function showStep(step) {
    byId("wizard-error").textContent = "";
    if (step === 4) renderReview();
  }

  // Collects every problem with the form (not just the first), each with a fix hint
  // and the id of the field to focus. Used by Publish and shown in the side pop-up.
  function collectProblems() {
    const problems = [];
    const add = (text, hint, focus) => problems.push({ text, hint, focus });
    const format = byId("event-format").value;
    const original = editingId ? GG.data.findEvent(editingId) : null;
    const currency = original ? original.currency : "PKR";
    const date = field("event-date");
    const endDate = field("event-end-date");

    if (!field("event-title")) add("Event title is missing", "Give your event a short, clear name.", "event-title");
    if (!field("event-description")) add("Description is missing", "Tell attendees what the event is about.", "event-description");
    if (!field("organizer-name")) add("Organizer name is missing", "Attendees see this as the host.", "organizer-name");
    if (!EMAIL_PATTERN.test(field("organizer-email"))) add("Organizer email is not valid", "Use a format like name@example.com.", "organizer-email");

    if (format !== "online") {
      if (!field("event-venue")) add("Venue is missing", "Pick one from the list or type your own.", "event-venue");
    }
    if (format !== "physical") {
      if (!field("event-meeting-link")) add("Online meeting link is missing", "Paste your Zoom, Meet or Teams link.", "event-meeting-link");
      else if (!/^https?:\/\//i.test(field("event-meeting-link")) || !byId("event-meeting-link").validity.valid) {
        add("Meeting link is not valid", "It must start with http:// or https://.", "event-meeting-link");
      }
    }

    if (!date || !endDate) {
      add("Date range not chosen", "Click a start and an end date on the calendar.", "ce-search");
    } else {
      if (date < todayISO() && !(original && original.date === date)) add("Start date is in the past", "Pick today or a later date.", "ce-search");
      if (endDate < date) add("End date is before the start date", "Pick an end date on or after the start.", "ce-search");
      else if (endDate < todayISO() && !(original && original.endDate === endDate)) add("End date is in the past", "Pick today or a later date.", "ce-search");
    }
    if (!field("event-start-time") || !field("event-end-time")) {
      add("Start or end time missing", "Choose both times in the Date & time panel.", "event-end-time");
    } else if (date && endDate === date && field("event-end-time") <= field("event-start-time")) {
      add("End time must be after the start time", "For a one-day event, move the end time later.", "event-end-time");
    }
    if (date && endDate && field("event-start-time") && field("event-end-time") && !scheduleConfirmed) {
      add("Date & time not confirmed", "Press “Confirm date & time” under the calendar.", "ce-confirm");
    }
    if (!field("event-timezone")) add("Time zone is missing", "For example Asia/Karachi.", "event-timezone");
    else {
      try {
        new Intl.DateTimeFormat(undefined, { timeZone: field("event-timezone") });
      } catch {
        add("Time zone is not valid", "Use a name like Asia/Karachi or UTC.", "event-timezone");
      }
    }

    const opens = field("registration-opens");
    const closes = field("registration-closes");
    if (date && opens && opens > date) add("Registration opens after the event", "Open registration on or before the event date.", "registration-opens");
    if (opens && closes && closes < opens) add("Registration closes before it opens", "Move the closing date later.", "registration-closes");
    if (date && closes && closes > date) add("Registration closes after the event starts", "Close registration on or before the event date.", "registration-closes");

    const capacity = Number(byId("event-capacity").value);
    const capacityOk = Number.isInteger(capacity) && capacity >= 1;
    const taken = editingId ? GG.regs.availability(original, GG.regs.forEvent(state.currentUser.email, editingId)) : null;
    if (capacityOk && taken && capacity < taken.taken) add(`Capacity is below the ${taken.taken} people already registered`, "Raise the capacity or cancel some registrations first.", "event-capacity");
    if (!capacityOk) add("Capacity must be 1 or more", "Enter a whole number of seats.", "event-capacity");
    syncQuestions();
    customQuestions.forEach((question, i) => {
      if (!question) add(`Custom question ${i + 1} is empty`, "Type the question or remove it.", `custom-question-${i}`);
    });

    if (isTicketed()) {
      const tickets = syncTicketDrafts();
      if (!tickets.length) add("No ticket category", "Press “Add ticket” and fill it in.", "add-ticket");
      tickets.forEach((t, i) => {
        const n = i + 1;
        if (!t.name) add(`Ticket ${n} needs a name`, "For example Standard or Student.", `ticket-name-${i}`);
        if (!Number.isInteger(t.price) || t.price < 1) add(`Ticket ${n} needs a price`, `Whole number, at least 1 ${currency}.`, `ticket-price-${i}`);
        if (!Number.isInteger(t.quantity) || t.quantity < 1) add(`Ticket ${n} needs a quantity`, "Whole number, at least 1.", `ticket-quantity-${i}`);
        else if (taken && taken.byTicket[i] && t.quantity < taken.byTicket[i].sold) add(`Ticket ${n} quantity is below the ${taken.byTicket[i].sold} already sold`, "Raise the quantity.", `ticket-quantity-${i}`);
        if (!t.salesOpen || !t.salesClose) add(`Ticket ${n} needs sales dates`, "Set when sales open and close.", `ticket-open-${i}`);
        else {
          if (t.salesClose < t.salesOpen) add(`Ticket ${n} closes before it opens`, "Move the closing date later.", `ticket-close-${i}`);
          if (date && (t.salesOpen > date || t.salesClose > date)) add(`Ticket ${n} sales run past the event date`, "Sales must end on or before the event date.", `ticket-close-${i}`);
        }
      });
      if (capacityOk && tickets.reduce((sum, t) => sum + (t.quantity || 0), 0) > capacity) {
        add("Ticket quantities exceed capacity", "Lower a ticket quantity or raise the capacity.", "event-capacity");
      }
    }
    return problems;
  }

  function markInvalid(problems) {
    document.querySelectorAll("#p-create [aria-invalid=true]").forEach((node) => node.removeAttribute("aria-invalid"));
    problems.forEach((problem) => {
      const node = byId(problem.focus);
      if (node && node.matches("input, select, textarea")) node.setAttribute("aria-invalid", "true");
    });
  }

  function reportProblems(problems, action) {
    markInvalid(problems);
    byId("wizard-error").textContent = problems.length
      ? `${problems.length} ${problems.length === 1 ? "thing needs" : "things need"} fixing before you can ${action}.`
      : "";
    if (!problems.length) return;
    GG.toast({
      type: "error",
      title: `Can't ${action} yet: ${problems.length} ${problems.length === 1 ? "thing" : "things"} to fix`,
      items: problems.map((p) => ({ text: p.text, hint: p.hint, focus: p.focus })),
    });
    const first = byId(problems[0].focus);
    if (first) first.focus({ preventScroll: false });
  }

  function collectEvent(status) {
    syncQuestions();
    const tickets = isTicketed() ? syncTicketDrafts() : [];
    const original = editingId ? GG.data.findEvent(editingId) : null;
    const startTime = field("event-start-time");
    const kind = isTicketed() ? TICKETS : "Registration";
    const attendeeFields = {};
    document.querySelectorAll('input[name="attendee-field"]').forEach((input) => {
      attendeeFields[input.value] = input.checked;
    });

    return {
      id: editingId || GG.data.nextEventId(),
      status,
      title: field("event-title"),
      description: field("event-description"),
      category: field("event-category"),
      tags: field("event-tags")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      eventType: field("event-type"),
      organizerName: field("organizer-name"),
      organizerEmail: field("organizer-email").toLowerCase(),
      format: byId("event-format").value,
      venue: field("event-venue"),
      address: original ? original.address : "",
      city: original ? original.city : "",
      meetingLink: field("event-meeting-link"),
      date: field("event-date"),
      endDate: field("event-end-date"),
      startTime,
      endTime: field("event-end-time"),
      time: startTime,
      timezone: field("event-timezone"),
      registrationOpens: byId("registration-opens").value,
      registrationCloses: byId("registration-closes").value,
      capacity: Number(byId("event-capacity").value) || 0,
      approvalMode: byId("approval-mode").value,
      attendeeFields,
      customQuestions: customQuestions.filter(Boolean),
      kind,
      currency: original ? original.currency : "PKR",
      tickets,
      price: tickets.length ? tickets[0].price : 0,
    };
  }

  function eventRows(event) {
    const location =
      event.format === "online"
        ? "Online"
        : event.format === "hybrid"
          ? `Hybrid · ${event.venue}`
          : event.venue;
    const attendeeLabels = Object.entries(event.attendeeFields || {})
      .filter(([, enabled]) => enabled)
      .map(([name]) => ({ fullName: "Full name", email: "Email", phone: "Phone", organization: "University / organization" })[name])
      .filter(Boolean)
      .join(", ");
    const ticketText = event.tickets.length
      ? event.tickets.map((ticket) => `${ticket.name}: ${event.currency} ${ticket.price} · ${ticket.quantity}`).join("; ")
      : "Free registration";
    return [
      ["Category", `${event.category} · ${event.eventType}`],
      ["Tags", event.tags.join(", ") || "None"],
      ["Organizer", `${event.organizerName} · ${event.organizerEmail}`],
      ["Format", `${FORMAT_LABELS[event.format]} · ${location}`],
      ...(event.meetingLink ? [["Meeting link", event.meetingLink]] : []),
      ["Schedule", `${formatDateNice(event.date)}${event.endDate && event.endDate !== event.date ? ` – ${formatDateNice(event.endDate)}` : ""} · ${event.startTime}–${event.endTime} (${event.timezone})`],
      ["Registration", `${event.registrationOpens || "Not set"} – ${event.registrationCloses || "Not set"}`],
      ["Capacity", `${event.capacity} maximum`],
      ["Approval", event.approvalMode === "manual" ? "Manual" : "Automatic"],
      ["Attendee information", attendeeLabels || "None selected"],
      ["Tickets", ticketText],
      ["Custom questions", event.customQuestions.join("; ") || "None"],
    ];
  }

  function renderReview() {
    const event = collectEvent("published");
    const cover = pendingCover
      ? pendingCoverUrl
      : state.coverImages[event.id];
    byId("review-container").innerHTML = `
      ${cover ? `<img class="review-cover" src="${escapeHtml(cover)}" alt="">` : ""}
      <h2>${escapeHtml(event.title || "Untitled event")}</h2>
      <p class="review-description">${escapeHtml(event.description || "No description yet.")}</p>
      <dl class="rv">${eventRows(event)
        .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`)
        .join("")}</dl>`;
  }

  function updateDescriptionCount() {
    byId("description-count").textContent =
      `${byId("event-description").value.length} / 500`;
  }

  function formatDateNice(iso) {
    if (!iso) return "";
    const [year, month, day] = iso.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function to24Hour(time) {
    const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time);
    if (!match) return "";
    let hour = Number(match[1]);
    if (match[3].toUpperCase() === "PM" && hour !== 12) hour += 12;
    if (match[3].toUpperCase() === "AM" && hour === 12) hour = 0;
    return `${String(hour).padStart(2, "0")}:${match[2]}`;
  }

  function to12Hour(time) {
    const [hour, minute] = time.split(":").map(Number);
    const suffix = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
  }

  function normalizeDisplayTime(time) {
    time = time.trim();
    if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(time)) {
      const match = /^(\d{1,2}:\d{2})\s*(AM|PM)$/i.exec(time);
      return `${match[1]} ${match[2].toUpperCase()}`;
    }
    return /^\d{2}:\d{2}$/.test(time) ? to12Hour(time) : "3:00 PM";
  }

  function updateEndTimeForStart(startTime) {
    const endTime = byId("event-end-time");
    const currentStart = byId("event-start-time").value;
    if (!endTimeTouched || !endTime.value || endTime.value <= currentStart) {
      const [hour, minute] = startTime.split(":").map(Number);
      endTime.value = `${String((hour + 1) % 24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    }
  }

  function updateScheduleNote() {
    const note = byId("ce-confirm-note");
    const confirmButton = byId("ce-confirm");
    const startDateLabel = byId("ce-selected-start-date");
    const endDateLabel = byId("ce-selected-end-date");
    startDateLabel.textContent = calendar.selectedDate
      ? formatDateNice(calendar.selectedDate)
      : "Choose date";
    endDateLabel.textContent = calendar.selectedEndDate
      ? formatDateNice(calendar.selectedEndDate)
      : "Choose end date";
    const dateRange = calendar.selectedDate
      ? `${formatDateNice(calendar.selectedDate)}${calendar.selectedEndDate && calendar.selectedEndDate !== calendar.selectedDate ? ` – ${formatDateNice(calendar.selectedEndDate)}` : ""}`
      : "Select a start date";
    if (scheduleConfirmed) {
      note.textContent = `Confirmed: ${dateRange} · ${calendar.selectedTime}–${to12Hour(byId("event-end-time").value)}`;
      confirmButton.textContent = "Confirmed ✓";
    } else {
      note.textContent = "";
      confirmButton.textContent = "Confirm date & time";
    }
  }

  function renderEventCalendar() {
    const firstOfMonth = new Date(calendar.year, calendar.month, 1);
    const daysInMonth = new Date(calendar.year, calendar.month + 1, 0).getDate();
    const prefix = `${calendar.year}-${String(calendar.month + 1).padStart(2, "0")}-`;
    const query = calendar.query.trim().toLowerCase();
    const queryDay = /^\d{1,2}$/.test(query) ? Number(query) : 0;
    byId("ce-month-label").textContent = `${MONTHS[calendar.month]} ${calendar.year}`;

    let html = WEEKDAYS
      .map((day) => `<span class="ce-wd" aria-hidden="true">${day}</span>`)
      .join("");
    html += "<span></span>".repeat(firstOfMonth.getDay());

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${prefix}${String(day).padStart(2, "0")}`;
      const isPast = date < todayISO();
      const classes = [
        "ce-day",
        date === todayISO() ? "td" : "",
        date === calendar.selectedDate ? "sel" : "",
        date === calendar.selectedDate ? "start" : "",
        date === calendar.selectedEndDate ? "sel" : "",
        date === calendar.selectedEndDate ? "end" : "",
        calendar.selectedDate &&
        calendar.selectedEndDate &&
        date > calendar.selectedDate &&
        date < calendar.selectedEndDate
          ? "in-range"
          : "",
        queryDay === day ? "match" : "",
      ].filter(Boolean).join(" ");
      const selected = date === calendar.selectedDate || date === calendar.selectedEndDate;
      html += `<button type="button" class="${classes}" data-ceday="${date}"${isPast ? " disabled" : ""} aria-label="${formatDateNice(date)}${date === calendar.selectedDate ? ", start date" : ""}${date === calendar.selectedEndDate ? ", end date" : ""}" aria-pressed="${selected}">${day}</button>`;
    }

    byId("ce-cal-grid").innerHTML = html;
    byId("event-date").value = calendar.selectedDate;
    byId("event-end-date").value = calendar.selectedEndDate;
    byId("event-start-time").value = to24Hour(calendar.selectedTime);
    byId("ctm-custom").value = to24Hour(calendar.selectedTime);
    updateScheduleNote();
  }

  function selectEventTime(time) {
    calendar.selectedTime = time;
    scheduleConfirmed = false;
    byId("event-start-time").value = to24Hour(time);
    updateEndTimeForStart(byId("event-start-time").value);
    renderEventCalendar();
    byId("wizard-error").textContent = "";
  }

  function handleCalendarSearch() {
    const query = byId("ce-search").value.trim();
    calendar.query = query;
    if (/^\d{4}-\d{2}-\d{2}$/.test(query)) {
      const [year, month, day] = query.split("-").map(Number);
      const validDate = new Date(year, month - 1, day);
      const isValid =
        validDate.getFullYear() === year &&
        validDate.getMonth() === month - 1 &&
        validDate.getDate() === day &&
        query >= todayISO();
      if (isValid) {
        calendar.year = year;
        calendar.month = month - 1;
        calendar.selectedDate = query;
        calendar.selectedEndDate = "";
        selectingEndDate = true;
        scheduleConfirmed = false;
      }
    } else if (query.length >= 3) {
      const month = MONTHS.findIndex((name) =>
        name.toLowerCase().startsWith(query.toLowerCase()),
      );
      if (month >= 0) {
        calendar.month = month;
        if (calendar.year === new Date().getFullYear() && month < new Date().getMonth()) {
          calendar.year++;
        }
      }
    }
    renderEventCalendar();
  }

  function handleCalendarClick(event) {
    const dateButton = event.target.closest("[data-ceday]");
    if (!dateButton || dateButton.disabled) return;
    const selectedDate = dateButton.dataset.ceday;
    if (!selectingEndDate) {
      calendar.selectedDate = selectedDate;
      calendar.selectedEndDate = "";
      selectingEndDate = true;
    } else if (selectedDate < calendar.selectedDate) {
      calendar.selectedDate = selectedDate;
      calendar.selectedEndDate = "";
    } else {
      calendar.selectedEndDate = selectedDate;
      selectingEndDate = false;
    }
    scheduleConfirmed = false;
    byId("wizard-error").textContent = "";
    renderEventCalendar();
  }

  function changeCalendarMonth(amount) {
    const firstDay = new Date(calendar.year, calendar.month + amount, 1);
    calendar.year = firstDay.getFullYear();
    calendar.month = firstDay.getMonth();
    calendar.query = "";
    byId("ce-search").value = "";
    renderEventCalendar();
  }

  function updateCoverPreview(url) {
    const preview = byId("event-cover-preview");
    preview.src = url || "";
    byId("event-cover-tools").hidden = !url;
  }

  function resetForm() {
    [
      "event-title", "event-description", "event-tags", "organizer-name",
      "organizer-email", "event-venue",
      "event-meeting-link", "event-date", "event-end-date", "event-start-time", "event-end-time",
      "registration-opens", "registration-closes", "event-capacity",
    ].forEach((id) => {
      byId(id).value = "";
    });
    byId("event-category").value = "Workshop";
    byId("event-type").value = "Professional";
    byId("event-format").value = "physical";
    byId("organizer-name").value = state.currentUser.name || "";
    byId("organizer-email").value = state.currentUser.email || "";
    byId("event-timezone").value = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    byId("approval-mode").value = "automatic";
    document.querySelector("input[name=access-type][value=Registration]").checked = true;
    document.querySelectorAll('input[name="attendee-field"]').forEach((input) => {
      input.checked = input.value === "fullName" || input.value === "email";
    });
    byId("event-cover").value = "";
    byId("price-wrapper").hidden = true;
    pendingCover = null;
    if (pendingCoverUrl) URL.revokeObjectURL(pendingCoverUrl);
    pendingCoverUrl = "";
    removeCover = false;
    customQuestions = [];
    renderQuestions();
    renderTickets([]);
    updateCoverPreview("");
    updateDescriptionCount();
    const today = todayISO();
    calendar = {
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)) - 1,
      selectedDate: "",
      selectedEndDate: "",
      selectedTime: "3:00 PM",
      query: "",
    };
    selectingEndDate = false;
    byId("ce-search").value = "";
    byId("event-date").value = "";
    byId("event-end-date").value = "";
    byId("event-start-time").value = "15:00";
    byId("event-end-time").value = "16:00";
    endTimeTouched = false;
    scheduleConfirmed = false;
    renderEventCalendar();
    setFormatFields();
    byId("create-heading").textContent = "Create event";
    showStep(1);
  }

  function fillFormFromEvent() {
    const event = GG.data.findEvent(editingId);
    if (!event) {
      resetForm();
      return;
    }
    byId("event-title").value = event.title || "";
    byId("event-description").value = event.description || "";
    byId("event-category").value = event.category || "Other";
    byId("event-tags").value = (event.tags || []).join(", ");
    byId("event-type").value = event.eventType || "Professional";
    byId("organizer-name").value = event.organizerName || state.currentUser.name;
    byId("organizer-email").value = event.organizerEmail || state.currentUser.email;
    byId("event-format").value = event.format || "physical";
    byId("event-venue").value = event.venue || "";
    byId("event-meeting-link").value = event.meetingLink || "";
    byId("event-timezone").value = event.timezone || "UTC";
    byId("registration-opens").value = event.registrationOpens || "";
    byId("registration-closes").value = event.registrationCloses || "";
    byId("event-capacity").value = event.capacity || "";
    byId("approval-mode").value = event.approvalMode || "automatic";
    document.querySelector(`input[name=access-type][value="${event.kind}"]`).checked = true;
    byId("price-wrapper").hidden = event.kind !== TICKETS;
    document.querySelectorAll('input[name="attendee-field"]').forEach((input) => {
      input.checked = Boolean(event.attendeeFields && event.attendeeFields[input.value]);
    });
    customQuestions = [...(event.customQuestions || [])];
    renderQuestions();
    renderTickets(
      (event.tickets || []).map((ticket) => ({
        ...ticket,
        salesOpen: ticket.salesOpen || event.registrationOpens || event.date || todayISO(),
        salesClose: ticket.salesClose || event.date || "",
      })),
    );
    pendingCover = null;
    if (pendingCoverUrl) URL.revokeObjectURL(pendingCoverUrl);
    pendingCoverUrl = "";
    removeCover = false;
    byId("event-cover").value = "";
    updateCoverPreview(state.coverImages[event.id] || "");
    updateDescriptionCount();
    setFormatFields();
    calendar = {
      year: Number((event.date || todayISO()).slice(0, 4)),
      month: Number((event.date || todayISO()).slice(5, 7)) - 1,
      selectedDate: event.date || "",
      selectedEndDate: event.endDate || event.date || "",
      selectedTime: normalizeDisplayTime(event.startTime || event.time || ""),
      query: "",
    };
    selectingEndDate = false;
    byId("event-start-time").value = to24Hour(calendar.selectedTime);
    byId("event-end-time").value = "";
    if (/^\d{2}:\d{2}$/.test(event.endTime || "")) {
      byId("event-end-time").value = event.endTime;
      endTimeTouched = true;
    } else {
      endTimeTouched = false;
      updateEndTimeForStart(byId("event-start-time").value);
    }
    byId("ce-search").value = "";
    scheduleConfirmed = Boolean(event.date && (event.endDate || event.date) && (event.startTime || event.time));
    renderEventCalendar();
    byId("create-heading").textContent =
      event.status === "draft" ? "Resume draft" : "Edit event";
    showStep(1);
  }

  async function saveEvent(status) {
    const event = collectEvent(status);
    const original = editingId ? GG.data.findEvent(editingId) : null;
    if (status === "draft" && original && original.status !== "draft") {
      event.id = GG.data.nextEventId();
    }
    try {
      const nextEvents = [...state.events];
      const existing = nextEvents.findIndex((item) => item.id === event.id);
      if (existing >= 0) nextEvents[existing] = event;
      else nextEvents.unshift(event);
      GG.data.saveEvents(nextEvents);
      state.events = nextEvents;

      const warnings = [];
      try {
        if (pendingCover) await GG.imageStore.save(event.id, pendingCover);
        else if (removeCover && original && event.id === original.id) {
          await GG.imageStore.remove(event.id);
        } else if (
          status === "draft" &&
          original &&
          event.id !== original.id &&
          state.coverImages[original.id]
        ) {
          await GG.imageStore.copy(original.id, event.id);
        }
      } catch (error) {
        warnings.push(`The event was saved, but its cover image could not be saved: ${error.message}`);
      }

      const verb =
        status === "draft"
          ? "Saved draft"
          : original && original.status === "published"
            ? "Edited"
            : original && original.status === "draft"
              ? "Published draft"
              : "Created and published";
      try {
        GG.data.logActivity(`${verb} "${event.title || "Untitled event"}"`);
      } catch (error) {
        warnings.push(`The event was saved, but its activity history could not be updated: ${error.message}`);
      }
      editingId = null;
      pendingCover = null;
      if (pendingCoverUrl) URL.revokeObjectURL(pendingCoverUrl);
      pendingCoverUrl = "";
      removeCover = false;
      state.appNotice = warnings.join(" ");
      dirty = false;
      GG.toast({
        type: "success",
        title: status === "draft" ? `Draft saved: “${event.title}”` : `Event published: “${event.title}”`,
        items: [],
      });
      location.hash = status === "draft" ? "drafts" : "events";
    } catch (error) {
      byId("wizard-error").textContent = `Could not save this event: ${error.message}`;
      GG.toast({
        type: "error",
        title: "Could not save this event",
        items: [{ text: error.message, hint: "Your browser storage may be full or blocked. Free some space and try again." }],
      });
    }
  }

  function openPreview() {
    renderReview();
    const dialog = byId("event-preview");
    byId("event-preview-content").innerHTML = byId("review-container").innerHTML;
    dialog.showModal();
  }

  function handleTicketClick(event) {
    const removeButton = event.target.closest("[data-remove-ticket]");
    if (!removeButton) return;
    const tickets = syncTicketDrafts();
    tickets.splice(Number(removeButton.dataset.removeTicket), 1);
    renderTickets(tickets);
  }

  function handleQuestionClick(event) {
    const removeButton = event.target.closest("[data-remove-question]");
    if (!removeButton) return;
    syncQuestions();
    customQuestions.splice(Number(removeButton.dataset.removeQuestion), 1);
    renderQuestions();
  }

  function init() {
    const createPane = byId("p-create");
    createPane.addEventListener("input", (event) => {
      dirty = true;
      if (event.target.getAttribute && event.target.getAttribute("aria-invalid") === "true") {
        event.target.removeAttribute("aria-invalid");
      }
    });
    createPane.addEventListener("click", (event) => {
      if (event.target.closest("[data-ceday], [data-time], #add-ticket, #add-question, [data-remove-ticket], [data-remove-question]")) dirty = true;
    });
    byId("wizard-next").addEventListener("click", () => {
      const problems = collectProblems();
      reportProblems(problems, "publish");
      if (!problems.length) saveEvent("published");
    });
    byId("wizard-save-draft").addEventListener("click", () => {
      if (!field("event-title")) {
        reportProblems([{ text: "Event title is missing", hint: "A draft needs at least a title so you can find it later.", focus: "event-title" }], "save a draft");
        return;
      }
      saveEvent("draft");
    });
    byId("wizard-preview").addEventListener("click", openPreview);
    byId("preview-close").addEventListener("click", () => byId("event-preview").close());
    byId("event-preview").addEventListener("click", (event) => {
      if (event.target === byId("event-preview")) byId("event-preview").close();
    });

    byId("event-format").addEventListener("change", setFormatFields);
    const venueInput = byId("event-venue");
    const venueOptions = byId("venue-options");
    venueInput.addEventListener("focus", renderVenueOptions);
    venueInput.addEventListener("input", renderVenueOptions);
    venueInput.addEventListener("keydown", handleVenueKeydown);
    venueInput.addEventListener("blur", closeVenueOptions);
    venueOptions.addEventListener("mousedown", (event) => {
      if (event.target.closest(".ce-venue-option")) event.preventDefault();
    });
    venueOptions.addEventListener("click", (event) => {
      const option = event.target.closest("[data-venue-option]");
      if (option) chooseVenueOption(Number(option.dataset.venueOption));
    });
    byId("event-description").addEventListener("input", updateDescriptionCount);
    byId("event-end-time").addEventListener("input", () => {
      endTimeTouched = true;
      scheduleConfirmed = false;
      updateScheduleNote();
    });
    byId("ce-prev-m").addEventListener("click", () => changeCalendarMonth(-1));
    byId("ce-next-m").addEventListener("click", () => changeCalendarMonth(1));
    byId("ce-search").addEventListener("input", handleCalendarSearch);
    byId("ce-cal-grid").addEventListener("click", handleCalendarClick);
    byId("ctm-custom").addEventListener("input", (event) => {
      const value = event.target.value;
      if (value) selectEventTime(to12Hour(value));
    });
    byId("ce-confirm").addEventListener("click", () => {
      if (!calendar.selectedDate || calendar.selectedDate < todayISO()) {
        byId("wizard-error").textContent = "Choose an available start date on the calendar.";
        return;
      }
      if (!calendar.selectedEndDate) {
        byId("wizard-error").textContent = "Choose an end date on the calendar.";
        return;
      }
      if (calendar.selectedEndDate < calendar.selectedDate) {
        byId("wizard-error").textContent = "The event end date cannot be before its start date.";
        return;
      }
      if (!byId("event-start-time").value) {
        byId("wizard-error").textContent = "Select a start time.";
        return;
      }
      if (!byId("event-end-time").value) {
        byId("wizard-error").textContent = "Select an end time.";
        return;
      }
      if (
        calendar.selectedEndDate === calendar.selectedDate &&
        byId("event-end-time").value <= byId("event-start-time").value
      ) {
        byId("wizard-error").textContent = "For a same-day event, the end time must be after its start time.";
        return;
      }
      scheduleConfirmed = true;
      byId("event-date").value = calendar.selectedDate;
      byId("event-end-date").value = calendar.selectedEndDate;
      updateScheduleNote();
      byId("wizard-error").textContent = "";
    });
    byId("add-question").addEventListener("click", () => {
      syncQuestions();
      customQuestions.push("");
      renderQuestions();
      byId(`custom-question-${customQuestions.length - 1}`).focus();
    });
    byId("custom-questions").addEventListener("click", handleQuestionClick);
    byId("add-ticket").addEventListener("click", () => {
      const tickets = syncTicketDrafts();
      tickets.push({
        name: "",
        price: "",
        quantity: "",
        salesOpen: byId("registration-opens").value || todayISO(),
        salesClose: byId("event-date").value,
      });
      renderTickets(tickets);
    });
    byId("ticket-list").addEventListener("click", handleTicketClick);
    document.querySelectorAll("input[name=access-type]").forEach((radio) => {
      radio.addEventListener("change", () => {
        const ticketed = isTicketed();
        byId("price-wrapper").hidden = !ticketed;
        if (ticketed && !byId("ticket-list").children.length) {
          renderTickets([{
            name: "Standard",
            price: "",
            quantity: "",
            salesOpen: byId("registration-opens").value || todayISO(),
            salesClose: byId("event-date").value,
          }]);
        }
      });
    });
    byId("event-cover").addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/") || file.size > MAX_COVER_SIZE) {
        byId("wizard-error").textContent = "Choose an image file smaller than 5 MB.";
        event.target.value = "";
        return;
      }
      pendingCover = file;
      if (pendingCoverUrl) URL.revokeObjectURL(pendingCoverUrl);
      pendingCoverUrl = URL.createObjectURL(file);
      removeCover = false;
      updateCoverPreview(pendingCoverUrl);
      byId("wizard-error").textContent = "";
    });
    byId("event-cover-remove").addEventListener("click", () => {
      pendingCover = null;
      if (pendingCoverUrl) URL.revokeObjectURL(pendingCoverUrl);
      pendingCoverUrl = "";
      removeCover = true;
      byId("event-cover").value = "";
      updateCoverPreview("");
    });
    byId("event-date").min = todayISO();
    renderEventCalendar();
    setFormatFields();
  }

  function open() {
    if (editRequested) fillFormFromEvent();
    else {
      editingId = null;
      resetForm();
    }
    editRequested = false;
    dirty = false;
  }

  function beginEdit(id) {
    editingId = id;
    editRequested = true;
    location.hash = "create";
  }

  GG.createEvent = { open, beginEdit, init, isDirty: () => dirty && !byId("p-create").hidden };
})(window.GatherGrid);
