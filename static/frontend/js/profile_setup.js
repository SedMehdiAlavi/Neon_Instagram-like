(function (Neon) {
  "use strict";

  Neon.requireAuth();

  const form = document.getElementById("profileSetupForm");
  const usernameInput = document.getElementById("username");
  const imageInput = document.getElementById("image");
  const fullNameInput = document.getElementById("fullName");
  const biographyInput = document.getElementById("biography");
  const isPrivateInput = document.getElementById("isPrivate");
  const submitBtn = document.getElementById("submitProfileBtn");
  const usernameHint = document.getElementById("usernameHint");
  const setupHint = document.getElementById("profileSetupHint");
  let existingProfile = null;

  function setHint(element, message, type = "") {
    element.textContent = message;
    element.classList.remove("error", "success");

    if (type) {
      element.classList.add(type);
    }
  }

  function getFriendlyProfileError(error) {
    const message = String(error.message || "").toLowerCase();

    if (message.includes("username") && (message.includes("already") || message.includes("unique") || message.includes("exists"))) {
      return "This username is already taken. Please choose another one.";
    }

    return error.message || "Could not create profile.";
  }

  function normalizeUsername(value) {
    return String(value || "").trim().toLowerCase();
  }

  function updateState() {
    const username = normalizeUsername(usernameInput.value);
    const isValid = username.length > 0;

    submitBtn.disabled = !isValid;

    if (!username) {
      setHint(usernameHint, "Username is required.", "error");
    } else {
      setHint(usernameHint, "Username looks good.", "success");
    }
  }

  async function ensureProfileIsMissing() {
    try {
      const profile = await Neon.ajaxGet(Neon.routes.myProfile);
      const storedUser = Neon.getStoredUser() || {};
      const profileWithPhone = {
        ...profile,
        phone: profile.phone || storedUser.phone || "",
      };

      if (!Neon.profileNeedsSetup(profileWithPhone)) {
        window.location.href = "/home/";
        return;
      }

      existingProfile = profileWithPhone;
    } catch (error) {
      existingProfile = null;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const username = normalizeUsername(usernameInput.value);

    if (!username) {
      updateState();
      usernameInput.focus({ preventScroll: true });
      return;
    }

    const formData = new FormData();
    formData.append("username", username);

    if (fullNameInput.value.trim()) {
      formData.append("full_name", fullNameInput.value.trim());
    }

    if (biographyInput.value.trim()) {
      formData.append("biography", biographyInput.value.trim());
    }

    if (imageInput.files[0]) {
      formData.append("image", imageInput.files[0]);
    }

    formData.append("is_private", isPrivateInput.checked ? "true" : "false");

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating...";
    setHint(setupHint, "");

    try {
      const profile = existingProfile
        ? await Neon.ajaxPatch(Neon.routes.myProfile, formData)
        : await Neon.ajaxPost(Neon.routes.myProfile, formData);
      Neon.saveCurrentProfile(profile);
      setHint(setupHint, "Profile created successfully.", "success");
      window.location.href = "/home/";
    } catch (error) {
      setHint(setupHint, getFriendlyProfileError(error), "error");
      submitBtn.textContent = "Create profile";
      updateState();
    }
  }

  usernameInput.addEventListener("input", updateState);
  form.addEventListener("submit", handleSubmit);

  updateState();
  ensureProfileIsMissing();
})(window.Neon);