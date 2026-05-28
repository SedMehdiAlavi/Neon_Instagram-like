(function ($, Neon) {
  "use strict";

  const {
    routes,
    apiRequest,
    requireAuth,
    escapeHtml,
    toAbsoluteUrl,
    logout,
  } = Neon;

  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
  const postGrids = Array.from(document.querySelectorAll(".post-grid"));

  const editModal = document.getElementById("editModal");
  const editProfileBtn = document.getElementById("editProfileBtn");
  const editForm = document.getElementById("editForm");
  const logoutBtn = document.getElementById("logoutBtn");
  const profileMini = document.getElementById("profileMini");

  const profileUsername = document.getElementById("profileUsername");
  const profileFullName = document.getElementById("profileFullName");
  const profileBio = document.getElementById("profileBio");
  const profileAvatar = document.getElementById("profileAvatar");
  const profileInitial = document.getElementById("profileInitial");
  const profileMiniName = document.getElementById("profileMiniName");
  const profileMiniUsername = document.getElementById("profileMiniUsername");

  const postsCount = document.getElementById("postsCount");
  const followersCount = document.getElementById("followersCount");
  const followingCount = document.getElementById("followingCount");

  const postsGrid = document.getElementById("posts");
  const savedGrid = document.getElementById("saved");

  const nameInput = document.getElementById("nameInput");
  const handleInput = document.getElementById("handleInput");
  const bioInput = document.getElementById("bioInput");
  const imageInput = document.getElementById("imageInput");
  const saveProfileBtn = document.getElementById("saveProfileBtn");
  const editStatus = document.getElementById("editStatus");

  let currentProfile = null;
  let savedPostsLoaded = false;

  function normalizeUsername(value) {
    return String(value || "")
      .trim()
      .replace(/^@+/, "")
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9_.]/g, "")
      .toLowerCase();
  }

  function setStatus(message, type = "") {
    if (!editStatus) {
      return;
    }

    editStatus.textContent = message;
    editStatus.className = "edit-status";

    if (type) {
      editStatus.classList.add(type);
    }
  }

  function openModal(modal) {
    if (!modal) {
      return;
    }

    modal.classList.add("active");
  }

  function closeModal(modal) {
    if (!modal) {
      return;
    }

    modal.classList.remove("active");
  }

  function switchTab(tabId) {
    tabButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === tabId);
    });

    postGrids.forEach((grid) => {
      grid.classList.toggle("active", grid.id === tabId);
    });

    if (tabId === "saved" && !savedPostsLoaded) {
      loadSavedPosts();
    }
  }

  function bindTabs() {
    tabButtons.forEach((button) => {
      button.addEventListener("click", () => {
        switchTab(button.dataset.tab);
      });
    });
  }

  function bindModals() {
    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => {
        const modal = document.getElementById(button.dataset.close);
        closeModal(modal);
      });
    });

    if (editModal) {
      editModal.addEventListener("click", (event) => {
        if (event.target === editModal) {
          closeModal(editModal);
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeModal(editModal);
      }
    });
  }

  async function loadProfile() {
    currentProfile = await apiRequest(routes.myProfile);
    renderProfile(currentProfile);
    fillEditForm(currentProfile);
    await loadPosts();
  }

  function renderProfile(profile) {
    const username = profile.username || "neon_user";
    const fullName = String(profile.full_name || "").trim();
    const bio = String(profile.biography || "").trim();

    profileUsername.textContent = `@${username}`;

    if (fullName) {
      profileFullName.textContent = fullName;
      profileFullName.classList.remove("hidden");
    } else {
      profileFullName.textContent = "";
      profileFullName.classList.add("hidden");
    }

    if (bio) {
      profileBio.textContent = bio;
      profileBio.classList.remove("hidden");
    } else {
      profileBio.textContent = "";
      profileBio.classList.add("hidden");
    }

    Neon.setAvatarElement(profileAvatar, profile.image, username || fullName, fullName || username);

    if (profileInitial) {
      Neon.setAvatarElement(profileInitial, profile.image, username || fullName, fullName || username);
    }

    if (profileMiniName) {
      profileMiniName.textContent = fullName || username;
    }

    if (profileMiniUsername) {
      profileMiniUsername.textContent = `@${username}`;
    }

    document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
      Neon.setAvatarElement(item, profile.image, username || fullName, fullName || username);
    });

    postsCount.textContent = "0";
    followersCount.textContent = profile.followers_count || 0;
    followingCount.textContent = profile.following_count || 0;

    Neon.saveCurrentProfile(profile);
  }

  function fillEditForm(profile) {
    handleInput.value = profile.username || "";
    nameInput.value = profile.full_name || "";
    bioInput.value = profile.biography || "";
    imageInput.value = "";
    setStatus("Update your public profile details.");
  }

  async function updateProfile() {
    const username = normalizeUsername(handleInput.value);
    const fullName = nameInput.value.trim();
    const biography = bioInput.value.trim();

    if (!username) {
      setStatus("Username is required.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("username", username);
    formData.append("full_name", fullName);
    formData.append("biography", biography);

    if (imageInput.files.length) {
      formData.append("image", imageInput.files[0]);
    }

    saveProfileBtn.disabled = true;
    saveProfileBtn.textContent = "Saving...";
    setStatus("Saving changes...");

    try {
      const updatedProfile = await apiRequest(routes.myProfile, {
        method: "PATCH",
        body: formData,
      });

      currentProfile = updatedProfile;
      renderProfile(updatedProfile);
      fillEditForm(updatedProfile);
      closeModal(editModal);
    } catch (error) {
      setStatus(error.message || "Could not update profile.", "error");
    } finally {
      saveProfileBtn.disabled = false;
      saveProfileBtn.textContent = "Save changes";
    }
  }

  async function loadPosts() {
    if (!currentProfile) {
      return;
    }

    postsGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

    try {
      const data = await apiRequest(`${routes.userPosts(currentProfile.user)}?page_size=100`);
      const posts = Array.isArray(data) ? data : data.results || [];
      const totalCount = typeof data.count === "number" ? data.count : posts.length;

      postsCount.textContent = totalCount;
      renderPostGrid(postsGrid, posts, "No posts yet.");
    } catch (error) {
      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
    }
  }

  async function loadSavedPosts() {
    savedGrid.innerHTML = `<div class="empty-tile">Loading saved posts...</div>`;

    try {
      const data = await apiRequest(`${routes.savedPosts}?page_size=100`);
      const posts = Array.isArray(data) ? data : data.results || [];

      savedPostsLoaded = true;
      renderPostGrid(savedGrid, posts, "No saved posts yet.");
    } catch (error) {
      savedGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
    }
  }

  function renderPostGrid(container, posts, emptyMessage) {
    container.innerHTML = "";

    if (!posts.length) {
      container.innerHTML = `<div class="empty-tile">${escapeHtml(emptyMessage)}</div>`;
      return;
    }

    posts.forEach((post) => {
      container.appendChild(createPostTile(post));
    });
  }

  function createPostTile(post) {
    const tile = document.createElement("article");
    const caption = post.caption || "";
    const mediaMarkup = post.media ? renderMediaMarkup(post.media) : "";
    const likes = post.likes_count || 0;
    const comments = post.comments_count || 0;

    tile.className = `post-tile ${post.media ? "has-media" : ""}`;
    tile.title = caption || "Profile post";

    tile.innerHTML = `
      ${post.media ? `<div class="tile-media">${mediaMarkup}</div>` : ""}
      <div class="tile-overlay">
        <span>${likes} likes</span>
        <span>${comments} comments</span>
      </div>
    `;

    return tile;
  }

  function renderMediaMarkup(url) {
    const absoluteUrl = toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
      return `<video src="${escapeHtml(absoluteUrl)}" muted playsinline preload="metadata"></video>`;
    }

    return `<img src="${escapeHtml(absoluteUrl)}" alt="Profile post media" loading="lazy">`;
  }

  function bindEvents() {
    editProfileBtn.addEventListener("click", () => {
      fillEditForm(currentProfile || {});
      openModal(editModal);
      handleInput.focus({ preventScroll: true });
    });

    editForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await updateProfile();
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", logout);
    }

    if (profileMini) {
      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });
    }

    bindTabs();
    bindModals();
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();

    bindEvents();

    try {
      await loadProfile();
    } catch (error) {
      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
    }
  }

  init();
})(window.jQuery, window.Neon);