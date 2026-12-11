/*
 * GatherGrid – sign up, log in and log out.
 * Prototype only: accounts live in localStorage and passwords are stored as plain text.
 * A real version needs a backend and hashed passwords.
 */
(function (GG) {
  const { byId, state } = GG;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const EMAIL_HINT = "Enter a valid email, like you@example.com.";

  // Show or clear an error under a field. Returns true when the field is valid.
  function setFieldError(errorId, input, message) {
    byId(errorId).textContent = message || "";
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function isStrongPassword(password) {
    return password.length >= 8 && /\d/.test(password);
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    const emailInput = byId("login-email");
    const passwordInput = byId("login-password");

    const emailOk = setFieldError(
      "login-email-error",
      emailInput,
      EMAIL_PATTERN.test(emailInput.value) ? "" : EMAIL_HINT,
    );
    const passwordOk = setFieldError(
      "login-password-error",
      passwordInput,
      passwordInput.value ? "" : "Enter your password.",
    );

    if (emailOk && passwordOk) {
      logIn();
    } else {
      byId("login-notice").hidden = true;
      (emailOk ? passwordInput : emailInput).focus();
    }
  }

  function handleSignupSubmit(event) {
    event.preventDefault();
    const nameInput = byId("signup-name");
    const emailInput = byId("signup-email");
    const passwordInput = byId("signup-password");
    const termsInput = byId("signup-terms");

    const results = [
      setFieldError("signup-name-error", nameInput, nameInput.value.trim() ? "" : "Enter your full name."),
      setFieldError("signup-email-error", emailInput, EMAIL_PATTERN.test(emailInput.value) ? "" : EMAIL_HINT),
      setFieldError(
        "signup-password-error",
        passwordInput,
        isStrongPassword(passwordInput.value) ? "" : "Use at least 8 characters, including a number.",
      ),
      setFieldError("signup-terms-error", termsInput, termsInput.checked ? "" : "Please agree to continue."),
    ];
    const passwordOk = results[2];

    // Reserve space for the error only while it is showing, so the hint sits right under the field.
    byId("signup-password-error").style.minHeight = passwordOk ? "0" : "18px";

    if (results.every(Boolean)) {
      createAccount();
    } else {
      byId("signup-notice").hidden = true;
      GG.toast({
        type: "error",
        title: "Fix these to create your account",
        items: [
          [nameInput, "Enter your full name", "signup-name"],
          [emailInput, "Enter a valid email", "signup-email"],
          [passwordInput, "Password needs 8+ characters and a number", "signup-password"],
          [termsInput, "Agree to the Terms and Privacy Policy", "signup-terms"],
        ]
          .filter(([input]) => input.getAttribute("aria-invalid") === "true")
          .map(([, text, focus]) => ({ text, focus })),
      });
      const firstInvalid = document.querySelector('#signup-form [aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
    }
  }

  function createAccount() {
    const email = byId("signup-email").value.trim().toLowerCase();
    const emailTaken = state.users.some((user) => user.email === email);
    if (emailTaken) {
      setFieldError(
        "signup-email-error",
        byId("signup-email"),
        "An account with this email already exists. Please log in.",
      );
      return;
    }

    const user = {
      name: byId("signup-name").value.trim(),
      email,
      password: byId("signup-password").value,
    };
    state.users.push(user);
    try {
      GG.data.saveUsers();
    } catch (error) {
      state.users.pop();
      const notice = byId("signup-notice");
      notice.className = "err";
      notice.setAttribute("role", "alert");
      notice.hidden = false;
      notice.textContent = `Could not save your account: ${error.message}`;
      return;
    }

    // Send them to the login screen with their email already filled in.
    byId("login-email").value = email;
    byId("login-password").value = "";
    byId("signup-form").reset();
    state.loginNotice = "Account created! Log in to open your dashboard.";
    location.hash = "login";
  }

  async function logIn() {
    const email = byId("login-email").value.trim().toLowerCase();
    const password = byId("login-password").value;
    const user = state.users.find(
      (candidate) => candidate.email === email && candidate.password === password,
    );

    if (!user) {
      setFieldError(
        "login-password-error",
        byId("login-password"),
        "Email or password is incorrect. New here? Create an account first.",
      );
      GG.toast({
        type: "error",
        title: "Could not log you in",
        items: [{ text: "Email or password is incorrect", hint: "Check for typos, or create an account if you are new.", focus: "login-password" }],
      });
      return;
    }

    try {
      GG.storage.setSessionEmail(user.email);
      state.currentUser = user;
      GG.data.loadOrganizerData();
    } catch (error) {
      state.currentUser = null;
      setFieldError(
        "login-password-error",
        byId("login-password"),
        `Could not open your organizer data: ${error.message}`,
      );
      return;
    }
    try {
      await GG.imageStore.restore(state.events);
    } catch (error) {
      state.appNotice = `Cover images could not be restored: ${error.message}`;
    }
    byId("login-password").value = "";
    location.hash = "dashboard";
  }

  function logOut() {
    Object.values(state.coverImages).forEach((url) => URL.revokeObjectURL(url));
    state.coverImages = {};
    state.events = [];
    state.history = [];
    state.pendingDeleteId = null;
    state.currentUser = null;
    GG.storage.clearSession();
  }

  function initPasswordToggles() {
    document.querySelectorAll(".show").forEach((button) => {
      button.addEventListener("click", () => {
        const input = byId(button.dataset.for);
        const reveal = input.type === "password";
        input.type = reveal ? "text" : "password";
        button.textContent = reveal ? "Hide" : "Show";
        button.setAttribute("aria-label", (reveal ? "Hide" : "Show") + " password");
      });
    });
  }

  GG.initAuth = function () {
    initPasswordToggles();

    byId("forgot").addEventListener("click", (event) => {
      event.preventDefault();
      const notice = byId("login-notice");
      notice.hidden = false;
      notice.textContent = "Password reset will be available in the full version.";
    });

    byId("login-form").addEventListener("submit", handleLoginSubmit);
    byId("signup-form").addEventListener("submit", handleSignupSubmit);
    byId("logout-link").addEventListener("click", logOut);
  };
})(window.GatherGrid);
