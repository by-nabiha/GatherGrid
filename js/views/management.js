/*
 * GatherGrid – organizer management: Attendees, Tickets & check-in, Analytics.
 * All data comes from registrations saved in this browser (see registrations.js).
 */
(function (GG) {
  const { byId, escapeHtml, state } = GG;
  const view = { eventId: null, status: "all", q: "" };

  const published = () => state.events.filter((event) => event.status !== "draft");
  const money = (currency, amount) => `${currency} ${Number(amount).toLocaleString()}`;
  const dateText = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  function selectedEvent() {
    const events = published();
    return events.find((e) => e.id === view.eventId) || events[0] || null;
  }

  function eventPicker(selected) {
    return `<label class="mg-pick">Event
      <select class="in" data-mg-event>${published()
        .map((e) => `<option value="${e.id}"${e.id === selected.id ? " selected" : ""}>${escapeHtml(e.title)} · ${escapeHtml(GG.PHASE_LABELS[GG.eventPhase(e)])}</option>`)
        .join("")}</select></label>`;
  }

  function noEvents(title) {
    return `<h1 tabindex="-1">${title}</h1>
      <div class="card empty management-empty"><h2>No published events yet</h2>
      <p>Publish an event first. Registrations will then show up here.</p>
      <a class="btn btn-p" href="#create">Create event</a></div>`;
  }

  const chip = (text, kind) => `<span class="chip st-${kind}">${escapeHtml(text)}</span>`;
  const STATUS_KIND = { approved: "ok", pending: "wait", rejected: "bad", cancelled: "bad" };

  // ---------- Attendees
  function renderAttendees() {
    const event = selectedEvent();
    const host = byId("p-attendees");
    if (!event) {
      host.innerHTML = noEvents("Attendees");
      return;
    }
    const all = GG.regs.forEvent(state.currentUser.email, event.id);
    const q = view.q.trim().toLowerCase();
    const rows = all
      .filter((r) => view.status === "all" || r.status === view.status)
      .filter((r) => !q || `${r.name} ${r.email} ${r.code}`.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const avail = GG.regs.availability(event, all);
    const counts = (s) => all.filter((r) => r.status === s).length;
    const opt = (v, l) => `<option value="${v}"${view.status === v ? " selected" : ""}>${l}</option>`;

    const table = rows.length
      ? `<div class="mg-table-wrap"><table class="mg-table">
          <thead><tr><th>Attendee</th><th>Ticket</th><th>Status</th><th>Payment</th><th>Registered</th><th>Actions</th></tr></thead>
          <tbody>${rows
            .map((r) => `<tr>
              <td><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.email)}${r.phone ? " · " + escapeHtml(r.phone) : ""}${r.organization ? "<br>" + escapeHtml(r.organization) : ""}</small>
                ${r.answers && r.answers.length ? `<small>${r.answers.map((a) => `${escapeHtml(a.question)}: ${escapeHtml(a.answer)}`).join("<br>")}</small>` : ""}</td>
              <td>${escapeHtml(r.ticketName || "Free")}<small>${escapeHtml(r.code)}</small></td>
              <td>${chip(r.status, STATUS_KIND[r.status])}${r.checkedIn ? chip("checked in", "ok") : ""}</td>
              <td>${r.payment === "none" ? "—" : `${chip(r.payment === "paid" ? "paid" : "due", r.payment === "paid" ? "ok" : "wait")}<small>${escapeHtml(money(r.currency, r.amount))}</small>`}</td>
              <td><small>${escapeHtml(dateText(r.createdAt))}</small></td>
              <td><div class="mg-actions">${actionButtons(r)}</div></td></tr>`)
            .join("")}</tbody></table></div>`
      : `<div class="card empty management-empty"><h2>${all.length ? "No attendees match" : "No registrations yet"}</h2>
         <p>${all.length ? "Try a different search or status." : "Share the sign-up link from My events. Registrations appear here as people sign up."}</p></div>`;

    host.innerHTML = `<h1 tabindex="-1">Attendees</h1>
      <p>Approve, reject and track registrations for your events.</p>
      <div class="mg-toolbar">${eventPicker(event)}
        <input class="in" type="search" data-mg-q placeholder="Search name, email or code" aria-label="Search attendees" value="${escapeHtml(view.q)}">
        <select class="in" data-mg-status aria-label="Status">${opt("all", "All statuses")}${opt("pending", "Pending")}${opt("approved", "Approved")}${opt("rejected", "Rejected")}${opt("cancelled", "Cancelled")}</select>
        <button type="button" class="btn btn-o" data-mg-csv${all.length ? "" : " disabled"}>Export CSV</button></div>
      <p class="mg-summary">${avail.taken} of ${event.capacity} seats taken · ${counts("approved")} approved · ${counts("pending")} pending · ${counts("rejected") + counts("cancelled")} rejected/cancelled</p>
      <div id="mg-results">${table}</div>`;
  }

  function actionButtons(r) {
    const b = (act, label) => `<button type="button" class="btn btn-o sm" data-mg-act="${act}" data-id="${r.id}">${label}</button>`;
    const out = [];
    if (r.status === "pending") out.push(b("approve", "Approve"), b("reject", "Reject"));
    if (r.status === "approved") out.push(b("cancel", "Cancel"));
    if ((r.status === "rejected" || r.status === "cancelled")) out.push(b("restore", "Restore"));
    if (r.payment === "due" && r.status !== "rejected" && r.status !== "cancelled") out.push(b("paid", "Mark paid"));
    if (r.payment === "paid") out.push(b("unpaid", "Undo paid"));
    return out.join("");
  }

  const ACTIONS = {
    approve: [{ status: "approved" }, "Registration approved"],
    reject: [{ status: "rejected" }, "Registration rejected"],
    cancel: [{ status: "cancelled", checkedIn: false }, "Registration cancelled"],
    restore: [{ status: "approved" }, "Registration restored"],
    paid: [{ payment: "paid" }, "Payment marked as received"],
    unpaid: [{ payment: "due" }, "Payment set back to due"],
  };

  function applyAction(button) {
    const [changes, message] = ACTIONS[button.dataset.mgAct];
    const id = Number(button.dataset.id);
    const event = selectedEvent();
    // Restoring or approving must not push the event over its capacity.
    if (changes.status === "approved") {
      const regs = GG.regs.forEvent(state.currentUser.email, event.id);
      const record = regs.find((r) => r.id === id);
      const taking = record && record.status !== "pending";
      if (taking && GG.regs.availability(event, regs).left <= 0) {
        GG.toast({ type: "error", title: "Event is full", items: [{ text: "Cannot restore this registration", hint: "Raise the capacity first or cancel another registration." }] });
        return;
      }
    }
    try {
      GG.regs.update(id, changes);
      GG.toast({ type: "success", title: message });
    } catch (error) {
      GG.toast({ type: "error", title: "Could not update registration", items: [{ text: error.message }] });
    }
    return true;
  }

  function exportCsv() {
    const event = selectedEvent();
    const all = GG.regs.forEvent(state.currentUser.email, event.id);
    const cell = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const header = ["Code", "Name", "Email", "Phone", "Organization", "Ticket", "Status", "Payment", "Amount", "Currency", "Checked in", "Registered at"];
    const lines = all.map((r) => [r.code, r.name, r.email, r.phone, r.organization, r.ticketName, r.status, r.payment, r.amount, r.currency, r.checkedIn ? "yes" : "no", r.createdAt].map(cell).join(","));
    const blob = new Blob(["\ufeff" + [header.map(cell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${(event.title || "event").replace(/[^\w-]+/g, "-")}-attendees.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    GG.toast({ type: "success", title: `Exported ${all.length} attendees` });
  }

  // ---------- Tickets & check-in
  function renderTickets() {
    const event = selectedEvent();
    const host = byId("p-tickets");
    if (!event) {
      host.innerHTML = noEvents("Tickets & check-in");
      return;
    }
    const all = GG.regs.forEvent(state.currentUser.email, event.id);
    const avail = GG.regs.availability(event, all);
    const approved = all.filter((r) => r.status === "approved");
    const checked = approved.filter((r) => r.checkedIn).length;

    const categories =
      event.kind === "Tickets"
        ? `<div class="mg-table-wrap"><table class="mg-table"><thead><tr><th>Category</th><th>Price</th><th>Sold</th><th>Left</th><th>Paid revenue</th></tr></thead><tbody>${event.tickets
            .map((t, i) => {
              const paid = all.filter((r) => r.ticketIndex === i && r.payment === "paid" && (r.status === "approved" || r.status === "pending")).length;
              return `<tr><td>${escapeHtml(t.name)}</td><td>${escapeHtml(money(event.currency, t.price))}</td><td>${avail.byTicket[i].sold} / ${t.quantity}</td><td>${avail.byTicket[i].left}</td><td>${escapeHtml(money(event.currency, paid * t.price))}</td></tr>`;
            })
            .join("")}</tbody></table></div>`
        : `<p class="hint">This is a free-registration event, so there are no ticket categories. Check-in works with registration codes.</p>`;

    host.innerHTML = `<h1 tabindex="-1">Tickets &amp; check-in</h1>
      <p>Ticket sales and door check-in using confirmation codes.</p>
      <div class="mg-toolbar">${eventPicker(event)}</div>
      ${categories}
      <div class="card mg-checkin">
        <h2>Check in an attendee</h2>
        <p class="hint">${checked} of ${approved.length} approved attendees checked in.</p>
        <form id="checkin-form" novalidate><input class="in" id="checkin-code" placeholder="Enter code, e.g. ABCD-2345" autocomplete="off" aria-label="Confirmation code"><button class="btn btn-p" type="submit">Check in</button></form>
      </div>
      <h2 class="mg-sub">Approved attendees</h2>
      ${approved.length ? `<div class="mg-table-wrap"><table class="mg-table"><thead><tr><th>Attendee</th><th>Code</th><th>Payment</th><th>Check-in</th></tr></thead><tbody>${approved
        .map((r) => `<tr><td><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.ticketName || "Free")}</small></td><td>${escapeHtml(r.code)}</td><td>${r.payment === "due" ? chip("due", "wait") : r.payment === "paid" ? chip("paid", "ok") : "—"}</td><td>${r.checkedIn ? chip("checked in", "ok") + `<button type="button" class="btn btn-o sm" data-mg-act="undo-checkin" data-id="${r.id}">Undo</button>` : `<button type="button" class="btn btn-o sm" data-mg-act="checkin" data-id="${r.id}">Check in</button>`}</td></tr>`)
        .join("")}</tbody></table></div>` : '<div class="card empty"><p>No approved attendees yet.</p></div>'}`;
  }

  function checkIn(record) {
    if (record.status !== "approved") {
      GG.toast({ type: "error", title: `Cannot check in ${record.name}`, items: [{ text: `Registration is ${record.status}`, hint: "Approve the registration first." }] });
      return;
    }
    if (record.payment === "due") {
      GG.toast({ type: "error", title: `Cannot check in ${record.name}`, items: [{ text: "Ticket payment is still due", hint: "Mark the payment as received in Attendees, then check in." }] });
      return;
    }
    if (record.checkedIn) {
      GG.toast({ type: "warning", title: `${record.name} is already checked in` });
      return;
    }
    GG.regs.update(record.id, { checkedIn: true });
    GG.toast({ type: "success", title: `${record.name} checked in` });
  }

  // ---------- Analytics
  function renderAnalytics() {
    const host = byId("p-analytics");
    const events = published();
    const drafts = state.events.filter((e) => e.status === "draft").length;
    const regs = GG.regs.mine();
    const active = regs.filter((r) => r.status === "approved" || r.status === "pending");
    const approved = regs.filter((r) => r.status === "approved");
    const capacity = events.reduce((sum, e) => sum + (Number(e.capacity) || 0), 0);
    const revenue = {};
    regs.filter((r) => r.payment === "paid" && r.status === "approved").forEach((r) => {
      revenue[r.currency] = (revenue[r.currency] || 0) + r.amount;
    });
    const revenueText = Object.keys(revenue).length ? Object.entries(revenue).map(([c, a]) => money(c, a)).join(" · ") : "None yet";
    const completed = events.filter((e) => GG.eventPhase(e) === "completed").length;
    const cards = [
      ["Published events", events.length],
      ["Completed", completed],
      ["Drafts", drafts],
      ["Registrations", active.length],
      ["Seat fill rate", capacity ? Math.round((active.length / capacity) * 100) + "%" : "—"],
      ["Check-in rate", approved.length ? Math.round((approved.filter((r) => r.checkedIn).length / approved.length) * 100) + "%" : "—"],
      ["Paid revenue", revenueText],
    ];

    // Registrations per day for the last 14 days.
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      days.push({ key, label: d.getDate(), count: regs.filter((r) => { const c = new Date(r.createdAt); return new Date(c.getTime() - c.getTimezoneOffset() * 60000).toISOString().slice(0, 10) === key; }).length });
    }
    const max = Math.max(1, ...days.map((d) => d.count));
    const chart = regs.length
      ? `<div class="mg-chart" role="img" aria-label="Registrations per day, last 14 days">${days.map((d) => `<div class="mg-bar"><span style="height:${(d.count / max) * 100}%" title="${d.count} on ${d.key}"></span><b>${d.count || ""}</b><small>${d.label}</small></div>`).join("")}</div>`
      : '<p class="hint">No registrations yet, so there is nothing to chart.</p>';

    const perEvent = events.length
      ? `<div class="mg-table-wrap"><table class="mg-table"><thead><tr><th>Event</th><th>Status</th><th>Registered</th><th>Pending</th><th>Checked in</th><th>Paid revenue</th></tr></thead><tbody>${events
          .map((e) => {
            const r = regs.filter((x) => x.eventId === e.id);
            const on = r.filter((x) => x.status === "approved" || x.status === "pending");
            const rev = r.filter((x) => x.payment === "paid" && x.status === "approved").reduce((s, x) => s + x.amount, 0);
            const pct = e.capacity ? Math.min(100, Math.round((on.length / e.capacity) * 100)) : 0;
            return `<tr><td><b>${escapeHtml(e.title)}</b></td><td>${escapeHtml(GG.PHASE_LABELS[GG.eventPhase(e)])}</td><td>${on.length} / ${e.capacity}<div class="mg-meter"><span style="width:${pct}%"></span></div></td><td>${r.filter((x) => x.status === "pending").length}</td><td>${r.filter((x) => x.checkedIn).length}</td><td>${rev ? escapeHtml(money(e.currency, rev)) : "—"}</td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : '<div class="card empty"><p>Publish an event to see per-event numbers.</p></div>';

    host.innerHTML = `<h1 tabindex="-1">Event analytics</h1>
      <p>Based on registrations saved in this browser. Revenue counts only payments you marked as received.</p>
      <div class="stats analytics-stats">${cards.map(([l, v]) => `<div class="card st"><b>${escapeHtml(v)}</b><span>${escapeHtml(l)}</span></div>`).join("")}</div>
      <div class="card"><h2 class="mg-sub">Registrations, last 14 days</h2>${chart}</div>
      <h2 class="mg-sub">By event</h2>${perEvent}`;
  }

  function rerender(pane) {
    ({ attendees: renderAttendees, tickets: renderTickets, analytics: renderAnalytics })[pane]();
  }

  function init() {
    ["attendees", "tickets"].forEach((pane) => {
      const host = byId("p-" + pane);
      host.addEventListener("change", (event) => {
        if (event.target.matches("[data-mg-event]")) {
          view.eventId = Number(event.target.value);
          rerender(pane);
        } else if (event.target.matches("[data-mg-status]")) {
          view.status = event.target.value;
          rerender(pane);
        }
      });
      host.addEventListener("input", (event) => {
        if (!event.target.matches("[data-mg-q]")) return;
        view.q = event.target.value;
        const pos = event.target.selectionStart;
        rerender(pane);
        const box = host.querySelector("[data-mg-q]");
        box.focus();
        box.setSelectionRange(pos, pos);
      });
      host.addEventListener("click", (event) => {
        if (event.target.closest("[data-mg-csv]")) return exportCsv();
        const button = event.target.closest("[data-mg-act]");
        if (!button) return;
        const act = button.dataset.mgAct;
        if (act === "checkin" || act === "undo-checkin") {
          const record = GG.regs.mine().find((r) => r.id === Number(button.dataset.id));
          if (act === "checkin") checkIn(record);
          else {
            GG.regs.update(record.id, { checkedIn: false });
            GG.toast({ type: "info", title: `Check-in undone for ${record.name}` });
          }
        } else if (!applyAction(button)) return;
        rerender(pane);
      });
    });
    byId("p-tickets").addEventListener("submit", (event) => {
      if (event.target.id !== "checkin-form") return;
      event.preventDefault();
      const code = byId("checkin-code").value.trim().toUpperCase().replace(/^([A-Z0-9]{4})([A-Z0-9]{4})$/, "$1-$2");
      const e = selectedEvent();
      const record = GG.regs.forEvent(state.currentUser.email, e.id).find((r) => r.code === code);
      if (!code) {
        GG.toast({ type: "error", title: "Enter a code", items: [{ text: "The code field is empty", hint: "Codes look like ABCD-2345.", focus: "checkin-code" }] });
        return;
      }
      if (!record) {
        GG.toast({ type: "error", title: "Code not found for this event", items: [{ text: code, hint: "Check the characters, or pick the right event above.", focus: "checkin-code" }] });
        return;
      }
      checkIn(record);
      renderTickets();
    });
  }

  GG.managementViews = { renderAttendees, renderTickets, renderAnalytics, init };
})(window.GatherGrid);
