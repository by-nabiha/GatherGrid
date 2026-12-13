/*
 * GatherGrid – public registration page: #register/<organizer-email>/<event-id>
 * Anyone can open it (no login). Registrations are saved in this browser only.
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let current = null; // { owner, event }

  function findEvent(args) {
    const owner = decodeURIComponent(args[0] || "");
    const id = String(args[1] || "");
    const event = GG.data
      .loadPublishedEvents()
      .find((item) => item.ownerEmail === owner && String(item.id) === id);
    return event ? { owner, event } : null;
  }

  function summaryHtml(event) {
    const phase = GG.eventPhase(event);
    const when = [event.date, event.endDate && event.endDate !== event.date ? event.endDate : ""].filter(Boolean).join(" – ");
    const time = [event.startTime || event.time, event.endTime].filter(Boolean).join("–");
    const place = event.format === "online" ? "Online" : [event.venue, event.address, event.city].filter(Boolean).join(", ");
    return `<span class="chip">${escapeHtml(event.category)}</span> <span class="chip phase-chip phase-${phase}">${GG.PHASE_LABELS[phase]}</span>
      <h1 tabindex="-1">${escapeHtml(event.title)}</h1>
      <p>${escapeHtml(event.description || "")}</p>
      <dl class="rv">
        <dt>When</dt><dd>${escapeHtml(when)} · ${escapeHtml(time)} (${escapeHtml(event.timezone)})</dd>
        <dt>Where</dt><dd>${escapeHtml(place || "To be announced")}${event.format !== "physical" ? " · online link shared after approval" : ""}</dd>
        <dt>Host</dt><dd>${escapeHtml(event.organizerName)}</dd>
      </dl>`;
  }

  function formHtml(event, regs) {
    const avail = GG.regs.availability(event, regs);
    const f = event.attendeeFields || {};
    const input = (id, label, type, extra = "") =>
      `<label for="${id}">${label} <span class="required-mark" aria-hidden="true">*</span></label><input class="in" id="${id}" type="${type}" ${extra} aria-required="true">`;
    const tickets =
      event.kind === "Tickets"
        ? `<fieldset class="access-type reg-tickets"><legend>Ticket</legend>${event.tickets
            .map((t, i) => {
              const left = avail.byTicket[i].left;
              return `<label class="rd"><input type="radio" name="reg-ticket" value="${i}" id="reg-ticket-${i}"${left ? "" : " disabled"}>${escapeHtml(t.name)} · ${escapeHtml(event.currency)} ${Number(t.price).toLocaleString()} · ${left ? `${left} left` : "sold out"}</label>`;
            })
            .join("")}</fieldset>
          <p class="hint">Payment is not taken online. The organizer confirms payment with you after you reserve.</p>`
        : "";
    return `<form id="reg-form" novalidate>
      <p class="hint">${avail.left} of ${event.capacity} seats left${event.approvalMode === "manual" ? " · the organizer approves each registration" : ""}</p>
      ${tickets}
      ${input("reg-name", "Full name", "text", 'autocomplete="name"')}
      ${input("reg-email", "Email", "email", 'autocomplete="email"')}
      ${f.phone ? input("reg-phone", "Phone number", "tel", 'autocomplete="tel"') : ""}
      ${f.organization ? input("reg-org", "University / organization", "text") : ""}
      ${(event.customQuestions || []).map((q, i) => input(`reg-q-${i}`, escapeHtml(q), "text", 'maxlength="200"')).join("")}
      <button class="btn btn-p full" type="submit" style="margin-top:18px">${event.kind === "Tickets" ? "Reserve ticket" : "Register"}</button>
    </form>`;
  }

  function confirmationHtml(event, record) {
    const lines = [
      record.status === "pending"
        ? "Your registration is waiting for the organizer's approval."
        : "You are registered.",
      record.payment === "due" ? `Payment of ${record.currency} ${Number(record.amount).toLocaleString()} is still due. The organizer will contact you.` : "",
    ].filter(Boolean);
    return `<div class="reg-confirm" role="status">
      <h2>${record.status === "pending" ? "Request received" : "You're in!"}</h2>
      ${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}
      <p>Your confirmation code</p>
      <div class="reg-code">${escapeHtml(record.code)}</div>
      <p class="hint">Keep this code. The organizer uses it to check you in. It is not a verified QR ticket.</p>
      <button type="button" class="btn btn-o" id="reg-again">Register someone else</button>
    </div>`;
  }

  function render(args) {
    const host = byId("register-content");
    byId("register-back").setAttribute("href", state.currentUser ? "#posted" : "#home");
    current = findEvent(args);
    if (!current) {
      host.innerHTML = `<h1 tabindex="-1">Event not found</h1><p>This sign-up link is not valid in this browser. The event may be unpublished or deleted, or it was created in another browser.</p>`;
      return;
    }
    const { owner, event } = current;
    const regs = GG.regs.forEvent(owner, event.id);
    const closed = GG.regs.closedReason(event, regs);
    host.innerHTML = summaryHtml(event) + (closed ? `<div class="ok warning" role="alert">${escapeHtml(closed)}</div>` : formHtml(event, regs));
    const form = byId("reg-form");
    if (form) form.addEventListener("submit", handleSubmit);
  }

  function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    const { owner, event } = current;
    const val = (id) => (byId(id) ? byId(id).value.trim() : "");
    const problems = [];
    const add = (text, hint, focus) => problems.push({ text, hint, focus });
    const ticketInput = document.querySelector("input[name=reg-ticket]:checked");

    if (event.kind === "Tickets" && !ticketInput) add("Choose a ticket", "Pick one of the available ticket types.", "reg-ticket-0");
    if (!val("reg-name")) add("Full name is missing", "Enter your name as it should appear on the list.", "reg-name");
    if (!EMAIL_PATTERN.test(val("reg-email"))) add("Email is not valid", "Use a format like name@example.com.", "reg-email");
    if (byId("reg-phone") && !/^[+\d][\d\s()-]{6,}$/.test(val("reg-phone"))) add("Phone number is not valid", "Digits only, with an optional + and spaces.", "reg-phone");
    if (byId("reg-org") && !val("reg-org")) add("University / organization is missing", "The organizer asked for this.", "reg-org");
    (event.customQuestions || []).forEach((q, i) => {
      if (!val(`reg-q-${i}`)) add(`Answer needed: ${q}`, "The organizer requires an answer.", `reg-q-${i}`);
    });

    document.querySelectorAll("#reg-form [aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
    problems.forEach((p) => byId(p.focus) && byId(p.focus).setAttribute("aria-invalid", "true"));
    if (problems.length) {
      GG.toast({ type: "error", title: `Can't register yet: ${problems.length} ${problems.length === 1 ? "thing" : "things"} to fix`, items: problems });
      byId(problems[0].focus).focus();
      return;
    }

    try {
      const record = GG.regs.add(owner, event, {
        name: val("reg-name"),
        email: val("reg-email").toLowerCase(),
        phone: val("reg-phone"),
        organization: val("reg-org"),
        ticketIndex: ticketInput ? Number(ticketInput.value) : null,
        answers: (event.customQuestions || []).map((q, i) => ({ question: q, answer: val(`reg-q-${i}`) })),
      });
      byId("register-content").innerHTML = summaryHtml(event) + confirmationHtml(event, record);
      byId("reg-again").addEventListener("click", () => render([encodeURIComponent(owner), event.id]));
      GG.toast({ type: "success", title: record.status === "pending" ? "Registration sent for approval" : "Registration confirmed", items: [{ text: `Your code: ${record.code}` }], timeout: 8000 });
    } catch (error) {
      GG.toast({ type: "error", title: "Registration failed", items: [{ text: error.message }] });
    }
  }

  GG.registerView = { render };
})(window.GatherGrid);
