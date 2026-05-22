const feedList = document.getElementById("feed-list");
const storiesList = document.getElementById("stories-list");
const suggestionsList = document.getElementById("suggestions-list");

const postTemplate = document.getElementById("post-template");
const storyTemplate = document.getElementById("story-template");

const loadMoreButton = document.getElementById("load-more-btn");

const searchPanel = document.getElementById("search-panel");
const openSearchPanelButton = document.getElementById("open-search-panel");
const closeSearchPanelButton = document.getElementById("close-search-panel");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchResultsList = document.getElementById("search-results-list");
const searchTabs = document.getElementById("search-tabs");
const searchUsersTab = document.getElementById("search-users-tab");
const searchPostsTab = document.getElementById("search-posts-tab");
const searchPostResultsList = document.getElementById("search-post-results-list");
const mobileSearchForm = document.getElementById("mobile-search-form");
const mobileSearchInput = document.getElementById("mobile-search-input");

const createModal = document.getElementById("create-modal");
const openCreateModalButton = document.getElementById("open-create-modal");
const openCreateModalBottomButton = document.getElementById("open-create-modal-bottom");
const closeCreateModalButton = document.getElementById("close-create-modal");
const closeCreateBackdrop = document.getElementById("close-create-backdrop");

const createPostTab = document.getElementById("create-post-tab");
const createStoryTab = document.getElementById("create-story-tab");
const createModalTitle = document.getElementById("create-modal-title");
const createForm = document.getElementById("create-form");
const createMediaInput = document.getElementById("create-media");
const createTextInput = document.getElementById("create-text");
const mediaPreview = document.getElementById("media-preview");

const sidebarUsername = document.getElementById("sidebar-username");
const sidebarFullName = document.getElementById("sidebar-full-name");

let nextFeedUrl = null;
let createMode = "post";

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadMe();
    await loadStories();
    await loadFeed({ reset: true });
    await loadSuggestions();
});

function bindEvents() {
    addSafeEventListener(searchForm, "submit", async (event) => {
    event.preventDefault();
    await searchSidebar();
    });

    addSafeEventListener(searchUsersTab, "click", () => {
        activateSearchTab("users");
    });

    addSafeEventListener(searchPostsTab, "click", () => {
        activateSearchTab("posts");
    });

    addSafeEventListener(openSearchPanelButton, "click", () => {
        searchPanel.classList.add("open");
        searchInput.focus();
    });

    addSafeEventListener(closeSearchPanelButton, "click", () => {
        searchPanel.classList.remove("open");
    });

    addSafeEventListener(searchForm, "submit", async (event) => {
        event.preventDefault();
        await searchUsers();
    });

    addSafeEventListener(mobileSearchForm, "submit", (event) => {
        event.preventDefault();

        const query = mobileSearchInput.value.trim();

        if (query) {
            window.location.href = `/explore/?q=${encodeURIComponent(query)}`;
        }
    });

    addSafeEventListener(openCreateModalButton, "click", openCreateModal);
    addSafeEventListener(openCreateModalBottomButton, "click", openCreateModal);
    addSafeEventListener(closeCreateModalButton, "click", closeCreateModal);
    addSafeEventListener(closeCreateBackdrop, "click", closeCreateModal);

    addSafeEventListener(createPostTab, "click", () => {
        setCreateMode("post");
    });

    addSafeEventListener(createStoryTab, "click", () => {
        setCreateMode("story");
    });

    addSafeEventListener(createMediaInput, "change", renderCreatePreview);

    addSafeEventListener(createForm, "submit", async (event) => {
        event.preventDefault();

        if (createMode === "story") {
            await createStory();
            return;
        }

        await createPost();
    });
}

function addSafeEventListener(element, eventName, callback) {
    if (!element) {
        return;
    }

    element.addEventListener(eventName, callback);
}

async function loadMe() {
    try {
        const profile = await AppApi.request(AppApi.routes.myProfile);

        sidebarUsername.textContent = profile.username || "me";
        sidebarFullName.textContent = profile.full_name || "Instagram user";
    } catch {
        sidebarUsername.textContent = "me";
    }
}

async function loadFeed({ reset }) {
    try {
        if (reset) {
            feedList.innerHTML = `<p class="empty-text">Loading feed...</p>`;
            nextFeedUrl = null;
        }

        const url = reset
            ? `${AppApi.routes.feed}?ordering=popular&page_size=10`
            : nextFeedUrl;

        if (!url) {
            return;
        }

        const data = await AppApi.request(url);
        const posts = Array.isArray(data) ? data : data.results || [];
        nextFeedUrl = data.next || null;

        if (reset) {
            feedList.innerHTML = "";
        }

        if (!posts.length && reset) {
            feedList.innerHTML = `<p class="empty-text">No posts found.</p>`;
            loadMoreButton.classList.add("hidden");
            return;
        }

        posts.forEach((post) => {
            feedList.appendChild(renderPost(post));
        });

        loadMoreButton.classList.toggle("hidden", !nextFeedUrl);
    } catch (error) {
        feedList.innerHTML = `<p class="empty-text">${error.message}</p>`;
        loadMoreButton.classList.add("hidden");
    }
}

