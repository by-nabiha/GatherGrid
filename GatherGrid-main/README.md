# GatherGrid

Event management and registration, organizer prototype (HCI project).

Flow: landing page → organizer sign up / log in → dashboard → create, preview,
publish or save event drafts → posted-event preview / published events / drafts /
history.

## Run it

Open `index.html` in a browser, or serve this folder from a local development
server for consistent browser-storage behavior. No build step is required.

## Structure

```
index.html            page structure (landing, log in, sign up, organizer app)
style.css             all styling, light and dark theme
js/
  dom.js              small helpers (byId, escapeHtml, todayISO)
  storage.js          localStorage / sessionStorage wrappers
  image-store.js      IndexedDB persistence for event cover images
  icons.js            inline SVG icons
  state.js            shared state + data layer (users, events, history)
  theme.js            light / dark toggle
  auth.js             sign up, log in, log out, form validation
  router.js           hash routing and the login guard
  main.js             start-up, runs last
  registrations.js    Contains rejistration logic 
  toast.js            Notification pop ups on screen
  event-utlis.js      event phase (upcoming / live / completed) and list filtering.
  views/
    event-card.js     event card used by dashboard and published events
    dashboard.js      metrics, calendar, recent events
    create-event.js   single-page create / edit form and date/time picker
    events.js         published events, drafts, edit, duplicate and delete
    history.js        activity history
    management.js     organizer analytics and registration/ticket empty states
```

Scripts are plain `<script>` tags that share one `window.GatherGrid` object, so the project still opens by double-clicking `index.html`. Load order in `index.html` matters.

## Organizer workflow

The event form captures event details, organizer contact, physical/online/hybrid
format, venue, calendar-selected date and time, registration settings, attendee
information requirements, and free or categorized paid tickets. The calendar
supports date/month search and rejects past dates for new events. Drafts and
events are stored per organizer in browser storage. Cover images are stored as
Blobs in IndexedDB and restored on login; they are not placed in localStorage.
The organizer menu collapses, and Posted shows a compact, filterable grid of
published events from accounts saved in this browser, including a view of the
current organizer's events. It cannot show events from other browsers because
the prototype has no shared server.

The organizer workspace uses an airy mint-and-green bento layout, a slim
icon-led sidebar, contextual top bar, and rounded event-management surfaces.
Dashboard metrics and calendar markers use saved organizer events; registration
and attendance charts remain unavailable until real registration records exist.
Inter remains the interface font, Merriweather remains the heading font, and the
GatherGrid tent mark is retained. The light and dark themes share the same
semantic green, lavender, peach, and yellow accents.

## Prototype limitations

- This is a browser-only prototype. Passwords are stored as plain text in
  localStorage, and localStorage/sessionStorage do not provide secure
  authentication. Use a backend with password hashing and server-side sessions
  before handling real accounts.
- Registration collection, attendee approval, real QR ticket issuance and
  check-in, email, payments, and attendee-derived analytics need a backend or
  external services. The current attendee/ticket views state this limitation
  and do not invent records or claim verification works.
- Cover images require IndexedDB support. If browser storage is blocked or
  unavailable, the app displays a save/restore warning.
