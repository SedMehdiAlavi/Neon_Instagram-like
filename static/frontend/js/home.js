(function ($, Neon) {
  "use strict";

  const {
    API_BASE_URL,
    routes,
    apiRequest,
    requireAuth,
    escapeHtml,
    sanitizeText,
    toAbsoluteUrl,
    logout,
  } = Neon;

  const formatDate = (value) => Neon.formatDate(value, undefined, "just now");

  const storyRail = document.getElementById("storyRail");
  const storyViewerModal = document.getElementById("storyViewerModal");
  const closeStoryViewerBtn = document.getElementById("closeStoryViewerBtn");
  const deleteStoryBtn = document.getElementById("deleteStoryBtn");
  const viewerAvatar = document.getElementById("viewerAvatar");
  const viewerUsername = document.getElementById("viewerUsername");
  const viewerMeta = document.getElementById("viewerMeta");
  const viewerProgress = document.getElementById("viewerProgress");
  const viewerMedia = document.getElementById("viewerMedia");
  const prevStoryBtn = document.getElementById("prevStoryBtn");
  const nextStoryBtn = document.getElementById("nextStoryBtn");

  const feedStream = document.getElementById("feedStream");
  const loadMoreBtn = document.getElementById("loadMoreBtn");

  const profileInitial = document.getElementById("profileInitial");
  const profileName = document.getElementById("profileMiniName");
  const profileUsername = document.getElementById("profileMiniUsername");
  const followersCount = document.getElementById("followersCount");
  const postsCount = document.getElementById("postsCount");

  const searchForm = document.getElementById("searchForm");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const messagesShortcutBtn = document.getElementById("messagesShortcutBtn");
  const trendList = document.getElementById("trendList");

  const logoutBtn = document.getElementById("logoutBtn");
  const navButtons = Array.from(document.querySelectorAll(".nav-btn"));
  const profileMini = document.getElementById("profileMini");

  let nextFeedUrl = null;
  let currentProfile = null;
  let searchTimeout = null;

  let storyGroups = [];
  let activeStoryGroupIndex = 0;
  let activeStoryIndex = 0;

  function storiesFeedUrl() {
    return routes.storiesFeed || `${API_BASE_URL}/content/stories/feed/`;
  }

  function postDetailUrl(postId) {
    return routes.postDetail ? routes.postDetail(postId) : `${routes.createPost}${postId}/`;
  }

  function storyDetailUrl(storyId) {
    return routes.storyDetail ? routes.storyDetail(storyId) : `${API_BASE_URL}/content/stories/${storyId}/`;
  }

  function isMine(userId) {
    return currentProfile && Number(userId) === Number(currentProfile.user);
  }

  function setStoryRailMessage(message) {
    storyRail.innerHTML = `<div class="story-empty">${escapeHtml(message)}</div>`;
  }

  async function loadProfile() {
    try {
      currentProfile = await apiRequest(routes.myProfile);

      const username = currentProfile.username || "neon_user";
      const fullName = currentProfile.full_name || "Neon User";

      if (profileName) {
        profileName.textContent = fullName;
      }

      if (profileUsername) {
        profileUsername.textContent = `@${username}`;
      }

      if (profileInitial) {
        Neon.setAvatarElement(profileInitial, currentProfile.image, username || fullName, fullName);
      }

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, currentProfile.image, username || fullName, fullName);
      });

      if (followersCount) {
        followersCount.textContent = currentProfile.followers_count || 0;
      }

      Neon.saveCurrentProfile(currentProfile);
    } catch {
      if (profileName) {
        profileName.textContent = "Neon User";
      }

      if (profileUsername) {
        profileUsername.textContent = "@freedom";
      }
    }
  }

  async function loadMyPostsCount() {
    if (!currentProfile || !postsCount) {
      return;
    }

    try {
      const data = await apiRequest(routes.userPosts(currentProfile.user));
      const posts = Array.isArray(data) ? data : data.results || [];
      postsCount.textContent = typeof data.count === "number" ? data.count : posts.length;
    } catch {
      postsCount.textContent = "0";
    }
  }

  async function loadStories() {
    setStoryRailMessage("Loading stories...");

    try {
      const data = await apiRequest(`${storiesFeedUrl()}?page_size=50`);
      const stories = Array.isArray(data) ? data : data.results || [];

      storyGroups = groupStoriesByUser(stories);
      renderStoryRail();
    } catch (error) {
      setStoryRailMessage(error.message || "Could not load stories.");
    }
  }

  function groupStoriesByUser(stories) {
    const groupsMap = new Map();

    stories.forEach((story) => {
      const userId = story.user;

      if (!groupsMap.has(userId)) {
        groupsMap.set(userId, {
          userId,
          username: story.username || "unknown",
          userImage: story.user_image || "",
          stories: [],
          latestCreatedAt: story.created_at,
        });
      }

      const group = groupsMap.get(userId);
      group.stories.push(story);

      if (new Date(story.created_at) > new Date(group.latestCreatedAt)) {
        group.latestCreatedAt = story.created_at;
      }
    });

    return Array.from(groupsMap.values())
      .map((group) => ({
        ...group,
        stories: group.stories.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
      }))
      .sort((a, b) => {
        const aIsMe = isMine(a.userId);
        const bIsMe = isMine(b.userId);

        if (aIsMe && !bIsMe) {
          return -1;
        }

        if (!aIsMe && bIsMe) {
          return 1;
        }

        return new Date(b.latestCreatedAt) - new Date(a.latestCreatedAt);
      });
  }

  function renderStoryRail() {
    storyRail.innerHTML = "";

    if (!storyGroups.length) {
      setStoryRailMessage("No active stories yet.");
      return;
    }

    storyGroups.forEach((group, index) => {
      storyRail.appendChild(createStoryBubble(group, index));
    });
  }

  function createStoryBubble(group, index) {
    const button = document.createElement("button");
    button.className = "story-bubble";
    button.type = "button";
    button.setAttribute("aria-label", `Open ${group.username}'s stories`);

    const displayName = isMine(group.userId) ? "Your story" : `@${group.username}`;

    button.innerHTML = `
      <span class="story-ring">
        <span class="avatar has-image">${Neon.avatarMarkup(group.userImage, group.username, group.username)}</span>
      </span>
      <span>${escapeHtml(displayName)}</span>
    `;

    button.addEventListener("click", () => {
      openStoryViewer(index, 0);
    });

    return button;
  }

  function openStoryViewer(groupIndex, storyIndex = 0) {
    activeStoryGroupIndex = groupIndex;
    activeStoryIndex = storyIndex;
    storyViewerModal.classList.add("active");
    renderActiveStory();
  }

  function closeStoryViewer() {
    storyViewerModal.classList.remove("active");
    viewerMedia.innerHTML = `<div class="story-viewer-empty">Select a story...</div>`;
  }

  function getActiveStory() {
    const group = storyGroups[activeStoryGroupIndex];

    if (!group) {
      return null;
    }

    return group.stories[activeStoryIndex] || null;
  }

  function renderActiveStory() {
    const group = storyGroups[activeStoryGroupIndex];

    if (!group || !group.stories.length) {
      closeStoryViewer();
      renderStoryRail();
      return;
    }

    activeStoryIndex = Math.max(0, Math.min(activeStoryIndex, group.stories.length - 1));

    const story = group.stories[activeStoryIndex];
    const username = group.username || "unknown";

    Neon.setAvatarElement(viewerAvatar, group.userImage, username, username);
    viewerUsername.textContent = `@${username}`;
    viewerMeta.textContent = `${activeStoryIndex + 1} of ${group.stories.length} · ${formatDate(story.created_at)}`;

    deleteStoryBtn.classList.toggle("hidden", !isMine(story.user));

    renderStoryProgress(group.stories.length, activeStoryIndex);
    renderStoryMedia(story);

    prevStoryBtn.disabled = activeStoryGroupIndex === 0 && activeStoryIndex === 0;
    nextStoryBtn.disabled =
      activeStoryGroupIndex === storyGroups.length - 1
      && activeStoryIndex === group.stories.length - 1;
  }

  function renderStoryProgress(total, activeIndex) {
    viewerProgress.innerHTML = "";

    for (let index = 0; index < total; index += 1) {
      const segment = document.createElement("span");
      segment.className = "story-progress-segment";

      if (index < activeIndex) {
        segment.classList.add("done");
      }

      if (index === activeIndex) {
        segment.classList.add("active");
      }

      viewerProgress.appendChild(segment);
    }
  }

  function renderStoryMedia(story) {
    const mediaUrl = toAbsoluteUrl(story.media || "");
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(mediaUrl);

    if (!mediaUrl) {
      viewerMedia.innerHTML = `<div class="story-viewer-empty">${escapeHtml(story.text || "Story has no media.")}</div>`;
      return;
    }

    if (isVideo) {
      viewerMedia.innerHTML = `
        <video src="${escapeHtml(mediaUrl)}" controls autoplay playsinline></video>
      `;
      return;
    }

    viewerMedia.innerHTML = `
      <img src="${escapeHtml(mediaUrl)}" alt="Story by ${escapeHtml(story.username || "user")}" />
    `;
  }

  function showNextStory() {
    const group = storyGroups[activeStoryGroupIndex];

    if (!group) {
      closeStoryViewer();
      return;
    }

    if (activeStoryIndex < group.stories.length - 1) {
      activeStoryIndex += 1;
      renderActiveStory();
      return;
    }

    if (activeStoryGroupIndex < storyGroups.length - 1) {
      activeStoryGroupIndex += 1;
      activeStoryIndex = 0;
      renderActiveStory();
      return;
    }

    closeStoryViewer();
  }

  function showPreviousStory() {
    if (activeStoryIndex > 0) {
      activeStoryIndex -= 1;
      renderActiveStory();
      return;
    }

    if (activeStoryGroupIndex > 0) {
      activeStoryGroupIndex -= 1;
      const previousGroup = storyGroups[activeStoryGroupIndex];
      activeStoryIndex = Math.max(0, previousGroup.stories.length - 1);
      renderActiveStory();
    }
  }

  async function deleteActiveStory() {
    const story = getActiveStory();

    if (!story || !isMine(story.user)) {
      return;
    }

    const confirmed = confirm("Delete this story?");

    if (!confirmed) {
      return;
    }

    deleteStoryBtn.disabled = true;
    deleteStoryBtn.textContent = "Deleting...";

    try {
      await apiRequest(storyDetailUrl(story.id), {
        method: "DELETE",
      });

      const group = storyGroups[activeStoryGroupIndex];
      group.stories = group.stories.filter((item) => Number(item.id) !== Number(story.id));

      if (!group.stories.length) {
        storyGroups.splice(activeStoryGroupIndex, 1);
        activeStoryGroupIndex = Math.max(0, Math.min(activeStoryGroupIndex, storyGroups.length - 1));
        activeStoryIndex = 0;
      } else {
        activeStoryIndex = Math.min(activeStoryIndex, group.stories.length - 1);
      }

      renderStoryRail();

      if (!storyGroups.length) {
        closeStoryViewer();
        return;
      }

      renderActiveStory();
    } catch (error) {
      alert(error.message || "Could not delete story.");
    } finally {
      deleteStoryBtn.disabled = false;
      deleteStoryBtn.textContent = "Delete";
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
    const username = post.username || "unknown";
    const hashtags = Array.isArray(post.hashtags)
      ? post.hashtags.map((tag) => `#${tag}`).join(" ")
      : "";
    const canDelete = isMine(post.user);

    article.className = "post-card";
    article.dataset.postId = post.id;

    article.innerHTML = `
      <header class="post-head">
        <div class="post-author">
          <div class="avatar has-image">${Neon.avatarMarkup(post.user_image, username, username)}</div>
          <div>
            <strong>${escapeHtml(username)}</strong>
            <span>@${escapeHtml(username)} · ${escapeHtml(formatDate(post.created_at))}</span>
          </div>
        </div>

        ${
          canDelete
            ? `<button class="post-menu delete-post-btn" type="button" aria-label="Delete post">Delete</button>`
            : `<button class="post-menu" type="button" aria-label="More">${Neon.iconHtml("menu.png", "btn-icon-img")}</button>`
        }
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
          ${Neon.iconHtml(post.is_liked ? "heart.png" : "heart_white.png")} ${post.likes_count || 0}
        </button>

        <button class="action-btn comment-toggle-btn" type="button">
          ${Neon.iconHtml("bubble-chat.png")} ${post.comments_count || 0}
        </button>

        <button class="action-btn save-btn ${post.is_saved ? "liked" : ""}" type="button">
          ${Neon.iconHtml(post.is_saved ? "check.png" : "save-instagram.png")} ${post.is_saved ? "Saved" : "Save"}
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

    const deleteButton = article.querySelector(".delete-post-btn");
    const likeButton = article.querySelector(".like-btn");
    const saveButton = article.querySelector(".save-btn");
    const commentToggleButton = article.querySelector(".comment-toggle-btn");
    const commentPanel = article.querySelector(".comment-panel");
    const commentList = article.querySelector(".comment-list");
    const commentForm = article.querySelector(".comment-form");
    const commentInput = commentForm.querySelector("input");

    if (deleteButton) {
      deleteButton.addEventListener("click", async () => {
        await deletePostFromFeed(post, article, deleteButton);
      });
    }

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
      commentToggleButton.innerHTML = `${Neon.iconHtml("bubble-chat.png")} ${post.comments_count}`;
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

  async function deletePostFromFeed(post, article, button) {
    if (!isMine(post.user)) {
      return;
    }

    const confirmed = confirm("Delete this post?");

    if (!confirmed) {
      return;
    }

    button.disabled = true;
    button.textContent = "Deleting...";

    try {
      await apiRequest(postDetailUrl(post.id), {
        method: "DELETE",
      });

      article.remove();
      await loadMyPostsCount();
    } catch (error) {
      button.disabled = false;
      button.textContent = "Delete";
      alert(error.message || "Could not delete post.");
    }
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

      button.innerHTML = `${Neon.iconHtml(post.is_liked ? "heart.png" : "heart_white.png")} ${post.likes_count || 0}`;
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

      button.innerHTML = `${Neon.iconHtml(post.is_saved ? "check.png" : "save-instagram.png")} ${post.is_saved ? "Saved" : "Save"}`;
      button.classList.toggle("liked", Boolean(post.is_saved));
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  }

  function commentRepliesUrl(commentId) {
    return `${API_BASE_URL}/content/comments/${commentId}/replies/`;
  }

  function createCommentThread(comment, postId, onCommentChanged) {
    const item = document.createElement("article");
    const repliesCount = Number(comment.replies_count || 0);
    const previewReplies = Array.isArray(comment.preview_replies)
      ? comment.preview_replies
      : [];

    item.className = "comment-thread";
    item.dataset.commentId = comment.id;

    item.innerHTML = `
      <div class="comment-main">
        <div class="comment-avatar avatar has-image">
          ${Neon.avatarMarkup(comment.user_image, comment.username || "user", comment.username || "user")}
        </div>

        <div class="comment-content">
          <div class="comment-bubble">
            <strong>@${sanitizeText(comment.username || "user")}</strong>
            <p>${sanitizeText(comment.text || "")}</p>
          </div>

          <div class="comment-actions-row">
            <span>${sanitizeText(formatDate(comment.created_at))}</span>
            <button class="comment-reply-btn" type="button">Reply</button>
          </div>

          <div class="reply-form-wrap hidden"></div>
          <div class="reply-list"></div>
        </div>
      </div>
    `;

    const replyButton = item.querySelector(".comment-reply-btn");
    const replyFormWrap = item.querySelector(".reply-form-wrap");
    const replyList = item.querySelector(".reply-list");

    previewReplies.forEach((reply) => {
      replyList.appendChild(createReplyItem(reply));
    });

    if (repliesCount > 1) {
      const loadMoreButton = document.createElement("button");
      loadMoreButton.className = "load-replies-btn";
      loadMoreButton.type = "button";
      loadMoreButton.textContent = `Load ${repliesCount - 1} more repl${repliesCount - 1 === 1 ? "y" : "ies"}`;

      loadMoreButton.addEventListener("click", async () => {
        loadMoreButton.disabled = true;
        loadMoreButton.textContent = "Loading replies...";

        try {
          const data = await apiRequest(`${commentRepliesUrl(comment.id)}?page_size=100`);
          const replies = Array.isArray(data) ? data : data.results || [];

          replyList.innerHTML = "";

          replies.forEach((reply) => {
            replyList.appendChild(createReplyItem(reply));
          });

          loadMoreButton.remove();
        } catch (error) {
          loadMoreButton.disabled = false;
          loadMoreButton.textContent = "Load more replies";
          alert(error.message || "Could not load replies.");
        }
      });

      replyList.appendChild(loadMoreButton);
    }

    replyButton.addEventListener("click", () => {
      renderReplyForm(replyFormWrap, comment, postId, onCommentChanged);
    });

    return item;
  }

  function createReplyItem(reply) {
    const replyItem = document.createElement("article");
    replyItem.className = "reply-item";

    replyItem.innerHTML = `
      <div class="comment-avatar avatar has-image">
        ${Neon.avatarMarkup(reply.user_image, reply.username || "user", reply.username || "user")}
      </div>

      <div class="comment-content">
        <div class="comment-bubble reply-bubble">
          <strong>@${sanitizeText(reply.username || "user")}</strong>
          <p>${sanitizeText(reply.text || "")}</p>
        </div>

        <div class="comment-actions-row">
          <span>${sanitizeText(formatDate(reply.created_at))}</span>
        </div>
      </div>
    `;

    return replyItem;
  }

  function renderReplyForm(container, comment, postId, onCommentChanged) {
    container.classList.toggle("hidden");

    if (container.classList.contains("hidden")) {
      container.innerHTML = "";
      return;
    }

    container.innerHTML = `
      <form class="reply-form">
        <input type="text" maxlength="500" placeholder="Reply to @${sanitizeText(comment.username || "user")}..." />
        <button type="submit">Reply</button>
      </form>
    `;

    const form = container.querySelector(".reply-form");
    const input = form.querySelector("input");
    const button = form.querySelector("button");

    input.focus({ preventScroll: true });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const text = input.value.trim();

      if (!text) {
        return;
      }

      button.disabled = true;
      button.textContent = "Posting...";

      try {
        await apiRequest(routes.postComments(postId), {
          method: "POST",
          body: JSON.stringify({
            text,
            reply: comment.id,
          }),
        });

        input.value = "";
        container.innerHTML = "";
        container.classList.add("hidden");

        if (typeof onCommentChanged === "function") {
          await onCommentChanged();
        }
      } catch (error) {
        alert(error.message || "Could not post reply.");
      } finally {
        button.disabled = false;
        button.textContent = "Reply";
      }
    });
  }

  async function loadComments(postId, commentList) {
    commentList.innerHTML = `<p class="comment-item">Loading comments...</p>`;

    try {
      const data = await apiRequest(`${routes.postComments(postId)}?page_size=100`);
      const comments = Array.isArray(data) ? data : data.results || [];

      commentList.innerHTML = "";

      if (!comments.length) {
        commentList.innerHTML = `<p class="comment-item">No comments yet.</p>`;
        return;
      }

      comments.forEach((comment) => {
        commentList.appendChild(
          createCommentThread(comment, postId, async () => {
            await loadComments(postId, commentList);
          })
        );
      });
    } catch (error) {
      commentList.innerHTML = `<p class="comment-item">${escapeHtml(error.message)}</p>`;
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
      <div class="avatar has-image">${Neon.avatarMarkup(user.image, username, username)}</div>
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
    const username = post.username || "unknown";
    const hashtags = Array.isArray(post.hashtags)
      ? post.hashtags.map((tag) => `#${tag}`).join(" ")
      : "";

    item.className = "search-result";

    item.innerHTML = `
      <div class="avatar has-image">${Neon.avatarMarkup(post.user_image, username, username)}</div>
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

    if (!tags.length || !trendList) {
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

  function bindEvents() {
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

    if (messagesShortcutBtn) {
      messagesShortcutBtn.addEventListener("click", () => {
        window.location.href = "/direct/";
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await logout();
      });
    }

    if (profileMini) {
      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });
    }

    navButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const route = button.dataset.route;

        if (route) {
          window.location.href = route;
        }
      });
    });

    if (trendList) {
      trendList.querySelectorAll(".trend[data-tag]").forEach((trend) => {
        trend.addEventListener("click", () => {
          window.location.href = `/explore/?q=${encodeURIComponent(trend.dataset.tag)}`;
        });
      });
    }

    closeStoryViewerBtn.addEventListener("click", closeStoryViewer);
    deleteStoryBtn.addEventListener("click", deleteActiveStory);
    nextStoryBtn.addEventListener("click", showNextStory);
    prevStoryBtn.addEventListener("click", showPreviousStory);

    viewerMedia.addEventListener("click", showNextStory);

    storyViewerModal.addEventListener("click", (event) => {
      if (event.target === storyViewerModal) {
        closeStoryViewer();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!storyViewerModal.classList.contains("active")) {
        return;
      }

      if (event.key === "Escape") {
        closeStoryViewer();
      }

      if (event.key === "ArrowRight") {
        showNextStory();
      }

      if (event.key === "ArrowLeft") {
        showPreviousStory();
      }
    });
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();
    bindEvents();

    await loadProfile();
    await Promise.all([
      loadStories(),
      loadFeed({ reset: true }),
      loadMyPostsCount(),
    ]);
  }

  init();
})(window.jQuery, window.Neon);