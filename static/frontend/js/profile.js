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
  const followersStatBtn = document.getElementById("followersStatBtn");
  const followingStatBtn = document.getElementById("followingStatBtn");

  const postsGrid = document.getElementById("posts");
  const savedGrid = document.getElementById("saved");

  const nameInput = document.getElementById("nameInput");
  const handleInput = document.getElementById("handleInput");
  const bioInput = document.getElementById("bioInput");
  const imageInput = document.getElementById("imageInput");
  const privateInput = document.getElementById("privateInput");
  const saveProfileBtn = document.getElementById("saveProfileBtn");
  const editStatus = document.getElementById("editStatus");

  const toggleAccountStateBtn = document.getElementById("toggleAccountStateBtn");
  const accountStateTitle = document.getElementById("accountStateTitle");
  const accountStateHelp = document.getElementById("accountStateHelp");

  const followListModal = document.getElementById("followListModal");
  const followListTitle = document.getElementById("followListTitle");
  const followListBody = document.getElementById("followListBody");
  const followListStatus = document.getElementById("followListStatus");

  const postDetailModal = document.getElementById("postDetailModal");
  const postDetailMedia = document.getElementById("postDetailMedia");
  const detailUserAvatar = document.getElementById("detailUserAvatar");
  const detailUsername = document.getElementById("detailUsername");
  const detailDate = document.getElementById("detailDate");
  const detailCaption = document.getElementById("detailCaption");
  const detailLikeBtn = document.getElementById("detailLikeBtn");
  const detailSaveBtn = document.getElementById("detailSaveBtn");
  const detailDeleteBtn = document.getElementById("detailDeleteBtn");
  const detailLikesCount = document.getElementById("detailLikesCount");
  const detailCommentsCount = document.getElementById("detailCommentsCount");
  const detailCommentsList = document.getElementById("detailCommentsList");
  const detailCommentForm = document.getElementById("detailCommentForm");
  const detailCommentInput = document.getElementById("detailCommentInput");
  const detailCommentBtn = document.getElementById("detailCommentBtn");
  const detailStatus = document.getElementById("detailStatus");

  let currentProfile = null;
  let savedPostsLoaded = false;
  let profilePosts = [];
  let savedPosts = [];
  let currentDetailPost = null;

  function normalizeUsername(value) {
    return String(value || "")
      .trim()
      .replace(/^@+/, "")
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9_.]/g, "")
      .toLowerCase();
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

  function followersUrl(userId) {
    return `${routes.follows}users/${userId}/followers/`;
  }

  function followingUrl(userId) {
    return `${routes.follows}users/${userId}/following/`;
  }

  function isMyPost(post) {
    return currentProfile && post && Number(post.user) === Number(currentProfile.user);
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

  function setDetailStatus(message, type = "") {
    detailStatus.textContent = message || "";
    detailStatus.className = "detail-status";

    if (type) {
      detailStatus.classList.add(type);
    }
  }

  function setFollowListStatus(message, type = "") {
    followListStatus.textContent = message || "";
    followListStatus.className = "follow-list-status";

    if (type) {
      followListStatus.classList.add(type);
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

    followersCount.textContent = profile.followers_count || 0;
    followingCount.textContent = profile.following_count || 0;

    renderAccountStateControls(profile);
    Neon.saveCurrentProfile(profile);
  }

  function renderAccountStateControls(profile) {
    const isActive = profile.is_active !== false;

    if (!toggleAccountStateBtn) {
      return;
    }

    if (isActive) {
      accountStateTitle.textContent = "Deactivate account";
      accountStateHelp.textContent = "Your profile will be hidden from search, public pages, feeds and stories.";
      toggleAccountStateBtn.textContent = "Deactivate";
      toggleAccountStateBtn.classList.remove("primary-btn");
      toggleAccountStateBtn.classList.add("ghost-btn");
    } else {
      accountStateTitle.textContent = "Reactivate account";
      accountStateHelp.textContent = "Your profile is currently hidden. Reactivate it to appear again.";
      toggleAccountStateBtn.textContent = "Reactivate";
      toggleAccountStateBtn.classList.remove("ghost-btn");
      toggleAccountStateBtn.classList.add("primary-btn");
    }
  }

  function fillEditForm(profile) {
    handleInput.value = profile.username || "";
    nameInput.value = profile.full_name || "";
    bioInput.value = profile.biography || "";
    imageInput.value = "";

    if (privateInput) {
      privateInput.disabled = false;
      privateInput.checked = Boolean(profile.is_private);
    }

    renderAccountStateControls(profile);
    setStatus("Update your public profile details.");
  }

  async function updateProfile() {
    const username = normalizeUsername(handleInput.value);
    const fullName = nameInput.value.trim();
    const biography = bioInput.value.trim();
    const isPrivate = privateInput ? privateInput.checked : false;

    if (!username) {
      setStatus("Username is required.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("username", username);
    formData.append("full_name", fullName);
    formData.append("biography", biography);
    formData.append("is_private", isPrivate ? "true" : "false");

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

  async function toggleAccountState() {
    if (!currentProfile) {
      return;
    }

    const isCurrentlyActive = currentProfile.is_active !== false;
    const nextActiveState = !isCurrentlyActive;

    const confirmed = confirm(
      isCurrentlyActive
        ? "Deactivate your account? Your profile will be hidden from search, public pages, feeds and stories."
        : "Reactivate your account? Your profile will appear again."
    );

    if (!confirmed) {
      return;
    }

    toggleAccountStateBtn.disabled = true;
    toggleAccountStateBtn.textContent = nextActiveState ? "Reactivating..." : "Deactivating...";
    setStatus(nextActiveState ? "Reactivating account..." : "Deactivating account...");

    const formData = new FormData();
    formData.append("is_active", nextActiveState ? "true" : "false");

    try {
      const updatedProfile = await apiRequest(routes.myProfile, {
        method: "PATCH",
        body: formData,
      });

      currentProfile = updatedProfile;
      renderProfile(updatedProfile);
      fillEditForm(updatedProfile);
      await loadPosts();

      setStatus(
        nextActiveState
          ? "Account reactivated."
          : "Account deactivated. Your profile is now hidden from search and public pages.",
        "success"
      );
    } catch (error) {
      setStatus(error.message || "Could not update account state.", "error");
    } finally {
      toggleAccountStateBtn.disabled = false;
      renderAccountStateControls(currentProfile);
    }
  }

  async function loadPosts() {
    if (!currentProfile) {
      return;
    }

    postsGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

    try {
      const data = await apiRequest(`${routes.userPosts(currentProfile.user)}?page_size=100`);
      profilePosts = Array.isArray(data) ? data : data.results || [];
      const totalCount = typeof data.count === "number" ? data.count : profilePosts.length;

      postsCount.textContent = totalCount;
      renderPostGrid(postsGrid, profilePosts, "No posts yet.");
    } catch (error) {
      postsCount.textContent = "0";
      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
    }
  }

  async function loadSavedPosts() {
    savedGrid.innerHTML = `<div class="empty-tile">Loading saved posts...</div>`;

    try {
      const data = await apiRequest(`${routes.savedPosts}?page_size=100`);
      savedPosts = Array.isArray(data) ? data : data.results || [];

      savedPostsLoaded = true;
      renderPostGrid(savedGrid, savedPosts, "No saved posts yet.");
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
    const mediaMarkup = post.media ? renderMediaMarkup(post.media, false) : "";
    const likes = post.likes_count || 0;
    const comments = post.comments_count || 0;

    tile.className = `post-tile ${post.media ? "has-media" : ""}`;
    tile.title = caption || "Profile post";
    tile.tabIndex = 0;
    tile.setAttribute("role", "button");
    tile.setAttribute("aria-label", "Open post detail");

    tile.innerHTML = `
      ${post.media ? `<div class="tile-media">${mediaMarkup}</div>` : ""}
      <div class="tile-overlay">
        <span>${likes} likes</span>
        <span>${comments} comments</span>
      </div>
    `;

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

  function renderMediaMarkup(url, controls = false) {
    const absoluteUrl = toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
      const controlsAttr = controls ? "controls" : "";
      return `<video src="${escapeHtml(absoluteUrl)}" ${controlsAttr} muted playsinline preload="metadata"></video>`;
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
      const post = await apiRequest(postDetailUrl(postId));

      currentDetailPost = post;
      renderPostDetail(post);
      await loadPostComments(post.id);
    } catch (error) {
      postDetailMedia.innerHTML = `<div class="detail-loading">${escapeHtml(error.message)}</div>`;
      detailCommentsList.innerHTML = `<div class="comment-empty">Could not load comments.</div>`;
      setDetailStatus(error.message || "Could not load post.", "error");
    }
  }

  function renderPostDetail(post) {
    const username = post.username || currentProfile?.username || "neon_user";
    const avatar = post.user_image || currentProfile?.image || "";
    const caption = String(post.caption || "").trim();

    postDetailMedia.innerHTML = post.media
      ? renderMediaMarkup(post.media, true)
      : `<div class="detail-loading">This post has no media.</div>`;

    Neon.setAvatarElement(detailUserAvatar, avatar, username, username);
    detailUsername.textContent = `@${username}`;
    detailDate.textContent = formatDate(post.created_at);

    detailCaption.textContent = caption || "No caption.";
    detailDeleteBtn.classList.toggle("hidden", !isMyPost(post));

    renderPostActions(post);
    updateCommentButtonState();
  }

  function renderPostActions(post) {
    const likesCount = post.likes_count || 0;
    const commentsCount = post.comments_count || 0;

    detailLikeBtn.classList.toggle("active", Boolean(post.is_liked));
    detailSaveBtn.classList.toggle("active", Boolean(post.is_saved));

    detailLikeBtn.textContent = post.is_liked ? "♥ Liked" : "♡ Like";
    detailSaveBtn.textContent = post.is_saved ? "Saved" : "Save";

    detailLikesCount.textContent = countLabel(likesCount, "like", "likes");
    detailCommentsCount.textContent = countLabel(commentsCount, "comment", "comments");
  }

  async function deleteCurrentPost() {
    if (!currentDetailPost || !isMyPost(currentDetailPost)) {
      return;
    }

    const confirmed = confirm("Delete this post?");

    if (!confirmed) {
      return;
    }

    detailDeleteBtn.disabled = true;
    detailDeleteBtn.textContent = "Deleting...";
    setDetailStatus("Deleting post...");

    try {
      await apiRequest(postDetailUrl(currentDetailPost.id), {
        method: "DELETE",
      });

      profilePosts = profilePosts.filter((post) => Number(post.id) !== Number(currentDetailPost.id));
      savedPosts = savedPosts.filter((post) => Number(post.id) !== Number(currentDetailPost.id));

      renderPostGrid(postsGrid, profilePosts, "No posts yet.");

      if (savedPostsLoaded) {
        renderPostGrid(savedGrid, savedPosts, "No saved posts yet.");
      }

      postsCount.textContent = Math.max(0, Number(postsCount.textContent || 0) - 1);

      currentDetailPost = null;
      closeModal(postDetailModal);
    } catch (error) {
      setDetailStatus(error.message || "Could not delete post.", "error");
    } finally {
      detailDeleteBtn.disabled = false;
      detailDeleteBtn.textContent = "Delete";
    }
  }

  async function loadPostComments(postId) {
    detailCommentsList.innerHTML = `<div class="comment-empty">Loading comments...</div>`;

    try {
      const data = await apiRequest(`${routes.postComments(postId)}?page_size=100`);
      const comments = Array.isArray(data) ? data : data.results || [];
      renderComments(comments);
    } catch (error) {
      detailCommentsList.innerHTML = `<div class="comment-empty">${escapeHtml(error.message)}</div>`;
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

  function updatePostInState(post) {
    if (!post) {
      return;
    }

    profilePosts = profilePosts.map((item) => {
      return Number(item.id) === Number(post.id) ? { ...item, ...post } : item;
    });

    if (post.is_saved) {
      const existsInSaved = savedPosts.some((item) => Number(item.id) === Number(post.id));

      if (existsInSaved) {
        savedPosts = savedPosts.map((item) => {
          return Number(item.id) === Number(post.id) ? { ...item, ...post } : item;
        });
      }
    } else {
      savedPosts = savedPosts.filter((item) => Number(item.id) !== Number(post.id));
    }

    renderPostGrid(postsGrid, profilePosts, "No posts yet.");

    if (savedPostsLoaded) {
      renderPostGrid(savedGrid, savedPosts, "No saved posts yet.");
    }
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

  async function openFollowList(type) {
    if (!currentProfile) {
      return;
    }

    followListTitle.textContent = type === "followers" ? "Followers" : "Following";
    followListBody.innerHTML = `<div class="follow-list-empty">Loading ${type}...</div>`;
    setFollowListStatus("");

    openModal(followListModal);

    try {
      const url = type === "followers"
        ? followersUrl(currentProfile.user)
        : followingUrl(currentProfile.user);

      const data = await apiRequest(`${url}?page_size=100`);
      const users = Array.isArray(data) ? data : data.results || [];

      renderFollowList(users, type);
    } catch (error) {
      followListBody.innerHTML = `<div class="follow-list-empty">${escapeHtml(error.message)}</div>`;
      setFollowListStatus(error.message || "Could not load list.", "error");
    }
  }

  function renderFollowList(users, type) {
    followListBody.innerHTML = "";

    if (!users.length) {
      followListBody.innerHTML = `
        <div class="follow-list-empty">
          ${type === "followers" ? "No followers yet." : "You are not following anyone yet."}
        </div>
      `;
      return;
    }

    users.forEach((user) => {
      followListBody.appendChild(createFollowUserRow(user));
    });
  }

  function createFollowUserRow(user) {
    const row = document.createElement("article");
    const username = user.username || "unknown";
    const fullName = user.full_name || username;
    const isMe = currentProfile && Number(user.id) === Number(currentProfile.user);

    row.className = "follow-user-row";

    row.innerHTML = `
      <div class="avatar has-image">${Neon.avatarMarkup(user.image, username || fullName, fullName)}</div>

      <div class="follow-user-info">
        <strong>${sanitizeText(fullName)}</strong>
        <span>@${sanitizeText(username)}</span>
      </div>

      <button
        class="follow-toggle-btn ${user.is_followed_by_me ? "active" : ""}"
        type="button"
        ${isMe ? "disabled" : ""}
      >
        ${isMe ? "You" : user.is_followed_by_me ? "Following" : "Follow"}
      </button>
    `;

    const button = row.querySelector(".follow-toggle-btn");

    if (!isMe) {
      button.addEventListener("click", async () => {
        await toggleFollowUser(user, button);
      });
    }

    return row;
  }

  async function toggleFollowUser(user, button) {
    const wasFollowing = Boolean(user.is_followed_by_me);

    button.disabled = true;
    button.textContent = wasFollowing ? "Unfollowing..." : "Following...";
    setFollowListStatus(wasFollowing ? "Removing follow..." : "Following user...");

    try {
      if (wasFollowing) {
        await apiRequest(routes.unfollow(user.id), {
          method: "DELETE",
        });

        user.is_followed_by_me = false;
        currentProfile.following_count = Math.max(0, Number(currentProfile.following_count || 0) - 1);
      } else {
        await apiRequest(routes.follows, {
          method: "POST",
          body: JSON.stringify({
            to_user: user.id,
          }),
        });

        user.is_followed_by_me = true;
        currentProfile.following_count = Number(currentProfile.following_count || 0) + 1;
      }

      followingCount.textContent = currentProfile.following_count || 0;
      button.classList.toggle("active", user.is_followed_by_me);
      button.textContent = user.is_followed_by_me ? "Following" : "Follow";
      setFollowListStatus(user.is_followed_by_me ? "User followed." : "User unfollowed.", "success");
    } catch (error) {
      button.textContent = wasFollowing ? "Following" : "Follow";
      setFollowListStatus(error.message || "Could not update follow state.", "error");
    } finally {
      button.disabled = false;
    }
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

    [editModal, followListModal, postDetailModal].forEach((modal) => {
      if (!modal) {
        return;
      }

      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal(modal);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeModal(editModal);
        closeModal(followListModal);
        closeModal(postDetailModal);
      }
    });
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

    if (toggleAccountStateBtn) {
      toggleAccountStateBtn.addEventListener("click", toggleAccountState);
    }

    followersStatBtn.addEventListener("click", async () => {
      await openFollowList("followers");
    });

    followingStatBtn.addEventListener("click", async () => {
      await openFollowList("following");
    });

    detailLikeBtn.addEventListener("click", toggleLike);
    detailSaveBtn.addEventListener("click", toggleSave);
    detailDeleteBtn.addEventListener("click", deleteCurrentPost);

    detailCommentInput.addEventListener("input", updateCommentButtonState);

    detailCommentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await submitComment();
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