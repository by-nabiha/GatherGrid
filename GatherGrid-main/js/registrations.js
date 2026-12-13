/*
 * GatherGrid – registrations data layer (browser-only prototype).
 * Stored under the event owner's key: gg-reg-<ownerEmail>, so the organizer sees
 * everything attendees submitted in this browser. No payment is processed:
 * paid-ticket registrations stay "awaiting payment" until the organizer marks them paid.
 *
 * status:  pending | approved | rejected | cancelled
 * payment: none | due | paid
 */
(function (GG) {
  const key = (owner) => "gg-reg-" + owner;
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function makeCode(existing) {
    let code;
    do {
      code = Array.from({ length: 8 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
    } while (existing.some((r) => r.code === code));
    return code.slice(0, 4) + "-" + code.slice(4);
  }

  const active = (r) => r.status === "pending" || r.status === "approved";

  GG.regs = {
    load(owner) {
      return GG.storage.load(key(owner), []);
    },
    save(owner, list) {
      GG.storage.save(key(owner), list);
    },
    forEvent(owner, eventId) {
      return GG.regs.load(owner).filter((r) => r.eventId === eventId);
    },
    mine() {
      return GG.regs.load(GG.state.currentUser.email);
    },

    // Seats taken / left, per event and per ticket category.
    availability(event, regs) {
      const taken = regs.filter(active);
      const byTicket = {};
      (event.tickets || []).forEach((t, i) => {
        const sold = taken.filter((r) => r.ticketIndex === i).length;
        byTicket[i] = { sold, left: Math.max(0, t.quantity - sold) };
      });
      return { taken: taken.length, left: Math.max(0, event.capacity - taken.length), byTicket };
    },

    // Returns "" when registration is open, otherwise the reason it is closed.
    closedReason(event, regs) {
      const today = GG.todayISO();
      if (event.status === "draft") return "This event is not published.";
      if (GG.eventPhase(event) === "completed") return "This event has already ended.";
      if (event.registrationOpens && today < event.registrationOpens) return `Registration opens on ${event.registrationOpens}.`;
      if (event.registrationCloses && today > event.registrationCloses) return "Registration has closed.";
      if (GG.regs.availability(event, regs).left <= 0) return "This event is full.";
      return "";
    },

    add(owner, event, data) {
      const list = GG.regs.load(owner);
      const regs = list.filter((r) => r.eventId === event.id);
      const reason = GG.regs.closedReason(event, regs);
      if (reason) throw new Error(reason);
      if (regs.some((r) => active(r) && r.email === data.email)) {
        throw new Error("This email is already registered for the event.");
      }
      const ticket = event.kind === "Tickets" ? event.tickets[data.ticketIndex] : null;
      if (event.kind === "Tickets") {
        if (!ticket) throw new Error("Choose a ticket category.");
        if (GG.regs.availability(event, regs).byTicket[data.ticketIndex].left <= 0) throw new Error(`${ticket.name} tickets are sold out.`);
        const now = GG.todayISO();
        if ((ticket.salesOpen && now < ticket.salesOpen) || (ticket.salesClose && now > ticket.salesClose)) {
          throw new Error(`${ticket.name} tickets are not on sale right now.`);
        }
      }
      const record = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        eventId: event.id,
        code: makeCode(list),
        name: data.name,
        email: data.email,
        phone: data.phone || "",
        organization: data.organization || "",
        answers: data.answers || [],
        ticketIndex: ticket ? data.ticketIndex : null,
        ticketName: ticket ? ticket.name : "",
        amount: ticket ? ticket.price : 0,
        currency: event.currency,
        status: event.approvalMode === "manual" ? "pending" : "approved",
        payment: ticket ? "due" : "none",
        checkedIn: false,
        createdAt: new Date().toISOString(),
      };
      list.push(record);
      GG.regs.save(owner, list);
      return record;
    },

    // Organizer-side update of one record.
    update(id, changes) {
      const owner = GG.state.currentUser.email;
      const list = GG.regs.load(owner);
      const record = list.find((r) => r.id === id);
      if (!record) throw new Error("Registration not found.");
      Object.assign(record, changes);
      GG.regs.save(owner, list);
      return record;
    },
  };
})(window.GatherGrid);
