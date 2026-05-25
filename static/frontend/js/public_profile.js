const API_BASE_URL = window.location.origin;

    const STORAGE_KEYS = {
      access: "access_token",
      refresh: "refresh_token",
      user: "user",
    };

    const routes = {
      logout: `${API_BASE_URL}/account/logout/`,
      myProfile: `${API_BASE_URL}/account/profiles/me/`,
      profileByUser: (userId) => `${API_BASE_URL}/account/profiles/${userId}/`,
      userPosts: (userId) => `${API_BASE_URL}/content/posts/user/${userId}/`,
      follows: `${API_BASE_URL}/account/follows/`,
      unfollow: (userId) => `${API_BASE_URL}/account/follows/${userId}/`,
    };

    const publicProfilePage = document.querySelector(".public-profile-page");
    const postsGrid = document.getElementById("postsGrid");

    const publicAvatar = document.getElementById("publicAvatar");
    const publicProfileImage = document.getElementById("publicProfileImage");
    const publicAvatarText = document.getElementById("publicAvatarText");
    const publicFullName = document.getElementById("publicFullName");
    const publicUsername = document.getElementById("publicUsername");
    const publicBio = document.getElementById("publicBio");

    const postsCount = document.getElementById("postsCount");
    const followersCount = document.getElementById("followersCount");
    const followingCount = document.getElementById("followingCount");
    const privacyState = document.getElementById("privacyState");

    const followBtn = document.getElementById("followBtn");
    const messageBtn = document.getElementById("messageBtn");
    const messageTopBtn = document.getElementById("messageTopBtn");
    const searchBtn = document.getElementById("searchBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const topLogoutBtn = document.getElementById("topLogoutBtn");

    const profileMini = document.getElementById("profileMini");
    const miniAvatar = document.getElementById("miniAvatar");
    const miniImage = document.getElementById("miniImage");
    const miniInitial = document.getElementById("miniInitial");
    const miniName = document.getElementById("miniName");
    const miniHandle = document.getElementById("miniHandle");

    const previewModal = document.getElementById("previewModal");
    const previewTitle = document.getElementById("previewTitle");
    const previewCard = document.getElementById("previewCard");

    let viewerProfile = null;
    let publicProfile = null;

    function getAccessToken() {
      return localStorage.getItem(STORAGE_KEYS.access);
    }

    function getRefreshToken() {
      return localStorage.getItem(STORAGE_KEYS.refresh);
    }

    function clearAuth() {
      localStorage.removeItem(STORAGE_KEYS.access);
      localStorage.removeItem(STORAGE_KEYS.refresh);
      localStorage.removeItem(STORAGE_KEYS.user);
    }

    function requireAuth() {
      if (!getAccessToken()) {
        window.location.href = "/";
      }
    }

    async function apiRequest(url, options = {}) {
      const token = getAccessToken();
      const isFormData = options.body instanceof FormData;

      const headers = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {}),
      };

      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        clearAuth();
        window.location.href = "/";
        throw new Error("Unauthorized.");
      }

      if (response.status === 204) {
        return {};
      }

      const data = await getJson(response);

      if (!response.ok) {
        throw new Error(data.detail || "Request failed.");
      }

      return data;
    }

    async function getJson(response) {
      try {
        return await response.json();
      } catch {
        return {};
      }
    }

    function escapeHtml(value) {
      return String(value || "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }

    function toAbsoluteUrl(url) {
      if (!url) {
        return "";
      }

      if (url.startsWith("http")) {
        return url;
      }

      return `${API_BASE_URL}${url}`;
    }

    function getInitial(value) {
      const clean = String(value || "N").trim();
      return clean ? clean[0].toUpperCase() : "N";
    }

    function getTargetUserId() {
      const templateUserId = publicProfilePage.dataset.userId;

      if (templateUserId && templateUserId !== "{{ user_id }}") {
        return Number(templateUserId);
      }

      const match = window.location.pathname.match(/\/users\/(\d+)\/?/);

      if (match) {
        return Number(match[1]);
      }

      return null;
    }

    function setAvatar(wrapper, imageElement, textElement, imageUrl, fallbackText) {
      const initial = getInitial(fallbackText);

      textElement.textContent = initial;

      if (imageUrl) {
        imageElement.src = toAbsoluteUrl(imageUrl);
        wrapper.classList.add("has-image");
        return;
      }

      imageElement.src = "";
      wrapper.classList.remove("has-image");
    }

    function openModal(modal) {
      modal.classList.add("active");
    }

    function closeModal(modal) {
      modal.classList.remove("active");
    }

    async function loadViewerProfile() {
      try {
        viewerProfile = await apiRequest(routes.myProfile);

        const username = viewerProfile.username || "neon_user";
        const fullName = viewerProfile.full_name || "Neon User";

        miniName.textContent = fullName;
        miniHandle.textContent = `@${username}`;

        setAvatar(
          miniAvatar,
          miniImage,
          miniInitial,
          viewerProfile.image,
          username || fullName
        );

        localStorage.setItem(
          STORAGE_KEYS.user,
          JSON.stringify({
            id: viewerProfile.user,
            username,
          })
        );
      } catch {
        miniName.textContent = "Neon User";
        miniHandle.textContent = "@freedom";
      }
    }

    async function loadPublicProfile() {
      const targetUserId = getTargetUserId();

      if (!targetUserId) {
        throw new Error("User id was not found in URL.");
      }

      publicProfile = await apiRequest(routes.profileByUser(targetUserId));
      renderPublicProfile(publicProfile);
      await loadPublicPosts(publicProfile.user || targetUserId);
    }

    function renderPublicProfile(profile) {
      const username = profile.username || "unknown";
      const fullName = profile.full_name || username;
      const biography = profile.biography || "No biography yet.";
      const isOwnProfile = viewerProfile && Number(viewerProfile.user) === Number(profile.user);

      publicFullName.textContent = fullName;
      publicUsername.textContent = `@${username}`;
      publicBio.textContent = biography;

      postsCount.textContent = "0";
      followersCount.textContent = profile.followers_count || 0;
      followingCount.textContent = profile.following_count || 0;
      privacyState.textContent = profile.is_private ? "Private" : "Public";

      setAvatar(
        publicAvatar,
        publicProfileImage,
        publicAvatarText,
        profile.image,
        username || fullName
      );

      if (isOwnProfile) {
        followBtn.textContent = "Your profile";
        followBtn.disabled = true;
        messageBtn.disabled = true;
        messageBtn.textContent = "Message";
        messageTopBtn.disabled = true;
        return;
      }

      updateFollowButton();
    }

    function updateFollowButton() {
      if (!publicProfile) {
        return;
      }

      followBtn.disabled = false;
      followBtn.textContent = publicProfile.is_followed_by_me ? "Following" : "Follow";
      followBtn.classList.toggle("following", Boolean(publicProfile.is_followed_by_me));
    }

    async function toggleFollow() {
      if (!publicProfile) {
        return;
      }

      followBtn.disabled = true;

      try {
        if (publicProfile.is_followed_by_me) {
          await apiRequest(routes.unfollow(publicProfile.user), {
            method: "DELETE",
          });

          publicProfile.is_followed_by_me = false;
          publicProfile.followers_count = Math.max(
            Number(publicProfile.followers_count || 0) - 1,
            0
          );
        } else {
          await apiRequest(routes.follows, {
            method: "POST",
            body: JSON.stringify({
              to_user: publicProfile.user,
            }),
          });

          publicProfile.is_followed_by_me = true;
          publicProfile.followers_count = Number(publicProfile.followers_count || 0) + 1;
        }

        followersCount.textContent = publicProfile.followers_count || 0;
        updateFollowButton();
      } catch (error) {
        alert(error.message);
      } finally {
        followBtn.disabled = false;
      }
    }

    async function loadPublicPosts(userId) {
      postsGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

      try {
        const data = await apiRequest(routes.userPosts(userId));
        const posts = Array.isArray(data) ? data : data.results || [];

        postsCount.textContent = posts.length;
        renderPostGrid(posts);

        if (!posts.length) {
          postsGrid.innerHTML = `<div class="empty-tile">No posts yet.</div>`;
        }
      } catch (error) {
        const message = publicProfile && publicProfile.is_private
          ? "This account is private. Follow this user to view posts."
          : error.message;

        postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(message)}</div>`;
      }
    }

    function renderPostGrid(posts) {
      postsGrid.innerHTML = "";

      posts.forEach((post) => {
        postsGrid.appendChild(createPostTile(post));
      });

      bindTileGlow();
    }

    function createPostTile(post) {
      const tile = document.createElement("article");
      const username = post.username || publicProfile?.username || "unknown";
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
          <p style="color: var(--muted); font-weight: 800;">♥ ${likes} · 💬 ${comments}</p>
        </div>
      `;

      tile.innerHTML = `
        ${post.media ? `<div class="tile-media">${mediaMarkup}</div>` : ""}
        <span class="tile-badge">♥ ${likes}</span>
        <div class="tile-content">
          <strong>${escapeHtml(title || "Post")}</strong>
          <span>${comments} comments</span>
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

    function openMessagePage() {
      if (!publicProfile || messageBtn.disabled) {
        return;
      }

      window.location.href = `/direct/?user_id=${publicProfile.user}`;
    }

    async function logout() {
      const refresh = getRefreshToken();

      try {
        if (refresh) {
          await apiRequest(routes.logout, {
            method: "POST",
            body: JSON.stringify({ refresh }),
          });
        }
      } finally {
        clearAuth();
        window.location.href = "/";
      }
    }

    function bindEvents() {
      followBtn.addEventListener("click", async () => {
        await toggleFollow();
      });

      messageBtn.addEventListener("click", openMessagePage);
      messageTopBtn.addEventListener("click", openMessagePage);

      searchBtn.addEventListener("click", () => {
        window.location.href = "/explore/";
      });

      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });

      logoutBtn.addEventListener("click", logout);
      topLogoutBtn.addEventListener("click", logout);

      document.querySelectorAll("[data-close]").forEach((button) => {
        button.addEventListener("click", () => {
          const modal = document.getElementById(button.dataset.close);
          closeModal(modal);
        });
      });

      previewModal.addEventListener("click", (event) => {
        if (event.target === previewModal) {
          closeModal(previewModal);
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          closeModal(previewModal);
        }
      });
    }

    async function init() {
      requireAuth();
      bindEvents();

      try {
        await loadViewerProfile();
        await loadPublicProfile();
      } catch (error) {
        publicFullName.textContent = "Profile unavailable";
        publicUsername.textContent = "@unknown";
        publicBio.textContent = error.message;
        postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
        followBtn.disabled = true;
        messageBtn.disabled = true;
        messageTopBtn.disabled = true;
      }
    }

    init();