async function loadStories() {
    try {
        storiesList.innerHTML = `<p class="empty-text">Loading stories...</p>`;

        const data = await AppApi.request(`${AppApi.routes.storiesFeed}?page_size=20`);
        const stories = Array.isArray(data) ? data : data.results || [];

        storiesList.innerHTML = "";

        if (!stories.length) {
            storiesList.innerHTML = `<p class="empty-text">No active stories.</p>`;
            return;
        }

        stories.forEach((story) => {
            storiesList.appendChild(renderStory(story));
        });
    } catch (error) {
        storiesList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

async function loadSuggestions() {
    try {
        const data = await AppApi.request(`${AppApi.routes.searchUsers}?q=9&page_size=4`);
        const users = Array.isArray(data) ? data : data.results || [];

        suggestionsList.innerHTML = "";

        users.slice(0, 4).forEach((user) => {
            suggestionsList.appendChild(renderSuggestion(user));
        });
    } catch {
        suggestionsList.innerHTML = "";
    }
}

function renderStory(story) {
    const node = storyTemplate.content.cloneNode(true);
    const media = node.querySelector(".story-media");
    const username = node.querySelector(".story-username");

    media.src = story.media ? AppApi.toAbsoluteUrl(story.media) : "";
    username.textContent = story.username || `User ${story.user}`;

    return node;
}

function renderPost(post) {
    const node = postTemplate.content.cloneNode(true);

    const username = node.querySelector(".post-username");
    const date = node.querySelector(".post-date");
    const mediaWrap = node.querySelector(".post-media-wrap");
    const likeButton = node.querySelector(".like-btn");
    const likeIcon = node.querySelector(".like-icon");
    const saveButton = node.querySelector(".save-btn");
    const saveIcon = node.querySelector(".save-icon");
    const counts = node.querySelector(".post-counts");
    const caption = node.querySelector(".post-caption");
    const hashtags = node.querySelector(".post-hashtags");
    const commentToggleButtons = node.querySelectorAll(".comment-toggle-btn, .comment-toggle-text");
    const commentToggleText = node.querySelector(".comment-toggle-text");
    const commentsBox = node.querySelector(".comments-box");
    const commentsList = node.querySelector(".comments-list");
    const commentForm = node.querySelector(".comment-form");
    const commentInput = node.querySelector(".comment-input");

    username.textContent = post.username || "unknown";
    date.textContent = AppApi.formatDate(post.created_at);

    mediaWrap.appendChild(createMediaElement(post.media));

    updateLikeIcon(likeIcon, post);
    updateSaveIcon(saveIcon, post);

    counts.textContent = `${post.likes_count || 0} likes`;
    caption.innerHTML = `<strong>${AppApi.escapeHtml(post.username || "unknown")}</strong> ${AppApi.escapeHtml(post.caption || "")}`;
    hashtags.textContent = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

    commentToggleText.textContent = `View all ${post.comments_count || 0} comments`;

    likeButton.addEventListener("click", async () => {
        await toggleLike(post, likeIcon, counts);
    });

    saveButton.addEventListener("click", async () => {
        await toggleSave(post, saveIcon);
    });

    commentToggleButtons.forEach((button) => {
        button.addEventListener("click", async () => {
            commentsBox.classList.toggle("hidden");

            if (!commentsBox.classList.contains("hidden")) {
                await loadComments(post.id, commentsList);
            }
        });
    });

    commentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const text = commentInput.value.trim();

        if (!text) {
            return;
        }

        await AppApi.request(AppApi.routes.postComments(post.id), {
            method: "POST",
            body: JSON.stringify({ text }),
        });

        commentInput.value = "";
        post.comments_count = Number(post.comments_count || 0) + 1;
        commentToggleText.textContent = `View all ${post.comments_count} comments`;
        await loadComments(post.id, commentsList);
    });

    return node;
}

function createMediaElement(url) {
    const absoluteUrl = AppApi.toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
        const video = document.createElement("video");
        video.className = "post-video";
        video.src = absoluteUrl;
        video.controls = true;
        video.playsInline = true;
        return video;
    }

    const image = document.createElement("img");
    image.className = "post-media";
    image.src = absoluteUrl;
    image.alt = "post media";
    return image;
}

