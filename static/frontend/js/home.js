    const API_BASE_URL = window.location.origin;

    const STORAGE_KEYS = {
      access: "access_token",
      refresh: "refresh_token",
      user: "user",
    };

    const routes = {
      logout: `${API_BASE_URL}/account/logout/`,
      myProfile: `${API_BASE_URL}/account/profiles/me/`,
      feed: `${API_BASE_URL}/content/feed/`,
      createPost: `${API_BASE_URL}/content/posts/`,
      likes: `${API_BASE_URL}/content/likes/`,
      savedPosts: `${API_BASE_URL}/content/saved-posts/`,
      searchUsers: `${API_BASE_URL}/content/search/users/`,
      searchPosts: `${API_BASE_URL}/content/search/posts/`,
      postComments: (postId) => `${API_BASE_URL}/content/posts/${postId}/comments/`,
      userPosts: (userId) => `${API_BASE_URL}/content/posts/user/${userId}/`,
    };

    const composerForm = document.getElementById("composerForm");
    const postInput = document.getElementById("postInput");
    const mediaInput = document.getElementById("mediaInput");
    const mediaLabel = document.getElementById("mediaLabel");
    const publishBtn = document.getElementById("publishBtn");
    const composerMessage = document.getElementById("composerMessage");
    const feedStream = document.getElementById("feedStream");
    const loadMoreBtn = document.getElementById("loadMoreBtn");

    const profileInitial = document.getElementById("profileInitial");
    const composerInitial = document.getElementById("composerInitial");
    const profileName = document.getElementById("profileName");
    const profileUsername = document.getElementById("profileUsername");
    const goProfileBtn = document.getElementById("goProfileBtn");
    const followersCount = document.getElementById("followersCount");
    const postsCount = document.getElementById("postsCount");

    const searchForm = document.getElementById("searchForm");
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");
    const focusSearchBtn = document.getElementById("focusSearchBtn");
    const messagesShortcutBtn = document.getElementById("messagesShortcutBtn");
    const trendList = document.getElementById("trendList");

    const logoutBtn = document.getElementById("logoutBtn");
    const navButtons = Array.from(document.querySelectorAll(".nav-btn"));

    let nextFeedUrl = null;
    let currentProfile = null;
    let searchTimeout = null;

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

    function formatDate(value) {
      if (!value) {
        return "just now";
      }

      return new Date(value).toLocaleString();
    }

    function getInitial(value) {
      const cleaned = String(value || "N").trim();
      return cleaned ? cleaned[0].toUpperCase() : "N";
    }

    function setComposerMessage(message, type = "") {
      composerMessage.textContent = message;
      composerMessage.className = "composer-message";

      if (type) {
        composerMessage.classList.add(type);
      }
    }

    function updatePublishState() {
      const text = postInput.value.trim();
      const hasMedia = Boolean(mediaInput.files.length);

      publishBtn.disabled = !text || !hasMedia;

      if (!hasMedia) {
        setComposerMessage("Select an image or video before publishing.");
        return;
      }

      if (!text) {
        setComposerMessage("Write a caption. Hashtags will be extracted from it.");
        return;
      }

      setComposerMessage("Ready to publish.", "success");
    }

    async function loadProfile() {
      try {
        currentProfile = await apiRequest(routes.myProfile);

        const username = currentProfile.username || "neon_user";
        const fullName = currentProfile.full_name || "Neon User";
        const initial = getInitial(username);

        profileName.textContent = fullName;
        profileUsername.textContent = `@${username}`;
        profileInitial.textContent = initial;
        composerInitial.textContent = initial;
        goProfileBtn.textContent = initial;
        followersCount.textContent = currentProfile.followers_count || 0;
      } catch {
        profileName.textContent = "Neon User";
        profileUsername.textContent = "@freedom";
      }
    }

    async function loadMyPostsCount() {
      if (!currentProfile) {
        return;
      }

      try {
        const data = await apiRequest(routes.userPosts(currentProfile.user));
        const posts = Array.isArray(data) ? data : data.results || [];
        postsCount.textContent = posts.length;
      } catch {
        postsCount.textContent = "0";
      }
    }

    async function loadFeed({ reset = false } = {}) {
      try {
        if (reset) {
          nextFeedUrl = null;
          feedStream.innerHTML = `<p class="composer-message">Loading feed...</p>`;
        }

        const url = reset
          ? `${routes.feed}?ordering=popular&page_size=10`
          : nextFeedUrl;

        if (!url) {
          return;
        }

        const data = await apiRequest(url);
        const posts = Array.isArray(data) ? data : data.results || [];
        nextFeedUrl = data.next || null;

        if (reset) {
          feedStream.innerHTML = "";
        }

        if (!posts.length && reset) {
          feedStream.innerHTML = `<p class="composer-message">No posts found.</p>`;
          loadMoreBtn.classList.add("hidden");
          return;
        }

        posts.forEach((post) => {
          feedStream.appendChild(createPostElement(post));
        });

        loadMoreBtn.classList.toggle("hidden", !nextFeedUrl);
        renderTrends(posts);
      } catch (error) {
        feedStream.innerHTML = `<p class="composer-message error">${escapeHtml(error.message)}</p>`;
        loadMoreBtn.classList.add("hidden");
      }
    }

    function createPostElement(post) {
      const article = document.createElement("article");
      article.className = "post-card";

      const username = post.username || "unknown";
      const hashtags = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

      article.innerHTML = `
        <header class="post-head">
          <div class="post-author">
            <div class="avatar">${escapeHtml(getInitial(username))}</div>

            <div>
              <strong>${escapeHtml(username)}</strong>
              <span>@${escapeHtml(username)} · ${escapeHtml(formatDate(post.created_at))}</span>
            </div>
          </div>

          <button class="post-menu" type="button" aria-label="More">⋯</button>
        </header>

        <p class="post-text">${escapeHtml(post.caption || "")}</p>

        ${hashtags ? `<p class="post-text" style="color: var(--accent);">${escapeHtml(hashtags)}</p>` : ""}

        ${post.media ? `
          <div class="post-media has-real-media">
            ${renderMediaMarkup(post.media)}
          </div>
        ` : ""}

        <footer class="post-actions">
          <button class="action-btn like-btn ${post.is_liked ? "liked" : ""}" type="button">
            ${post.is_liked ? "♥" : "♡"} ${post.likes_count || 0}
          </button>

          <button class="action-btn comment-toggle-btn" type="button">
            💬 ${post.comments_count || 0}
          </button>

          <button class="action-btn save-btn ${post.is_saved ? "liked" : ""}" type="button">
            ${post.is_saved ? "✓ Saved" : "↗ Save"}
          </button>
        </footer>

        <div class="comment-panel">
          <div class="comment-list"></div>

          <form class="comment-form">
            <input type="text" placeholder="Add a comment..." />
            <button type="submit">Post</button>
          </form>
        </div>
      `;

      const likeButton = article.querySelector(".like-btn");
      const saveButton = article.querySelector(".save-btn");
      const commentToggleButton = article.querySelector(".comment-toggle-btn");
      const commentPanel = article.querySelector(".comment-panel");
      const commentList = article.querySelector(".comment-list");
      const commentForm = article.querySelector(".comment-form");
      const commentInput = commentForm.querySelector("input");

      likeButton.addEventListener("click", async () => {
        await toggleLike(post, likeButton);
      });

      saveButton.addEventListener("click", async () => {
        await toggleSave(post, saveButton);
      });

      commentToggleButton.addEventListener("click", async () => {
        commentPanel.classList.toggle("open");

        if (commentPanel.classList.contains("open")) {
          await loadComments(post.id, commentList);
        }
      });

      commentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const text = commentInput.value.trim();

        if (!text) {
          return;
        }

        await apiRequest(routes.postComments(post.id), {
          method: "POST",
          body: JSON.stringify({ text }),
        });

        commentInput.value = "";
        post.comments_count = Number(post.comments_count || 0) + 1;
        commentToggleButton.textContent = `💬 ${post.comments_count}`;
        await loadComments(post.id, commentList);
      });

      return article;
    }

    function renderMediaMarkup(url) {
      const absoluteUrl = toAbsoluteUrl(url);
      const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

      if (isVideo) {
        return `<video src="${escapeHtml(absoluteUrl)}" controls playsinline></video>`;
      }

      return `<img src="${escapeHtml(absoluteUrl)}" alt="post media" />`;
    }

    async function toggleLike(post, button) {
      button.disabled = true;

      try {
        if (post.is_liked) {
          await apiRequest(`${routes.likes}${post.id}/`, {
            method: "DELETE",
          });

          post.is_liked = false;
          post.likes_count = Math.max(Number(post.likes_count || 0) - 1, 0);
        } else {
          await apiRequest(routes.likes, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
          });

          post.is_liked = true;
          post.likes_count = Number(post.likes_count || 0) + 1;
        }

        button.textContent = `${post.is_liked ? "♥" : "♡"} ${post.likes_count || 0}`;
        button.classList.toggle("liked", Boolean(post.is_liked));
      } catch (error) {
        alert(error.message);
      } finally {
        button.disabled = false;
      }
    }

    async function toggleSave(post, button) {
      button.disabled = true;

      try {
        if (post.is_saved) {
          await apiRequest(`${routes.savedPosts}${post.id}/`, {
            method: "DELETE",
          });

          post.is_saved = false;
        } else {
          await apiRequest(routes.savedPosts, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
          });

          post.is_saved = true;
        }

        button.textContent = post.is_saved ? "✓ Saved" : "↗ Save";
        button.classList.toggle("liked", Boolean(post.is_saved));
      } catch (error) {
        alert(error.message);
      } finally {
        button.disabled = false;
      }
    }

    async function loadComments(postId, commentList) {
      commentList.innerHTML = `<p class="comment-item">Loading comments...</p>`;

      try {
        const data = await apiRequest(routes.postComments(postId));
        const comments = Array.isArray(data) ? data : data.results || [];

        commentList.innerHTML = "";

        if (!comments.length) {
          commentList.innerHTML = `<p class="comment-item">No comments yet.</p>`;
          return;
        }

        comments.forEach((comment) => {
          const item = document.createElement("p");
          item.className = "comment-item";
          item.innerHTML = `<strong>${escapeHtml(comment.username || "User")}</strong>${escapeHtml(comment.text || "")}`;
          commentList.appendChild(item);
        });
      } catch (error) {
        commentList.innerHTML = `<p class="comment-item">${escapeHtml(error.message)}</p>`;
      }
    }

    async function publishPost() {
      const caption = postInput.value.trim();
      const file = mediaInput.files[0];

      if (!caption || !file) {
        updatePublishState();
        return;
      }

      publishBtn.disabled = true;
      publishBtn.textContent = "Publishing...";

      const formData = new FormData();
      formData.append("caption", caption);
      formData.append("media", file);

      try {
        await apiRequest(routes.createPost, {
          method: "POST",
          body: formData,
        });

        postInput.value = "";
        mediaInput.value = "";
        mediaLabel.textContent = "No file";
        setComposerMessage("Post published successfully.", "success");

        await loadFeed({ reset: true });
        await loadMyPostsCount();
      } catch (error) {
        setComposerMessage(error.message || "Could not publish post.", "error");
      } finally {
        publishBtn.textContent = "Publish";
        updatePublishState();
      }
    }

    async function searchAll(query) {
      if (!query) {
        searchResults.classList.add("hidden");
        searchResults.innerHTML = "";
        return;
      }

      searchResults.classList.remove("hidden");
      searchResults.innerHTML = `<p class="composer-message">Searching...</p>`;

      try {
        const [usersData, postsData] = await Promise.all([
          apiRequest(`${routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=4`),
          apiRequest(`${routes.searchPosts}?q=${encodeURIComponent(query.replace(/^#/, ""))}&page_size=4`),
        ]);

        const users = Array.isArray(usersData) ? usersData : usersData.results || [];
        const posts = Array.isArray(postsData) ? postsData : postsData.results || [];

        searchResults.innerHTML = "";

        users.forEach((user) => {
          searchResults.appendChild(createUserSearchResult(user));
        });

        posts.forEach((post) => {
          searchResults.appendChild(createPostSearchResult(post));
        });

        if (!users.length && !posts.length) {
          searchResults.innerHTML = `<p class="composer-message">No results found.</p>`;
        }
      } catch (error) {
        searchResults.innerHTML = `<p class="composer-message error">${escapeHtml(error.message)}</p>`;
      }
    }

    function createUserSearchResult(user) {
      const targetUserId = user.user || user.id;
      const username = user.username || "unknown";
      const item = document.createElement("article");
      item.className = "search-result";

      item.innerHTML = `
        <div class="avatar">${escapeHtml(getInitial(username))}</div>
        <div>
          <strong>${escapeHtml(username)}</strong>
          <span>${escapeHtml(user.full_name || "User profile")}</span>
        </div>
      `;

      item.addEventListener("click", () => {
        window.location.href = `/users/${targetUserId}/`;
      });

      return item;
    }

    function createPostSearchResult(post) {
      const item = document.createElement("article");
      item.className = "search-result";

      const username = post.username || "unknown";
      const hashtags = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

      item.innerHTML = `
        <div class="avatar">${escapeHtml(getInitial(username))}</div>
        <div>
          <strong>${escapeHtml(username)}</strong>
          <span>${escapeHtml(hashtags || post.caption || "Post")}</span>
        </div>
      `;

      item.addEventListener("click", () => {
        const searchText = hashtags.replaceAll("#", "").split(" ")[0] || post.caption || "";
        window.location.href = `/explore/?q=${encodeURIComponent(searchText)}`;
      });

      return item;
    }

    function renderTrends(posts) {
      const counts = new Map();

      posts.forEach((post) => {
        if (!Array.isArray(post.hashtags)) {
          return;
        }

        post.hashtags.forEach((tag) => {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        });
      });

      const tags = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      if (!tags.length) {
        return;
      }

      trendList.innerHTML = "";

      tags.forEach(([tag, count], index) => {
        const trend = document.createElement("div");
        trend.className = "trend";
        trend.innerHTML = `
          <div>
            <strong>#${escapeHtml(tag)}</strong>
            <span>${count} posts in this feed</span>
          </div>
          <span class="trend-badge">${index === 0 ? "Hot" : "New"}</span>
        `;

        trend.addEventListener("click", () => {
          window.location.href = `/explore/?q=${encodeURIComponent(tag)}`;
        });

        trendList.appendChild(trend);
      });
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
      composerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await publishPost();
      });

      postInput.addEventListener("input", updatePublishState);

      mediaInput.addEventListener("change", () => {
        mediaLabel.textContent = mediaInput.files[0]
          ? mediaInput.files[0].name
          : "No file";

        updatePublishState();
      });

      loadMoreBtn.addEventListener("click", async () => {
        await loadFeed({ reset: false });
      });

      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const query = searchInput.value.trim();

        if (query) {
          window.location.href = `/explore/?q=${encodeURIComponent(query)}`;
        }
      });

      searchInput.addEventListener("input", () => {
        const query = searchInput.value.trim();

        window.clearTimeout(searchTimeout);
        searchTimeout = window.setTimeout(async () => {
          await searchAll(query);
        }, 350);
      });

      focusSearchBtn.addEventListener("click", () => {
        searchInput.focus({ preventScroll: true });
      });

      goProfileBtn.addEventListener("click", () => {
        window.location.href = "/profile/";
      });

      messagesShortcutBtn.addEventListener("click", () => {
        window.location.href = "/direct/";
      });

      logoutBtn.addEventListener("click", async () => {
        await logout();
      });

      navButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const route = button.dataset.route;

          if (route) {
            window.location.href = route;
          }
        });
      });

      trendList.querySelectorAll(".trend[data-tag]").forEach((trend) => {
        trend.addEventListener("click", () => {
          window.location.href = `/explore/?q=${encodeURIComponent(trend.dataset.tag)}`;
        });
      });
    }

    async function init() {
      requireAuth();
      bindEvents();
      updatePublishState();

      await loadProfile();
      await loadFeed({ reset: true });
      await loadMyPostsCount();
    }

    init();