/*
 * GatherGrid – hash router.
 *
 *   Public screens   #home (default)  #login  #signup
 * Organizer app    #dashboard  #create  #events  #history  #drafts (log in required)
 *
 * Each screen shows one top-level view (v-home, v-login, v-signup, v-app).
 * Inside the app, one pane (p-dashboard, p-create, p-events, p-history) is shown at a time.
 */
(function (GG) {
  const { byId, state } = GG;

  const APP_PANES = [
    "dashboard",
    "create",
    "events",
    "posted",
    "history",
    "drafts",
    "attendees",
    "tickets",
    "analytics",
  ];
  const VIEWS = ["home", "login", "signup", "register", "app"];

  const PAGE_TITLES = {
    home: "GatherGrid – Event management & registration",
    login: "Log in – GatherGrid",
    signup: "Sign up – GatherGrid",
    register: "Register – GatherGrid",
    app: "Dashboard – GatherGrid",
  };
  const PANE_TITLES = {
    dashboard: "Dashboard – GatherGrid",
    create: "Create event – GatherGrid",
    events: "Published events – GatherGrid",
    posted: "Posted events – GatherGrid",
    history: "History – GatherGrid",
    drafts: "Drafts – GatherGrid",
    attendees: "Attendees – GatherGrid",
    tickets: "Tickets – GatherGrid",
    analytics: "Event analytics – GatherGrid",
  };
  const PANE_RENDERERS = {
    dashboard: () => GG.dashboard.render(),
    create: () => GG.createEvent.open(),
    events: () => {
      state.pendingDeleteId = null;
      GG.eventsView.render();
    },
    posted: () => GG.eventsView.renderPosted(),
    history: () => GG.historyView.render(),
    drafts: () => GG.eventsView.renderDrafts(),
    attendees: () => GG.managementViews.renderAttendees(),
    tickets: () => GG.managementViews.renderTickets(),
    analytics: () => GG.managementViews.renderAnalytics(),
  };

  function openAppPane(pane) {
    APP_PANES.forEach((name) => {
      byId("p-" + name).hidden = name !== pane;
    });

    // Highlight the current item in the sidebar.
    document.querySelectorAll(".side a").forEach((link) => {
      if (link.getAttribute("href") === "#" + pane) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    const organizerName = state.currentUser.name;
    byId("app-user-name").textContent = organizerName;
    byId("app-user-avatar").textContent = organizerName.trim().charAt(0).toUpperCase();

    PANE_RENDERERS[pane]();
    window.scrollTo(0, 0);
    GG.focusHeading(byId("p-" + pane));
  }

  function route() {
    const rawHash = location.hash.slice(1);
    const [hash, ...hashArgs] = rawHash.split("/"); // "register/<owner>/<eventId>" has arguments
    let view;

    if (hash === "register") {
      view = "register";
    } else if (APP_PANES.includes(hash)) {
      if (!state.currentUser) {
        location.hash = "login"; // not logged in: bounce to the login screen
        return;
      }
      view = "app";
    } else {
      view = hash === "login" || hash === "signup" ? hash : "home";
    }

    document.body.className = view === "app" ? "inapp" : view;
    VIEWS.forEach((name) => {
      byId("v-" + name).hidden = name !== view;
    });

    GG.showAppNotice(view === "app" ? state.appNotice : "");
    if (view === "app") state.appNotice = "";

    if (view === "login" && state.loginNotice) {
      const notice = byId("login-notice");
      notice.hidden = false;
      notice.textContent = state.loginNotice;
      state.loginNotice = "";
    }

    if (view === "app") {
      openAppPane(hash);
    } else if (view === "register") {
      GG.registerView.render(hashArgs);
      window.scrollTo(0, 0);
      GG.focusHeading(byId("v-register"));
    } else if (view !== "home") {
      window.scrollTo(0, 0);
      GG.focusHeading(byId("v-" + view));
    } else if (hash && hash !== "home" && byId(hash)) {
      byId(hash).scrollIntoView(); // landing page anchors such as #features
    } else {
      window.scrollTo(0, 0);
    }

    document.title =
      view === "app" ? PANE_TITLES[hash] : PAGE_TITLES[view];
  }

  GG.initRouter = function () {
    const app = byId("v-app");
    const sidebarButton = byId("side-toggle");
    const storageKey = "gg-side-collapsed";

    function setSidebarCollapsed(collapsed, remember) {
      app.classList.toggle("collapsed", collapsed);
      sidebarButton.setAttribute("aria-expanded", String(!collapsed));
      sidebarButton.setAttribute(
        "aria-label",
        collapsed ? "Expand organizer menu" : "Collapse organizer menu",
      );
      sidebarButton.title = collapsed
        ? "Expand organizer menu"
        : "Collapse organizer menu";
      if (remember) {
        try {
          sessionStorage.setItem(storageKey, collapsed ? "1" : "0");
        } catch (error) {
          const message = `Menu preference could not be saved: ${error.message}`;
          state.appNotice = message;
          GG.showAppNotice(message);
        }
      }
    }

    try {
      setSidebarCollapsed(sessionStorage.getItem(storageKey) === "1", false);
    } catch (error) {
      console.error("Saved menu preference could not be loaded.", error);
    }
    sidebarButton.addEventListener("click", () => {
      setSidebarCollapsed(!app.classList.contains("collapsed"), true);
    });
    // Warn before leaving the create form with unsaved changes.
    let reverting = false;
    window.addEventListener("hashchange", (event) => {
      if (reverting) {
        reverting = false;
        return;
      }
      const oldHash = event.oldURL ? new URL(event.oldURL).hash.slice(1) : "";
      if (
        oldHash === "create" &&
        location.hash.slice(1) !== "create" &&
        GG.createEvent.isDirty() &&
        !window.confirm("You have unsaved changes on this event. Leave without saving?")
      ) {
        reverting = true;
        location.hash = "create";
        return;
      }
      route();
    });
    window.addEventListener("beforeunload", (event) => {
      if (state.currentUser && GG.createEvent.isDirty()) event.preventDefault();
    });
    route();
  };
})(window.GatherGrid);