async function toggleLike(post, icon, counts) {
    if (post.is_liked) {
        await AppApi.request(`${AppApi.routes.likes}${post.id}/`, {
            method: "DELETE",
        });

        post.is_liked = false;
        post.likes_count = Math.max(Number(post.likes_count || 0) - 1, 0);
    } else {
        await AppApi.request(AppApi.routes.likes, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
        });

        post.is_liked = true;
        post.likes_count = Number(post.likes_count || 0) + 1;
    }

    updateLikeIcon(icon, post);
    counts.textContent = `${post.likes_count || 0} likes`;
}

async function toggleSave(post, icon) {
    if (post.is_saved) {
        await AppApi.request(`${AppApi.routes.savedPosts}${post.id}/`, {
            method: "DELETE",
        });

        post.is_saved = false;
    } else {
        await AppApi.request(AppApi.routes.savedPosts, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
        });

        post.is_saved = true;
    }

    updateSaveIcon(icon, post);
}

function updateLikeIcon(icon, post) {
    icon.src = post.is_liked
        ? "/static/frontend/assets/images/heart.png"
        : "/static/frontend/assets/images/love.png";
}

function updateSaveIcon(icon, post) {
    icon.src = post.is_saved
        ? "/static/frontend/assets/images/save_black.png"
        : "/static/frontend/assets/images/save-instagram.png";
}

