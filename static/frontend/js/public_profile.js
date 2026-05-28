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

  const publicProfilePage = document.querySelector(".public-profile-page");

  const publicAvatar = document.getElementById("publicAvatar");
  const publicUsername = document.getElementById("publicUsername");
  const publicFullName = document.getElementById("publicFullName");
  const publicBio = document.getElementById("publicBio");
  const privacyNotice = document.getElementById("privacyNotice");

  const postsCount = document.getElementById("postsCount");
  const followersCount = document.getElementById("followersCount");
  const followingCount = document.getElementById("followingCount");
  const followersStatBtn = document.getElementById("followersStatBtn");
  const followingStatBtn = document.getElementById("followingStatBtn");

  const followBtn = document.getElementById("followBtn");
  const messageBtn = document.getElementById("messageBtn");
  const contentPanel = document.getElementById("contentPanel");
  const postsGrid = document.getElementById("postsGrid");

  const profileMini = document.getElementById("profileMini");
  const profileInitial = document.getElementById("profileInitial");
  const profileMiniName = document.getElementById("profileMiniName");
  const profileMiniUsername = document.getElementById("profileMiniUsername");
  const logoutBtn = document.getElementById("logoutBtn");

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
  const detailLikesCount = document.getElementById("detailLikesCount");
  const detailCommentsCount = document.getElementById("detailCommentsCount");
  const detailCommentsList = document.getElementById("detailCommentsList");
  const detailCommentForm = document.getElementById("detailCommentForm");
  const detailCommentInput = document.getElementById("detailCommentInput");
  const detailCommentBtn = document.getElementById("detailCommentBtn");
  const detailStatus = document.getElementById("detailStatus");

  let viewerProfile = null;
  let publicProfile = null;
  let publicPosts = [];
  let currentDetailPost = null;
  let currentDetailComments = [];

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

  function publicProfileByUserUrl(userId) {
    return `${API_BASE_URL}/account/profiles/user/${userId}/`;
  }

  function followersUrl(userId) {
    return `${routes.follows}users/${userId}/followers/`;
  }

  function followingUrl(userId) {
    return `${routes.follows}users/${userId}/following/`;
  }

  function postDetailUrl(postId) {
    return `${routes.createPost}${postId}/`;
  }

  function likeDeleteUrl(postId) {
    return `${routes.likes}${postId}/`;
  }

  function savedPostDeleteUrl(postId) {
    return `${routes.savedPosts}${postId}/`;
  }

  function isOwnProfile() {
    return viewerProfile && publicProfile && Number(viewerProfile.user) === Number(publicProfile.user);
  }

  function canViewPrivateContent() {
    return Boolean(publicProfile && publicProfile.can_view_content);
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

  function setFollowListStatus(message, type = "") {
    followListStatus.textContent = message || "";
    followListStatus.className = "follow-list-status";

    if (type) {
      followListStatus.classList.add(type);
    }
  }

  function setDetailStatus(message, type = "") {
    detailStatus.textContent = message || "";
    detailStatus.className = "detail-status";

    if (type) {
      detailStatus.classList.add(type);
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

  async function loadViewerProfile() {
    try {
      viewerProfile = await apiRequest(routes.myProfile);

      const username = viewerProfile.username || "neon_user";
      const fullName = viewerProfile.full_name || "Neon User";

      if (profileMiniName) {
        profileMiniName.textContent = fullName;
      }

      if (profileMiniUsername) {
        profileMiniUsername.textContent = `@${username}`;
      }

      if (profileInitial) {
        Neon.setAvatarElement(profileInitial, viewerProfile.image, username || fullName, fullName);
      }

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, viewerProfile.image, username || fullName, fullName);
      });

      Neon.saveCurrentProfile(viewerProfile);
    } catch {
      if (profileMiniName) {
        profileMiniName.textContent = "Neon User";
      }

      if (profileMiniUsername) {
        profileMiniUsername.textContent = "@freedom";
      }
    }
  }

  async function loadPublicProfile() {
    const targetUserId = getTargetUserId();

    if (!targetUserId) {
      throw new Error("User id was not found in URL.");
    }

    publicProfile = await apiRequest(publicProfileByUserUrl(targetUserId));
    renderPublicProfile(publicProfile);

    if (canViewPrivateContent()) {
      await loadPublicPosts(publicProfile.user || targetUserId);
    } else {
      renderPrivateLockedState();
    }
  }

  function renderPublicProfile(profile) {
    const username = profile.username || "unknown";
    const fullName = String(profile.full_name || "").trim();
    const biography = String(profile.biography || "").trim();

    publicUsername.textContent = `@${username}`;

    if (fullName) {
      publicFullName.textContent = fullName;
      publicFullName.classList.remove("hidden");
    } else {
      publicFullName.textContent = "";
      publicFullName.classList.add("hidden");
    }

    if (biography) {
      publicBio.textContent = biography;
      publicBio.classList.remove("hidden");
    } else {
      publicBio.textContent = "";
      publicBio.classList.add("hidden");
    }

    Neon.setAvatarElement(publicAvatar, profile.image, username || fullName, fullName || username);

    postsCount.textContent = profile.posts_count || 0;
    followersCount.textContent = profile.followers_count || 0;
    followingCount.textContent = profile.following_count || 0;

    privacyNotice.classList.toggle("hidden", !profile.is_private);

    followersStatBtn.disabled = !profile.can_view_content;
    followingStatBtn.disabled = !profile.can_view_content;

    if (isOwnProfile()) {
      followBtn.textContent = "Your profile";
      followBtn.disabled = true;
      followBtn.classList.remove("following");

      messageBtn.textContent = "Profile";
      messageBtn.disabled = false;
      return;
    }

    messageBtn.textContent = "Message";
    messageBtn.disabled = false;
    updateFollowButton();
  }

  function updateFollowButton() {
    if (!publicProfile || isOwnProfile()) {
      return;
    }

    followBtn.disabled = false;
    followBtn.textContent = publicProfile.is_followed_by_me ? "Following" : "Follow";
    followBtn.classList.toggle("following", Boolean(publicProfile.is_followed_by_me));
  }

  function renderPrivateLockedState() {
    postsGrid.innerHTML = `
      <div class="empty-tile">
        This account is private. Follow this user to view posts, followers, and following.
      </div>
    `;

    followersStatBtn.disabled = true;
    followingStatBtn.disabled = true;
  }

  async function toggleFollow() {
    if (!publicProfile || isOwnProfile()) {
      return;
    }

    const wasFollowing = Boolean(publicProfile.is_followed_by_me);

    followBtn.disabled = true;
    followBtn.textContent = wasFollowing ? "Unfollowing..." : "Following...";

    try {
      if (wasFollowing) {
        await apiRequest(routes.unfollow(publicProfile.user), {
          method: "DELETE",
        });
      } else {
        await apiRequest(routes.follows, {
          method: "POST",
          body: JSON.stringify({
            to_user: publicProfile.user,
          }),
        });
      }

      publicProfile = await apiRequest(publicProfileByUserUrl(publicProfile.user));
      renderPublicProfile(publicProfile);

      if (canViewPrivateContent()) {
        await loadPublicPosts(publicProfile.user);
      } else {
        publicPosts = [];
        renderPrivateLockedState();
      }
    } catch (error) {
      alert(error.message || "Could not update follow state.");
      updateFollowButton();
    } finally {
      updateFollowButton();
    }
  }

  async function openFollowList(type) {
    if (!publicProfile || !canViewPrivateContent()) {
      return;
    }

    followListTitle.textContent = type === "followers" ? "Followers" : "Following";
    followListBody.innerHTML = `<div class="follow-list-empty">Loading ${type}...</div>`;
    setFollowListStatus("");

    openModal(followListModal);

    try {
      const url = type === "followers"
        ? followersUrl(publicProfile.user)
        : followingUrl(publicProfile.user);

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
          ${type === "followers" ? "No followers yet." : "Not following anyone yet."}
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
    const isMe = viewerProfile && Number(user.id) === Number(viewerProfile.user);

    row.className = "follow-user-row";
    row.dataset.userId = user.id;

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
      } else {
        await apiRequest(routes.follows, {
          method: "POST",
          body: JSON.stringify({
            to_user: user.id,
          }),
        });

        user.is_followed_by_me = true;
      }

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

  async function loadPublicPosts(userId) {
    postsGrid.innerHTML = `<div class="empty-tile">Loading posts...</div>`;

    try {
      const data = await apiRequest(`${routes.userPosts(userId)}?page_size=100`);
      publicPosts = Array.isArray(data) ? data : data.results || [];
      const totalCount = typeof data.count === "number" ? data.count : publicPosts.length;

      postsCount.textContent = publicProfile.posts_count ?? totalCount;
      renderPostGrid(publicPosts, "No posts yet.");
    } catch (error) {
      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;
    }
  }

  function renderPostGrid(posts, emptyMessage) {
    postsGrid.innerHTML = "";

    if (!posts.length) {
      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(emptyMessage)}</div>`;
      return;
    }

    posts.forEach((post) => {
      postsGrid.appendChild(createPostTile(post));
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
    if (!canViewPrivateContent()) {
      return;
    }

    openModal(postDetailModal);
    currentDetailPost = null;
    currentDetailComments = [];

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
    const username = post.username || publicProfile?.username || "neon_user";
    const avatar = post.user_image || publicProfile?.image || "";
    const caption = String(post.caption || "").trim();

    postDetailMedia.innerHTML = post.media
      ? renderMediaMarkup(post.media, true)
      : `<div class="detail-loading">This post has no media.</div>`;

    Neon.setAvatarElement(detailUserAvatar, avatar, username, username);
    detailUsername.textContent = `@${username}`;
    detailDate.textContent = formatDate(post.created_at);

    detailCaption.textContent = caption || "No caption.";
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

  async function loadPostComments(postId) {
    detailCommentsList.innerHTML = `<div class="comment-empty">Loading comments...</div>`;

    try {
      const data = await apiRequest(`${routes.postComments(postId)}?page_size=100`);
      currentDetailComments = Array.isArray(data) ? data : data.results || [];
      renderComments(currentDetailComments);
    } catch (error) {
      detailCommentsList.innerHTML = `<div class="comment-empty">${escapeHtml(error.message)}</div>`;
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

  function createCommentItem(comment) {
    const item = document.createElement("article");
    const username = comment.username || "user";
    const text = comment.text || "";

    item.className = "comment-item";
    item.innerHTML = `
      <strong>@${sanitizeText(username)}</strong>
      <p>${sanitizeText(text)}</p>
      <span>${sanitizeText(formatDate(comment.created_at))}</span>
    `;

    return item;
  }

  function updatePostInState(post) {
    if (!post) {
      return;
    }

    publicPosts = publicPosts.map((item) => {
      return Number(item.id) === Number(post.id) ? { ...item, ...post } : item;
    });

    renderPostGrid(publicPosts, "No posts yet.");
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

  function openMessagePage() {
    if (!publicProfile) {
      return;
    }

    if (isOwnProfile()) {
      window.location.href = "/profile/";
      return;
    }

    window.location.href = `/direct/?user_id=${publicProfile.user}`;
  }

  function bindEvents() {
    followBtn.addEventListener("click", toggleFollow);
    messageBtn.addEventListener("click", openMessagePage);

    followersStatBtn.addEventListener("click", async () => {
      await openFollowList("followers");
    });

    followingStatBtn.addEventListener("click", async () => {
      await openFollowList("following");
    });

    detailLikeBtn.addEventListener("click", toggleLike);
    detailSaveBtn.addEventListener("click", toggleSave);

    detailCommentInput.addEventListener("input", updateCommentButtonState);

    detailCommentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await submitComment();
    });

    if (profileMini) {
      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", logout);
    }

    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => {
        const modal = document.getElementById(button.dataset.close);
        closeModal(modal);
      });
    });

    followListModal.addEventListener("click", (event) => {
      if (event.target === followListModal) {
        closeModal(followListModal);
      }
    });

    postDetailModal.addEventListener("click", (event) => {
      if (event.target === postDetailModal) {
        closeModal(postDetailModal);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeModal(followListModal);
        closeModal(postDetailModal);
      }
    });
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();
    bindEvents();

    try {
      await loadViewerProfile();
      await loadPublicProfile();
    } catch (error) {
      publicUsername.textContent = "@unknown";
      publicFullName.textContent = "Profile unavailable";
      publicFullName.classList.remove("hidden");
      publicBio.textContent = error.message;
      publicBio.classList.remove("hidden");

      postsGrid.innerHTML = `<div class="empty-tile">${escapeHtml(error.message)}</div>`;

      followBtn.disabled = true;
      messageBtn.disabled = true;
      followersStatBtn.disabled = true;
      followingStatBtn.disabled = true;
    }
  }

  init();
})(window.jQuery, window.Neon);