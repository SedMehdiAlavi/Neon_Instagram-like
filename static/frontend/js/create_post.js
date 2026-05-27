(function ($, Neon) {
  "use strict";

  const {
    routes,
    apiRequest,
    requireAuth,
    escapeHtml,
    logout,
  } = Neon;

  const form = document.getElementById("createPostForm");
  const mediaInput = document.getElementById("postMediaInput");
  const captionInput = document.getElementById("postCaptionInput");
  const mediaPreview = document.getElementById("mediaPreview");
  const emptyPreview = document.getElementById("emptyPreview");
  const fileLabel = document.getElementById("fileLabel");
  const charCount = document.getElementById("charCount");
  const submitBtn = document.getElementById("createPostBtn");
  const messageBox = document.getElementById("createPostMessage");

  const profileAvatar = document.getElementById("createProfileAvatar");
  const profileName = document.getElementById("createProfileName");
  const profileUsername = document.getElementById("createProfileUsername");
  const goProfileBtn = document.getElementById("goProfileBtn");
  const cancelCreateBtn = document.getElementById("cancelCreateBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  let previewUrl = "";

  function setMessage(message, type = "") {
    messageBox.textContent = message;
    messageBox.className = "create-message";

    if (type) {
      messageBox.classList.add(type);
    }
  }

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = "";
    }
  }

  function isVideoFile(file) {
    return file && file.type && file.type.startsWith("video/");
  }

  function renderPreview(file) {
    revokePreviewUrl();

    if (!file) {
      mediaPreview.innerHTML = "";
      mediaPreview.classList.add("hidden");
      emptyPreview.classList.remove("hidden");
      return;
    }

    previewUrl = URL.createObjectURL(file);

    if (isVideoFile(file)) {
      mediaPreview.innerHTML = `
        <video src="${escapeHtml(previewUrl)}" controls playsinline></video>
      `;
    } else {
      mediaPreview.innerHTML = `
        <img src="${escapeHtml(previewUrl)}" alt="Selected post media" />
      `;
    }

    emptyPreview.classList.add("hidden");
    mediaPreview.classList.remove("hidden");
  }

  function updateState() {
    const file = mediaInput.files[0] || null;
    const captionLength = captionInput.value.length;

    charCount.textContent = `${captionLength} / 2200`;
    fileLabel.textContent = file ? file.name : "No file selected";
    submitBtn.disabled = !file;

    if (!file) {
      setMessage("Select media to create a post.");
      return;
    }

    setMessage("Ready to share.", "success");
  }

  async function loadProfile() {
    try {
      const profile = await apiRequest(routes.myProfile);
      const username = profile.username || "neon_user";
      const fullName = profile.full_name || "Neon User";

      profileName.textContent = fullName;
      profileUsername.textContent = `@${username}`;

      Neon.setAvatarElement(profileAvatar, profile.image, username || fullName, fullName);
      Neon.setAvatarElement(goProfileBtn, profile.image, username || fullName, fullName);

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, profile.image, username || fullName, fullName);
      });

      Neon.saveCurrentProfile(profile);
    } catch {
      profileName.textContent = "Neon User";
      profileUsername.textContent = "@freedom";
    }
  }

  async function submitPost() {
    const file = mediaInput.files[0] || null;
    const caption = captionInput.value.trim();

    if (!file) {
      updateState();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sharing...";
    setMessage("Uploading your post...");

    const formData = new FormData();
    formData.append("media", file);
    formData.append("caption", caption);

    try {
      await apiRequest(routes.createPost, {
        method: "POST",
        body: formData,
      });

      setMessage("Post shared successfully. Redirecting to home...", "success");

      window.setTimeout(() => {
        window.location.href = "/home/";
      }, 700);
    } catch (error) {
      setMessage(error.message || "Could not create post.", "error");
      submitBtn.disabled = false;
      submitBtn.textContent = "Share post";
    }
  }

  function bindEvents() {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      await submitPost();
    });

    mediaInput.addEventListener("change", () => {
      const file = mediaInput.files[0] || null;
      renderPreview(file);
      updateState();
    });

    captionInput.addEventListener("input", updateState);

    goProfileBtn.addEventListener("click", () => {
      window.location.href = "/profile/";
    });

    cancelCreateBtn.addEventListener("click", () => {
      window.location.href = "/home/";
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await logout();
      });
    }

    window.addEventListener("beforeunload", revokePreviewUrl);
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();

    bindEvents();
    updateState();

    await loadProfile();
  }

  init();
})(window.jQuery, window.Neon);