async function loadComments(postId, commentsList) {
    commentsList.innerHTML = `<p class="empty-text">Loading comments...</p>`;

    try {
        const data = await AppApi.request(AppApi.routes.postComments(postId));
        const comments = Array.isArray(data) ? data : data.results || [];

        commentsList.innerHTML = "";

        if (!comments.length) {
            commentsList.innerHTML = `<p class="empty-text">No comments yet.</p>`;
            return;
        }

        comments.forEach((comment) => {
            commentsList.appendChild(renderComment(comment));
        });
    } catch (error) {
        commentsList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderComment(comment) {
    const item = document.createElement("p");
    item.className = "comment-item";
    item.innerHTML = `<strong>${AppApi.escapeHtml(comment.username || "User")}</strong> ${AppApi.escapeHtml(comment.text || "")}`;
    return item;
}

async function searchSidebar() {
    const query = searchInput.value.trim();

    if (!query) {
        return;
    }

    searchTabs.classList.remove("hidden");
    searchResultsList.innerHTML = `<p class="empty-text">Searching users...</p>`;
    searchPostResultsList.innerHTML = `<p class="empty-text">Searching posts...</p>`;

    await Promise.all([
        searchSidebarUsers(query),
        searchSidebarPosts(query),
    ]);

    activateSearchTab("users");
}

async function searchSidebarUsers(query) {
    try {
        const data = await AppApi.request(
            `${AppApi.routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=8`
        );

        const users = Array.isArray(data) ? data : data.results || [];

        searchResultsList.innerHTML = "";

        if (!users.length) {
            searchResultsList.innerHTML = `<p class="empty-text">No users found.</p>`;
            return;
        }

        users.forEach((user) => {
            searchResultsList.appendChild(renderSearchUser(user));
        });
    } catch (error) {
        searchResultsList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

async function searchSidebarPosts(query) {
    const cleanQuery = query.replace(/^#/, "");

    try {
        const data = await AppApi.request(
            `${AppApi.routes.searchPosts}?q=${encodeURIComponent(cleanQuery)}&page_size=8`
        );

        const posts = Array.isArray(data) ? data : data.results || [];

        searchPostResultsList.innerHTML = "";

        if (!posts.length) {
            searchPostResultsList.innerHTML = `<p class="empty-text">No posts found.</p>`;
            return;
        }

        posts.forEach((post) => {
            searchPostResultsList.appendChild(renderSearchPost(post));
        });
    } catch (error) {
        searchPostResultsList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderSearchUser(user) {
    const card = document.createElement("article");
    card.className = "user-card";

    const targetUserId = user.user || user.id;

    card.innerHTML = `
        <img class="user-avatar" src="${user.image ? AppApi.toAbsoluteUrl(user.image) : ""}" alt="">
        <div class="user-info">
            <strong>${AppApi.escapeHtml(user.username || "unknown")}</strong>
            <span>${AppApi.escapeHtml(user.full_name || "")}</span>
        </div>
        <button type="button" class="follow-button ${user.is_followed_by_me ? "following" : ""}">
            ${user.is_followed_by_me ? "Following" : "Follow"}
        </button>
    `;

    const followButton = card.querySelector(".follow-button");

    card.addEventListener("click", (event) => {
        if (event.target.closest(".follow-button")) {
            return;
        }

        window.location.href = `/users/${targetUserId}/`;
    });

    followButton.addEventListener("click", async () => {
        await toggleFollow(user, followButton);
    });

    return card;
}

function renderSearchPost(post) {
    const card = document.createElement("article");
    card.className = "search_post_card";

    const hashtags = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

    card.innerHTML = `
        <div class="search_post_media"></div>

        <div class="search_post_info">
            <strong>${AppApi.escapeHtml(post.username || "unknown")}</strong>
            <p>${AppApi.escapeHtml(post.caption || "")}</p>
            <p class="hashtags">${AppApi.escapeHtml(hashtags)}</p>
            <span>♥ ${post.likes_count || 0} · 💬 ${post.comments_count || 0}</span>
        </div>
    `;

    card.querySelector(".search_post_media").appendChild(createSearchPostMedia(post.media));

    return card;
}

function createSearchPostMedia(url) {
    const absoluteUrl = AppApi.toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
        const video = document.createElement("video");
        video.src = absoluteUrl;
        video.muted = true;
        video.playsInline = true;
        return video;
    }

    const image = document.createElement("img");
    image.src = absoluteUrl;
    image.alt = "post media";
    return image;
}

function activateSearchTab(tabName) {
    const isUsersTab = tabName === "users";

    searchUsersTab.classList.toggle("active", isUsersTab);
    searchPostsTab.classList.toggle("active", !isUsersTab);

    searchResultsList.classList.toggle("hidden", !isUsersTab);
    searchPostResultsList.classList.toggle("hidden", isUsersTab);
}

function renderSuggestion(user) {
    const card = document.createElement("div");
    card.className = "cart";

    const targetUserId = user.user || user.id;

    card.innerHTML = `
        <div>
            <div class="img">
                <img src="${user.image ? AppApi.toAbsoluteUrl(user.image) : "/static/frontend/assets/images/profile_img.jpg"}" alt="">
            </div>
            <div class="info">
                <p class="name">${AppApi.escapeHtml(user.username || "unknown")}</p>
                <p class="second_name">${AppApi.escapeHtml(user.full_name || "")}</p>
            </div>
        </div>
        <div class="switch">
            <button type="button" class="follow_text">${user.is_followed_by_me ? "following" : "follow"}</button>
        </div>
    `;

    card.querySelector(".info").addEventListener("click", () => {
        window.location.href = `/users/${targetUserId}/`;
    });

    card.querySelector("button").addEventListener("click", async (event) => {
        await toggleFollow(user, event.target);
        event.target.textContent = user.is_followed_by_me ? "following" : "follow";
    });

    return card;
}

async function toggleFollow(user, button) {
    const targetUserId = user.user || user.id;

    button.disabled = true;

    try {
        if (user.is_followed_by_me) {
            await AppApi.request(AppApi.routes.unfollow(targetUserId), {
                method: "DELETE",
            });

            user.is_followed_by_me = false;
        } else {
            await AppApi.request(AppApi.routes.follows, {
                method: "POST",
                body: JSON.stringify({ to_user: targetUserId }),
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

function openCreateModal() {
    createModal.classList.remove("hidden");
}

function closeCreateModal() {
    createModal.classList.add("hidden");
    createForm.reset();
    mediaPreview.innerHTML = "";
    mediaPreview.classList.add("hidden");
    setCreateMode("post");
}

function setCreateMode(mode) {
    createMode = mode;

    createPostTab.classList.toggle("active", mode === "post");
    createStoryTab.classList.toggle("active", mode === "story");
    createModalTitle.textContent = mode === "post" ? "Create new post" : "Create new story";
    createTextInput.placeholder = mode === "post"
        ? "Write a caption... #django"
        : "Optional story text...";
}

function renderCreatePreview() {
    mediaPreview.innerHTML = "";

    const file = createMediaInput.files[0];

    if (!file) {
        mediaPreview.classList.add("hidden");
        return;
    }

    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");

    const element = isVideo ? document.createElement("video") : document.createElement("img");
    element.src = url;

    if (isVideo) {
        element.controls = true;
    }

    mediaPreview.appendChild(element);
    mediaPreview.classList.remove("hidden");
}

async function createPost() {
    const file = createMediaInput.files[0];

    if (!file) {
        alert("Please select a file.");
        return;
    }

    const formData = new FormData();
    formData.append("media", file);
    formData.append("caption", createTextInput.value.trim());

    await AppApi.request(AppApi.routes.createPost, {
        method: "POST",
        body: formData,
    });

    closeCreateModal();
    await loadFeed({ reset: true });
}

async function createStory() {
    const file = createMediaInput.files[0];

    if (!file) {
        alert("Please select a file.");
        return;
    }

    const formData = new FormData();
    formData.append("media", file);
    formData.append("text", createTextInput.value.trim());

    await AppApi.request(AppApi.routes.createStory, {
        method: "POST",
        body: formData,
    });

    closeCreateModal();
    await loadStories();
}