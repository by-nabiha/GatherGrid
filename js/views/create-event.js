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
  const FORMAT_LABELS = {
    physical: "Physical",
    online: "Online",
    hybrid: "Hybrid",
  };
  let editingId = null;
  let editRequested = false;
  let pendingCover = null;
  let pendingCoverUrl = "";
  let removeCover = false;
  let customQuestions = [];
  let scheduleConfirmed = false;
  let endTimeTouched = false;
  let selectingEndDate = false;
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
    const format = byId("event-format").value;
    document.querySelectorAll(".format-fields").forEach((group) => {
      group.hidden = !group.dataset.format.split(" ").includes(format);
    });
  }

  function showStep(step) {
    byId("wizard-error").textContent = "";
    if (step === 4) renderReview();
  }

  function validateStep(step) {
    if (step === 1) {
      if (!field("event-title")) return "Enter an event title.";
      if (!field("event-description")) return "Add an event description.";
      if (!field("organizer-name")) return "Enter the organizer name.";
      if (!EMAIL_PATTERN.test(field("organizer-email"))) {
        return "Enter a valid organizer contact email.";
      }
    }

    if (step === 2) {
      const format = byId("event-format").value;
      if (format !== "online" && !field("event-venue")) return "Enter a venue name.";
      if (format !== "online" && !field("event-address")) return "Enter the venue address.";
      if (format !== "online" && !field("event-city")) return "Enter the venue city.";
      if (format !== "physical" && !field("event-meeting-link")) {
        return "Enter the online meeting link.";
      }
      if (format !== "physical" && !byId("event-meeting-link").validity.valid) {
        return "Enter a valid online meeting link.";
      }
      if (!field("event-date")) return "Choose the event date.";
      const original = editingId ? GG.data.findEvent(editingId) : null;
      if (
        field("event-date") < todayISO() &&
        !(original && original.date === field("event-date"))
      ) {
        return "Choose today or a future event date.";
      }
      if (!field("event-end-date")) return "Choose the event end date.";
      if (field("event-end-date") < field("event-date")) {
        return "The event end date cannot be before its start date.";
      }
      if (
        field("event-end-date") < todayISO() &&
        !(original && original.endDate === field("event-end-date"))
      ) {
        return "Choose today or a future event end date.";
      }
      if (!field("event-start-time") || !field("event-end-time")) {
        return "Choose both event start and end times.";
      }
      if (!scheduleConfirmed) return "Confirm the event date range and times.";
      if (
        field("event-end-date") === field("event-date") &&
        field("event-end-time") <= field("event-start-time")
      ) {
        return "The event end time must be after its start time.";
      }
      if (!field("event-timezone")) return "Enter the event time zone.";
      try {
        new Intl.DateTimeFormat(undefined, { timeZone: field("event-timezone") });
      } catch {
        return "Enter a valid time zone, such as Asia/Karachi.";
      }
      const opens = field("registration-opens");
      const closes = field("registration-closes");
      if (opens && opens > field("event-date")) {
        return "Registration cannot open after the event date.";
      }
      if (opens && closes && closes < opens) {
        return "Registration cannot close before it opens.";
      }
      if (closes && closes > field("event-date")) {
        return "Registration must close on or before the event date.";
      }
    }

    if (step === 3) {
      const capacity = Number(byId("event-capacity").value);
      const minimum = Number(byId("event-minimum").value);
      if (!Number.isInteger(capacity) || capacity < 1) {
        return "Enter a whole-number capacity of at least 1.";
      }
      if (!Number.isInteger(minimum) || minimum < 0 || minimum > capacity) {
        return "Minimum attendees must be a whole number between 0 and capacity.";
      }
      syncQuestions();
      if (customQuestions.some((question) => !question)) {
        return "Complete or remove each custom attendee question.";
      }
      if (isTicketed()) {
        const tickets = syncTicketDrafts();
        if (!tickets.length) return "Add at least one ticket category.";
        if (tickets.some((ticket) => !ticket.name || !Number.isInteger(ticket.price) || ticket.price < 1)) {
          return `Each ticket needs a name and a whole-number price of at least 1 ${field("event-currency")}.`;
        }
        if (tickets.some((ticket) => !Number.isInteger(ticket.quantity) || ticket.quantity < 1)) {
          return "Each ticket needs a whole-number quantity of at least 1.";
        }
        if (tickets.reduce((total, ticket) => total + ticket.quantity, 0) > capacity) {
          return "Total ticket quantities cannot exceed event capacity.";
        }
        if (tickets.some((ticket) => !ticket.salesOpen || !ticket.salesClose)) {
          return "Set ticket sales opening and closing dates for every category.";
        }
        if (tickets.some((ticket) => ticket.salesOpen && ticket.salesClose && ticket.salesClose < ticket.salesOpen)) {
          return "Ticket sales cannot close before they open.";
        }
        if (tickets.some((ticket) => ticket.salesOpen && ticket.salesOpen > field("event-date"))) {
          return "Ticket sales cannot open after the event date.";
        }
        if (tickets.some((ticket) => ticket.salesClose && ticket.salesClose > field("event-date"))) {
          return "Ticket sales must close on or before the event date.";
        }
      }
    }
    return "";
  }

  function validateForm() {
    for (let step = 1; step <= 3; step++) {
      const message = validateStep(step);
      if (message) return message;
    }
    return "";
  }

  function collectEvent(status) {
    syncQuestions();
    const tickets = isTicketed() ? syncTicketDrafts() : [];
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
      address: field("event-address"),
      city: field("event-city"),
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
      minAttendees: Number(byId("event-minimum").value) || 0,
      approvalMode: byId("approval-mode").value,
      attendeeFields,
      customQuestions: customQuestions.filter(Boolean),
      kind,
      currency: field("event-currency"),
      tickets,
      price: tickets.length ? tickets[0].price : 0,
    };
  }

  function eventRows(event) {
    const location =
      event.format === "online"
        ? "Online"
        : event.format === "hybrid"
          ? `Hybrid · ${[event.venue, event.address, event.city].filter(Boolean).join(", ")}`
          : [event.venue, event.address, event.city].filter(Boolean).join(", ");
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
      ["Capacity", `${event.minAttendees} minimum · ${event.capacity} maximum`],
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
    document.querySelectorAll("#ce-time-pills .tpill").forEach((button) => {
      button.classList.toggle("active", button.dataset.time === calendar.selectedTime);
      button.setAttribute("aria-pressed", String(button.dataset.time === calendar.selectedTime));
    });
    const customTime = byId("ctm-custom");
    customTime.value =
      [...document.querySelectorAll("#ce-time-pills .tpill")].some(
        (button) => button.dataset.time === calendar.selectedTime,
      )
        ? ""
        : to24Hour(calendar.selectedTime);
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
      "organizer-email", "event-venue", "event-address", "event-city",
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
    byId("event-minimum").value = "0";
    byId("approval-mode").value = "automatic";
    byId("event-currency").value = "PKR";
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
    byId("event-address").value = event.address || "";
    byId("event-city").value = event.city || "";
    byId("event-meeting-link").value = event.meetingLink || "";
    byId("event-timezone").value = event.timezone || "UTC";
    byId("registration-opens").value = event.registrationOpens || "";
    byId("registration-closes").value = event.registrationCloses || "";
    byId("event-capacity").value = event.capacity || "";
    byId("event-minimum").value = event.minAttendees || 0;
    byId("approval-mode").value = event.approvalMode || "automatic";
    byId("event-currency").value = event.currency || "PKR";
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
      state.eventsNotice =
        status === "draft" ? "Draft saved." : "Event published.";
      location.hash = status === "draft" ? "drafts" : "events";
    } catch (error) {
      byId("wizard-error").textContent =
        `Could not save this event: ${error.message}`;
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
    byId("wizard-next").addEventListener("click", () => {
      const message = validateForm();
      byId("wizard-error").textContent = message;
      if (!message) saveEvent("published");
    });
    byId("wizard-save-draft").addEventListener("click", () => saveEvent("draft"));
    byId("wizard-preview").addEventListener("click", openPreview);
    byId("preview-close").addEventListener("click", () => byId("event-preview").close());
    byId("event-preview").addEventListener("click", (event) => {
      if (event.target === byId("event-preview")) byId("event-preview").close();
    });

    byId("event-format").addEventListener("change", setFormatFields);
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
    byId("ce-time-pills").addEventListener("click", (event) => {
      const button = event.target.closest("[data-time]");
      if (button) selectEventTime(button.dataset.time);
    });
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
  }

  function beginEdit(id) {
    editingId = id;
    editRequested = true;
    location.hash = "create";
  }

  GG.createEvent = { open, beginEdit, init };
})(window.GatherGrid);
