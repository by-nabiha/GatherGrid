/*
 * GatherGrid – start-up. Runs last, after every module has loaded.
 */
(function (GG) {
  async function start() {
    GG.data.loadUsers();
    GG.data.restoreSession();

    if (GG.state.currentUser && GG.state.events.length) {
      try {
        await GG.imageStore.restore(GG.state.events);
      } catch (error) {
        GG.state.appNotice = `Cover images could not be restored: ${error.message}`;
      }
    }

    GG.hydrateIcons();
    GG.initTheme();
    GG.initAuth();
    GG.dashboard.init();
    GG.eventsView.init();
    GG.createEvent.init();
    GG.managementViews.init();
    GG.initRouter();
  }

  start().catch((error) => {
    console.error("GatherGrid could not start.", error);
    GG.showAppNotice(`GatherGrid could not start: ${error.message}`);
    GG.byId("v-app").hidden = false;
  });
})(window.GatherGrid);
