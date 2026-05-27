(function ($, Neon) {
  "use strict";

const { routes, STORAGE_KEYS, apiRequest, clearAuth, getAccessToken, getRefreshToken, getStoredUser, requireAuth, escapeHtml, toAbsoluteUrl, getInitial, logout } = Neon;

const searchInput = document.getElementById("searchInput");
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
    const exploreGrid = document.getElementById("exploreGrid");
    const emptyState = document.getElementById("emptyState");
    const searchButtons = Array.from(document.querySelectorAll('[data-panel="search"], [aria-label="Search"]'));
    const loadMoreBtn = document.getElementById("loadMoreBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const profileMini = document.getElementById("profileMini");
    const profileInitial = document.getElementById("profileInitial");
    const profileName = document.getElementById("profileMiniName");
    const profileUsername = document.getElementById("profileMiniUsername");
    const openMessagesBtn = document.getElementById("openMessagesBtn");

    let activeFilter = "all";
    let nextPopularUrl = null;
    let currentItems = [];
    let searchTimeout = null;

    function normalize(value) {
      return String(value || "").toLowerCase().trim();
    }

    async function loadProfile() {
      try {
        const profile = await apiRequest(routes.myProfile);
        const username = profile.username || "neon_user";
        const fullName = profile.full_name || "Neon User";

        Neon.setAvatarElement(profileInitial, profile.image, username || fullName, fullName);

        document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
          Neon.setAvatarElement(item, profile.image, username || fullName, fullName);
        });        profileName.textContent = fullName;
        profileUsername.textContent = `@${username}`;
      } catch {
        const storedUser = getStoredUser();
        const username = storedUser?.username || "neon_user";

        Neon.setAvatarElement(profileInitial, "", username);        profileName.textContent = "Neon User";
        profileUsername.textContent = `@${username}`;
        Neon.saveCurrentProfile(profile);
      }
    }

    async function loadPopularPosts({ reset = false } = {}) {
      try {
        if (reset) {
          nextPopularUrl = null;
          exploreGrid.innerHTML = `<p class="empty-state active">Loading popular posts...</p>`;
        }

        const url = reset
          ? `${routes.feed}?ordering=popular&page_size=18`
          : nextPopularUrl;

        if (!url) {
          return;
        }

        const data = await apiRequest(url);
        const posts = Array.isArray(data) ? data : data.results || [];
        nextPopularUrl = data.next || null;

        const items = posts.map((post, index) => ({
          type: "posts",
          data: post,
          size: getCardSize(index),
        }));

        if (reset) {
          currentItems = items;
        } else {
          currentItems = [...currentItems, ...items];
        }

        renderItems();
        loadMoreBtn.classList.toggle("hidden", !nextPopularUrl);
      } catch (error) {
        exploreGrid.innerHTML = `<div class="empty-state active"><div><strong>${escapeHtml(error.message)}</strong><span>Could not load explore.</span></div></div>`;
        loadMoreBtn.classList.add("hidden");
      }
    }

    async function searchExplore(query) {
      if (!query) {
        await loadPopularPosts({ reset: true });
        return;
      }

      exploreGrid.innerHTML = `<p class="empty-state active">Searching...</p>`;
      loadMoreBtn.classList.add("hidden");

      try {
        const cleanQuery = query.replace(/^#/, "");

        const [usersData, postsData] = await Promise.all([
          apiRequest(`${routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=18`),
          apiRequest(`${routes.searchPosts}?q=${encodeURIComponent(cleanQuery)}&page_size=18`),
        ]);

        const users = Array.isArray(usersData) ? usersData : usersData.results || [];
        const posts = Array.isArray(postsData) ? postsData : postsData.results || [];

        currentItems = [
          ...posts.map((post, index) => ({
            type: "posts",
            data: post,
            size: getCardSize(index),
          })),
          ...users.map((user, index) => ({
            type: "users",
            data: user,
            size: getCardSize(index + posts.length),
          })),
        ];

        renderItems();
      } catch (error) {
        exploreGrid.innerHTML = `<div class="empty-state active"><div><strong>${escapeHtml(error.message)}</strong><span>Search failed.</span></div></div>`;
      }
    }

    function renderItems() {
      exploreGrid.innerHTML = "";

      const filteredItems = currentItems.filter((item) => {
        return activeFilter === "all" || item.type === activeFilter;
      });

      if (!filteredItems.length) {
        emptyState.classList.add("active");
        return;
      }

      emptyState.classList.remove("active");

      filteredItems.forEach((item) => {
        if (item.type === "users") {
          exploreGrid.appendChild(createUserCard(item.data, item.size));
          return;
        }

        exploreGrid.appendChild(createPostCard(item.data, item.size));
      });

      bindCardMouseGlow();
    }

    function createPostCard(post, size) {
      const card = document.createElement("article");
      const username = post.username || "unknown";
      const hashtags = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

      card.className = `explore-card ${size} ${post.media ? "has-media" : ""}`;
      card.dataset.category = "posts";
      card.dataset.title = `${username} ${post.caption || ""} ${hashtags}`;

      card.innerHTML = `
        ${post.media ? `<div class="card-media">${renderMediaMarkup(post.media)}</div>` : ""}
        <span class="card-meta">${Neon.iconHtml("heart.png")} ${post.likes_count || 0}</span>
        <span class="hover-glow"></span>
        <div class="card-content">
          <strong>${escapeHtml(username)}</strong>
          <span>${escapeHtml(hashtags || post.caption || "Post")}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        const firstTag = Array.isArray(post.hashtags) && post.hashtags.length
          ? post.hashtags[0]
          : "";

        if (firstTag) {
          searchInput.value = firstTag;
          searchExplore(firstTag);
        }
      });

      return card;
    }

    function createUserCard(user, size) {
      const card = document.createElement("article");
      const username = user.username || "unknown";
      const fullName = user.full_name || "";
      const targetUserId = user.user || user.id;

      card.className = `explore-card ${size} user-card`;
      card.dataset.category = "users";
      card.dataset.title = `${username} ${fullName}`;

      card.innerHTML = `
        <button class="card-action ${user.is_followed_by_me ? "following" : ""}" type="button">
          ${user.is_followed_by_me ? "Following" : "Follow"}
        </button>
        <span class="card-meta">${user.is_private ? "Private" : "Public"}</span>
        <span class="hover-glow"></span>
        <div class="card-content">
          <strong>@${escapeHtml(username)}</strong>
          <span>${escapeHtml(fullName || "User profile")}</span>
        </div>
      `;

      const followButton = card.querySelector(".card-action");

      followButton.addEventListener("click", async (event) => {
        event.stopPropagation();
        await toggleFollow(user, followButton);
      });

      card.addEventListener("click", () => {
        window.location.href = `/users/${targetUserId}/`;
      });

      return card;
    }

    function renderMediaMarkup(url) {
      const absoluteUrl = toAbsoluteUrl(url);
      const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

      if (isVideo) {
        return `<video src="${escapeHtml(absoluteUrl)}" muted playsinline></video>`;
      }

      return `<img src="${escapeHtml(absoluteUrl)}" alt="post media" />`;
    }

    async function toggleFollow(user, button) {
      const targetUserId = user.user || user.id;
      const currentUser = getStoredUser();

      if (currentUser && Number(currentUser.id) === Number(targetUserId)) {
        button.classList.add("hidden");
        return;
      }

      button.disabled = true;

      try {
        if (user.is_followed_by_me) {
          await apiRequest(routes.unfollow(targetUserId), {
            method: "DELETE",
          });

          user.is_followed_by_me = false;
        } else {
          await apiRequest(routes.follows, {
            method: "POST",
            body: JSON.stringify({
              to_user: targetUserId,
            }),
          });

          user.is_followed_by_me = true;
        }

        button.textContent = user.is_followed_by_me ? "Following" : "Follow";
        button.classList.toggle("following", Boolean(user.is_followed_by_me));
      } catch (error) {
        alert(error.message);
      } finally {
        button.disabled = false;
      }
    }

    function getCardSize(index) {
      const sizes = ["large", "small", "small", "tall", "wide", "small", "small", "wide", "small", "tall", "small", "small"];
      return sizes[index % sizes.length];
    }

    function setActiveFilter(button) {
      activeFilter = button.dataset.filter;

      filterButtons.forEach((item) => {
        item.classList.toggle("active", item === button);
      });

      renderItems();
    }

    function bindFilterButtons() {
      filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
          setActiveFilter(button);
        });
      });
    }

    function bindSearchFocus() {
      searchButtons.forEach((button) => {
        button.addEventListener("click", () => {
          searchInput.focus({ preventScroll: true });
        });
      });
    }

    function bindCardMouseGlow() {
      const cards = Array.from(document.querySelectorAll(".explore-card"));

      cards.forEach((card) => {
        card.addEventListener("pointermove", (event) => {
          const rect = card.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;

          card.style.setProperty("--x", `${x}%`);
          card.style.setProperty("--y", `${y}%`);
        });
      });
    }function bindEvents() {
      searchInput.addEventListener("input", () => {
        const query = normalize(searchInput.value);

        window.clearTimeout(searchTimeout);
        searchTimeout = window.setTimeout(async () => {
          await searchExplore(query);
        }, 350);
      });

      searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();

          const query = normalize(searchInput.value);

          if (query) {
            window.history.replaceState({}, "", `/explore/?q=${encodeURIComponent(query)}`);
            searchExplore(query);
          }
        }
      });

      logoutBtn.addEventListener("click", async () => {
        await logout();
      });

      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });

      openMessagesBtn.addEventListener("click", () => {
        window.location.href = "/direct/";
      });

      bindFilterButtons();
      bindSearchFocus();
    }

    async function init() {
      requireAuth();
      Neon.enforceCompletedProfile();
      bindEvents();

      await loadProfile();

      const initialQuery = new URLSearchParams(window.location.search).get("q");

      if (initialQuery) {
        searchInput.value = initialQuery;
        await searchExplore(initialQuery);
      } else {
        await loadPopularPosts({ reset: true });
      }
    }

    init();
})(window.jQuery, window.Neon);
