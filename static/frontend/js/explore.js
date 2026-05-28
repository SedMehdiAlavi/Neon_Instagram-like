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

  const exploreSearchForm = document.getElementById("exploreSearchForm");
  const exploreSearchInput = document.getElementById("exploreSearchInput");
  const exploreGrid = document.getElementById("exploreGrid");
  const exploreSectionTitle = document.getElementById("exploreSectionTitle");
  const exploreSectionSubtitle = document.getElementById("exploreSectionSubtitle");
  const refreshExploreBtn = document.getElementById("refreshExploreBtn");
  const loadMoreExploreBtn = document.getElementById("loadMoreExploreBtn");
  const chipButtons = Array.from(document.querySelectorAll(".chip-btn"));

  const postDetailModal = document.getElementById("postDetailModal");
  const postDetailMedia = document.getElementById("postDetailMedia");
  const detailUserAvatar = document.getElementById("detailUserAvatar");
  const detailUsername = document.getElementById("detailUsername");
  const detailDate = document.getElementById("detailDate");
  const detailCaption = document.getElementById("detailCaption");
  const detailLikeBtn = document.getElementById("detailLikeBtn");
  const detailSaveBtn = document.getElementById("detailSaveBtn");
  const detailLikesCount = document.getElementById("detailLikesCount");
  const detailCommentsCount = document.getElementById("detailCommentsCount");
  const detailCommentsList = document.getElementById("detailCommentsList");
  const detailCommentForm = document.getElementById("detailCommentForm");
  const detailCommentInput = document.getElementById("detailCommentInput");
  const detailCommentBtn = document.getElementById("detailCommentBtn");
  const detailStatus = document.getElementById("detailStatus");

  const logoutBtn = document.getElementById("logoutBtn");
  const profileMini = document.getElementById("profileMini");
  const profileInitial = document.getElementById("profileInitial");
  const profileMiniName = document.getElementById("profileMiniName");
  const profileMiniUsername = document.getElementById("profileMiniUsername");

  let currentProfile = null;
  let currentQuery = "";
  let nextExploreUrl = null;
  let explorePosts = [];
  let currentDetailPost = null;

  function getInitialQuery() {
    return new URLSearchParams(window.location.search).get("q") || "";
  }

  function searchPostsUrl(query) {
    return `${routes.searchPosts}?q=${encodeURIComponent(query.replace(/^#/, ""))}&page_size=30`;
  }

  function feedUrl() {
    return `${routes.feed}?ordering=popular&page_size=30`;
  }

  function postDetailUrl(postId) {
    return routes.postDetail ? routes.postDetail(postId) : `${routes.createPost}${postId}/`;
  }

  function likeDeleteUrl(postId) {
    return `${routes.likes}${postId}/`;
  }

  function savedPostDeleteUrl(postId) {
    return `${routes.savedPosts}${postId}/`;
  }

  function commentRepliesUrl(commentId) {
    return `${API_BASE_URL}/content/comments/${commentId}/replies/`;
  }

  function formatDate(value) {
    return Neon.formatDate(
      value,
      { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" },
      ""
    );
  }

  function countLabel(count, singular, plural) {
    const safeCount = Number(count || 0);
    return `${safeCount} ${safeCount === 1 ? singular : plural}`;
  }

  function normalizePost(post) {
    return {
      ...post,
      is_liked: typeof post.is_liked === "boolean" ? post.is_liked : Boolean(post.is_liked_by_me),
      is_saved: typeof post.is_saved === "boolean" ? post.is_saved : Boolean(post.is_saved_by_me),
      likes_count: Number(post.likes_count || 0),
      comments_count: Number(post.comments_count || 0),
    };
  }

  function setDetailStatus(message, type = "") {
    detailStatus.textContent = message || "";
    detailStatus.className = "detail-status";

    if (type) {
      detailStatus.classList.add(type);
    }
  }

  function openModal(modal) {
    if (modal) {
      modal.classList.add("active");
    }
  }

  function closeModal(modal) {
    if (modal) {
      modal.classList.remove("active");
    }
  }

  async function loadProfile() {
    try {
      currentProfile = await apiRequest(routes.myProfile);
      const username = currentProfile.username || "neon_user";
      const fullName = currentProfile.full_name || "Neon User";

      if (profileMiniName) {
        profileMiniName.textContent = fullName;
      }

      if (profileMiniUsername) {
        profileMiniUsername.textContent = `@${username}`;
      }

      if (profileInitial) {
        Neon.setAvatarElement(profileInitial, currentProfile.image, username || fullName, fullName);
      }

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, currentProfile.image, username || fullName, fullName);
      });

      Neon.saveCurrentProfile(currentProfile);
    } catch {
      if (profileMiniName) {
        profileMiniName.textContent = "Neon User";
      }

      if (profileMiniUsername) {
        profileMiniUsername.textContent = "@freedom";
      }
    }
  }

  async function loadExplore({ reset = false, query = currentQuery } = {}) {
    if (reset) {
      currentQuery = query.trim();
      nextExploreUrl = null;
      explorePosts = [];
      exploreGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

      const url = new URL(window.location.href);

      if (currentQuery) {
        url.searchParams.set("q", currentQuery);
      } else {
        url.searchParams.delete("q");
      }

      window.history.replaceState({}, "", url);
    }

    const url = reset
      ? currentQuery
        ? searchPostsUrl(currentQuery)
        : feedUrl()
      : nextExploreUrl;

    if (!url) {
      return;
    }

    try {
      const data = await apiRequest(url);
      const posts = (Array.isArray(data) ? data : data.results || []).map(normalizePost);

      nextExploreUrl = data.next || null;

      if (reset) {
        exploreGrid.innerHTML = "";
      }

      explorePosts = reset ? posts : [...explorePosts, ...posts];

      renderExploreHeader();
      renderExploreGrid(explorePosts);

      loadMoreExploreBtn.classList.toggle("hidden", !nextExploreUrl);
    } catch (error) {
      exploreGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message || "Could not load posts.")}</div>`;
      loadMoreExploreBtn.classList.add("hidden");
    }
  }

  function renderExploreHeader() {
    if (currentQuery) {
      exploreSectionTitle.textContent = `#${currentQuery.replace(/^#/, "")}`;
      exploreSectionSubtitle.textContent = "Search results for this hashtag or keyword.";
    } else {
      exploreSectionTitle.textContent = "Explore posts";
      exploreSectionSubtitle.textContent = "Newest discoverable posts.";
    }

    chipButtons.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.tag.toLowerCase() === currentQuery.replace(/^#/, "").toLowerCase()
      );
    });
  }

  function renderExploreGrid(posts) {
    exploreGrid.innerHTML = "";

    if (!posts.length) {
      exploreGrid.innerHTML = `<div class="empty-tile">No posts found.</div>`;
      return;
    }

    posts.forEach((post) => {
      exploreGrid.appendChild(createExploreTile(post));
    });
  }

  function createExploreTile(post) {
    const tile = document.createElement("article");
    const username = post.username || "unknown";
    const caption = post.caption || "";
    const mediaMarkup = post.media ? renderTileMedia(post.media) : "";

    tile.className = "explore-tile";
    tile.tabIndex = 0;
    tile.setAttribute("role", "button");
    tile.setAttribute("aria-label", "Open post detail");

    tile.innerHTML = `
      ${mediaMarkup ? `<div class="explore-tile-media">${mediaMarkup}</div>` : ""}
      <div class="explore-tile-overlay">
        <strong>@${escapeHtml(username)}</strong>
        <span>${post.likes_count || 0} likes · ${post.comments_count || 0} comments</span>
      </div>
    `;

    tile.title = caption || "Explore post";

    tile.addEventListener("click", () => {
      openPostDetail(post.id);
    });

    tile.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPostDetail(post.id);
      }
    });

    return tile;
  }

  function renderTileMedia(url) {
    const absoluteUrl = toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
      return `<video src="${escapeHtml(absoluteUrl)}" muted playsinline preload="metadata"></video>`;
    }

    return `<img src="${escapeHtml(absoluteUrl)}" alt="Explore post media" loading="lazy">`;
  }

  function renderDetailMedia(url) {
    const absoluteUrl = toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
      return `<video src="${escapeHtml(absoluteUrl)}" controls playsinline></video>`;
    }

    return `<img src="${escapeHtml(absoluteUrl)}" alt="Post media" loading="lazy">`;
  }

  async function openPostDetail(postId) {
    openModal(postDetailModal);
    currentDetailPost = null;

    postDetailMedia.innerHTML = `<div class="detail-loading">Loading post...</div>`;
    detailCommentsList.innerHTML = `<div class="comment-empty">Loading comments...</div>`;
    setDetailStatus("");

    try {
      const post = normalizePost(await apiRequest(postDetailUrl(postId)));

      currentDetailPost = post;
      renderPostDetail(post);
      await loadPostComments(post.id);
    } catch (error) {
      postDetailMedia.innerHTML = `<div class="detail-loading">${escapeHtml(error.message || "Could not load post.")}</div>`;
      detailCommentsList.innerHTML = `<div class="comment-empty">Could not load comments.</div>`;
      setDetailStatus(error.message || "Could not load post.", "error");
    }
  }

  function renderPostDetail(post) {
    const username = post.username || "unknown";
    const avatar = post.user_image || "";
    const caption = String(post.caption || "").trim();

    postDetailMedia.innerHTML = post.media
      ? renderDetailMedia(post.media)
      : `<div class="detail-loading">This post has no media.</div>`;

    Neon.setAvatarElement(detailUserAvatar, avatar, username, username);
    detailUsername.textContent = `@${username}`;
    detailDate.textContent = formatDate(post.created_at);
    detailCaption.textContent = caption || "No caption.";

    renderPostActions(post);
    updateCommentButtonState();
  }

  function renderPostActions(post) {
    detailLikeBtn.classList.toggle("active", Boolean(post.is_liked));
    detailSaveBtn.classList.toggle("active", Boolean(post.is_saved));

    detailLikeBtn.textContent = post.is_liked ? "♥ Liked" : "♡ Like";
    detailSaveBtn.textContent = post.is_saved ? "Saved" : "Save";

    detailLikesCount.textContent = countLabel(post.likes_count, "like", "likes");
    detailCommentsCount.textContent = countLabel(post.comments_count, "comment", "comments");
  }

  function updatePostInState(post) {
    explorePosts = explorePosts.map((item) => {
      return Number(item.id) === Number(post.id) ? { ...item, ...post } : item;
    });

    renderExploreGrid(explorePosts);
  }

  async function toggleLike() {
    if (!currentDetailPost) {
      return;
    }

    const post = currentDetailPost;
    const wasLiked = Boolean(post.is_liked);

    detailLikeBtn.disabled = true;
    setDetailStatus(wasLiked ? "Removing like..." : "Liking post...");

    try {
      if (wasLiked) {
        await apiRequest(likeDeleteUrl(post.id), {
          method: "DELETE",
        });

        post.is_liked = false;
        post.likes_count = Math.max(0, Number(post.likes_count || 0) - 1);
      } else {
        await apiRequest(routes.likes, {
          method: "POST",
          body: JSON.stringify({ post: post.id }),
        });

        post.is_liked = true;
        post.likes_count = Number(post.likes_count || 0) + 1;
      }

      currentDetailPost = post;
      renderPostActions(post);
      updatePostInState(post);
      setDetailStatus(wasLiked ? "Like removed." : "Post liked.", "success");
    } catch (error) {
      setDetailStatus(error.message || "Could not update like.", "error");
    } finally {
      detailLikeBtn.disabled = false;
    }
  }

  async function toggleSave() {
    if (!currentDetailPost) {
      return;
    }

    const post = currentDetailPost;
    const wasSaved = Boolean(post.is_saved);

    detailSaveBtn.disabled = true;
    setDetailStatus(wasSaved ? "Removing from saved..." : "Saving post...");

    try {
      if (wasSaved) {
        await apiRequest(savedPostDeleteUrl(post.id), {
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

      currentDetailPost = post;
      renderPostActions(post);
      updatePostInState(post);
      setDetailStatus(wasSaved ? "Removed from saved posts." : "Post saved.", "success");
    } catch (error) {
      setDetailStatus(error.message || "Could not update saved post.", "error");
    } finally {
      detailSaveBtn.disabled = false;
    }
  }

  async function loadPostComments(postId) {
    detailCommentsList.innerHTML = `<div class="comment-empty">Loading comments...</div>`;

    try {
      const data = await apiRequest(`${routes.postComments(postId)}?page_size=100`);
      const comments = Array.isArray(data) ? data : data.results || [];

      renderComments(comments);
    } catch (error) {
      detailCommentsList.innerHTML = `<div class="comment-empty">${escapeHtml(error.message || "Could not load comments.")}</div>`;
    }
  }

  function renderComments(comments) {
    detailCommentsList.innerHTML = "";

    if (!comments.length) {
      detailCommentsList.innerHTML = `<div class="comment-empty">No comments yet.</div>`;
      return;
    }

    comments.forEach((comment) => {
      detailCommentsList.appendChild(
        createCommentThread(comment, currentDetailPost.id, async () => {
          await loadPostComments(currentDetailPost.id);
        })
      );
    });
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

  function updateCommentButtonState() {
    const hasText = detailCommentInput.value.trim().length > 0;
    detailCommentBtn.disabled = !hasText || !currentDetailPost;
  }

  async function submitComment() {
    if (!currentDetailPost) {
      return;
    }

    const text = detailCommentInput.value.trim();

    if (!text) {
      updateCommentButtonState();
      return;
    }

    detailCommentBtn.disabled = true;
    detailCommentBtn.textContent = "Posting...";
    setDetailStatus("Posting comment...");

    try {
      await apiRequest(routes.postComments(currentDetailPost.id), {
        method: "POST",
        body: JSON.stringify({ text }),
      });

      detailCommentInput.value = "";
      currentDetailPost.comments_count = Number(currentDetailPost.comments_count || 0) + 1;

      renderPostActions(currentDetailPost);
      updatePostInState(currentDetailPost);
      await loadPostComments(currentDetailPost.id);

      setDetailStatus("Comment posted.", "success");
    } catch (error) {
      setDetailStatus(error.message || "Could not post comment.", "error");
    } finally {
      detailCommentBtn.textContent = "Post";
      updateCommentButtonState();
    }
  }

  function bindEvents() {
    exploreSearchForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await loadExplore({
        reset: true,
        query: exploreSearchInput.value.trim(),
      });
    });

    refreshExploreBtn.addEventListener("click", async () => {
      await loadExplore({
        reset: true,
        query: currentQuery,
      });
    });

    loadMoreExploreBtn.addEventListener("click", async () => {
      await loadExplore({
        reset: false,
      });
    });

    chipButtons.forEach((button) => {
      button.addEventListener("click", async () => {
        const tag = button.dataset.tag || "";
        exploreSearchInput.value = tag;

        await loadExplore({
          reset: true,
          query: tag,
        });
      });
    });

    detailLikeBtn.addEventListener("click", toggleLike);
    detailSaveBtn.addEventListener("click", toggleSave);

    detailCommentInput.addEventListener("input", updateCommentButtonState);

    detailCommentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await submitComment();
    });

    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => {
        closeModal(document.getElementById(button.dataset.close));
      });
    });

    postDetailModal.addEventListener("click", (event) => {
      if (event.target === postDetailModal) {
        closeModal(postDetailModal);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeModal(postDetailModal);
      }
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", logout);
    }

    if (profileMini) {
      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });
    }
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();

    bindEvents();

    await loadProfile();

    const initialQuery = getInitialQuery();
    exploreSearchInput.value = initialQuery;

    await loadExplore({
      reset: true,
      query: initialQuery,
    });
  }

  init();
})(window.jQuery, window.Neon);