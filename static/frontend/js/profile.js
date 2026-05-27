(function ($, Neon) {
  "use strict";

const { routes, STORAGE_KEYS, apiRequest, clearAuth, getAccessToken, getRefreshToken, requireAuth, escapeHtml, toAbsoluteUrl, getInitial, logout } = Neon;

const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
    const postGrids = Array.from(document.querySelectorAll(".post-grid"));

    const editModal = document.getElementById("editModal");
    const previewModal = document.getElementById("previewModal");
    const editProfileBtn = document.getElementById("editProfileBtn");
    const createBtn = document.getElementById("createBtn");
    const shareProfileBtn = document.getElementById("shareProfileBtn");
    const editForm = document.getElementById("editForm");
    const logoutBtn = document.getElementById("logoutBtn");
    const topLogoutBtn = document.getElementById("topLogoutBtn");
    const searchBtn = document.getElementById("searchBtn");
    const profileMini = document.getElementById("profileMini");

    const profileName = document.getElementById("profileName");
    const profileHandle = document.getElementById("profileHandle");
    const profileBio = document.getElementById("profileBio");
    const profileAvatar = document.getElementById("profileAvatar");
    const profileInitial = document.getElementById("profileInitial");
    const profileMiniName = document.getElementById("profileMiniName");
    const profileMiniUsername = document.getElementById("profileMiniUsername");

    const postsCount = document.getElementById("postsCount");
    const followersCount = document.getElementById("followersCount");
    const followingCount = document.getElementById("followingCount");
    const privacyState = document.getElementById("privacyState");

    const postsGrid = document.getElementById("posts");
    const savedGrid = document.getElementById("saved");
    const taggedGrid = document.getElementById("tagged");

    const nameInput = document.getElementById("nameInput");
    const handleInput = document.getElementById("handleInput");
    const bioInput = document.getElementById("bioInput");
    const imageInput = document.getElementById("imageInput");
    const privateInput = document.getElementById("privateInput");

    const previewTitle = document.getElementById("previewTitle");
    const previewCard = document.getElementById("previewCard");

    let currentProfile = null;

    function normalizeUsername(value) {
      return String(value || "")
        .trim()
        .replace(/^@+/, "")
        .replace(/\s+/g, "")
        .replace(/[^a-zA-Z0-9_.]/g, "");
    }

    function openModal(modal) {
      modal.classList.add("active");
    }

    function closeModal(modal) {
      modal.classList.remove("active");
    }

    function switchTab(tabId) {
      tabButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.tab === tabId);
      });

      postGrids.forEach((grid) => {
        grid.classList.toggle("active", grid.id === tabId);
      });

      if (tabId === "saved") {
        loadSavedPosts();
      }

      if (tabId === "tagged") {
        taggedGrid.innerHTML = `<div class="empty-tile">Tagged posts are not available in your current API.</div>`;
      }
    }

    function bindTabs() {
      tabButtons.forEach((button) => {
        button.addEventListener("click", () => {
          switchTab(button.dataset.tab);
        });
      });
    }

    function bindTileGlow() {
      Array.from(document.querySelectorAll(".post-tile")).forEach((tile) => {
        tile.addEventListener("pointermove", (event) => {
          const rect = tile.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;

          tile.style.setProperty("--x", `${x}%`);
          tile.style.setProperty("--y", `${y}%`);
        });

        tile.addEventListener("click", () => {
          previewTitle.textContent = tile.dataset.title || "Post preview";
          previewCard.innerHTML = tile.dataset.preview || "";
          openModal(previewModal);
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

      [editModal, previewModal].forEach((modal) => {
        modal.addEventListener("click", (event) => {
          if (event.target === modal) {
            closeModal(modal);
          }
        });
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          closeModal(editModal);
          closeModal(previewModal);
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
      const username = profile.username || "freedom";
      const fullName = profile.full_name || "Neon User";
      const bio = profile.biography || "Building a cleaner social space for open expression, design culture and fearless ideas.";
      profileName.textContent = fullName;
      profileHandle.textContent = `@${username}`;
      profileBio.textContent = bio;
      Neon.setAvatarElement(profileAvatar, profile.image, username || fullName, fullName);
      Neon.setAvatarElement(profileInitial, profile.image, username || fullName, fullName);
      profileMiniName.textContent = fullName;
      profileMiniUsername.textContent = `@${username}`;

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, profile.image, username || fullName, fullName);
      });
      profileMiniUsername.textContent = `@${username}`;

      postsCount.textContent = "0";
      followersCount.textContent = profile.followers_count || 0;
      followingCount.textContent = profile.following_count || 0;
      privacyState.textContent = profile.is_private ? "Private" : "Public";

      Neon.saveCurrentProfile(profile);
    }

    function fillEditForm(profile) {
      nameInput.value = profile.full_name || "";
      handleInput.value = profile.username || "";
      bioInput.value = profile.biography || "";
      privateInput.checked = Boolean(profile.is_private);
      imageInput.value = "";
    }

    async function updateProfile() {
      const username = normalizeUsername(handleInput.value);
      const fullName = nameInput.value.trim();
      const biography = bioInput.value.trim();

      if (!username) {
        alert("Username is required.");
        return;
      }

      const formData = new FormData();
      formData.append("username", username);
      formData.append("full_name", fullName);
      formData.append("biography", biography);
      formData.append("is_private", privateInput.checked ? "true" : "false");

      if (imageInput.files.length) {
        formData.append("image", imageInput.files[0]);
      }

      const updatedProfile = await apiRequest(routes.myProfile, {
        method: "PATCH",
        body: formData,
      });

      currentProfile = updatedProfile;
      renderProfile(updatedProfile);
      fillEditForm(updatedProfile);
      closeModal(editModal);
    }

    async function loadPosts() {
      if (!currentProfile) {
        return;
      }

      postsGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

      try {
        const data = await apiRequest(routes.userPosts(currentProfile.user));
        const posts = Array.isArray(data) ? data : data.results || [];

        postsCount.textContent = posts.length;
        renderPostGrid(postsGrid, posts, "Post");

        if (!posts.length) {
          postsGrid.innerHTML = `<div class="empty-tile">No posts yet.</div>`;
        }
      } catch (error) {
        postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
      }
    }

    async function loadSavedPosts() {
      savedGrid.innerHTML = `<div class="empty-tile">Loading saved posts...</div>`;

      try {
        const data = await apiRequest(`${routes.savedPosts}?page_size=30`);
        const items = Array.isArray(data) ? data : data.results || [];
        const posts = items.map(normalizeSavedPost).filter(Boolean);

        renderPostGrid(savedGrid, posts, "Saved");

        if (!posts.length) {
          savedGrid.innerHTML = `<div class="empty-tile">No saved posts yet.</div>`;
        }
      } catch (error) {
        savedGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
      }
    }

    function normalizeSavedPost(item) {
      if (!item) {
        return null;
      }

      if (item.post && typeof item.post === "object") {
        return item.post;
      }

      return item;
    }

    function renderPostGrid(container, posts, badge) {
      container.innerHTML = "";

      posts.forEach((post) => {
        container.appendChild(createPostTile(post, badge));
      });

      bindTileGlow();
    }

    function createPostTile(post, badge) {
      const tile = document.createElement("article");
      const username = post.username || currentProfile?.username || "unknown";
      const title = post.caption || username;
      const likes = post.likes_count || 0;
      const comments = post.comments_count || 0;
      const mediaMarkup = post.media ? renderMediaMarkup(post.media) : "";

      tile.className = `post-tile ${post.media ? "has-media" : ""}`;
      tile.dataset.title = title || "Post preview";
      tile.dataset.preview = `
        <div style="display: grid; gap: 12px;">
          ${mediaMarkup}
          <p style="line-height: 1.6;">${escapeHtml(post.caption || "")}</p>
          <p style="color: var(--muted); font-weight: 800;">${Neon.iconHtml("heart.png")} ${likes} · ${Neon.iconHtml("bubble-chat.png")} ${comments}</p>
        </div>
      `;

      tile.innerHTML = `
        ${post.media ? `<div class="tile-media">${mediaMarkup}</div>` : ""}
        <span class="tile-badge">${escapeHtml(badge)}</span>
        <div class="tile-content">
          <strong>${escapeHtml(title || "Post")}</strong>
          <span>${likes} likes · ${comments} comments</span>
        </div>
      `;

      return tile;
    }

    function renderMediaMarkup(url) {
      const absoluteUrl = toAbsoluteUrl(url);
      const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

      if (isVideo) {
        return `<video src="${escapeHtml(absoluteUrl)}" controls playsinline></video>`;
      }

      return `<img src="${escapeHtml(absoluteUrl)}" alt="post media">`;
    }function bindEvents() {
      editProfileBtn.addEventListener("click", () => {
        fillEditForm(currentProfile || {});
        openModal(editModal);
        nameInput.focus({ preventScroll: true });
      });

      createBtn.addEventListener("click", () => {
        window.location.href = "/home/";
      });

      shareProfileBtn.addEventListener("click", async () => {
        const shareText = `${profileName.textContent.trim()} ${window.location.origin}/profile/`;

        if (navigator.share) {
          await navigator.share({
            title: "Neon Profile",
            text: shareText,
          });
          return;
        }

        await navigator.clipboard.writeText(shareText);
        shareProfileBtn.textContent = "Copied";
        window.setTimeout(() => {
          shareProfileBtn.textContent = "Share";
        }, 1200);
      });

      editForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        try {
          await updateProfile();
        } catch (error) {
          alert(error.message);
        }
      });

      logoutBtn.addEventListener("click", logout);
      topLogoutBtn.addEventListener("click", logout);

      searchBtn.addEventListener("click", () => {
        window.location.href = "/explore/";
      });

      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });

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
