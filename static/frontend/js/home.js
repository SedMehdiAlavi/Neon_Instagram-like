const API_BASE_URL = window.location.origin;

const ENDPOINTS = {
    feed: `${API_BASE_URL}/content/feed/`,
    storiesFeed: `${API_BASE_URL}/content/stories/feed/`,
    createPost: `${API_BASE_URL}/content/posts/`,
    createStory: `${API_BASE_URL}/content/stories/`,
    likes: `${API_BASE_URL}/content/likes/`,
    savedPosts: `${API_BASE_URL}/content/saved-posts/`,
    searchUsers: `${API_BASE_URL}/content/search/users/`,
};

const STORAGE_KEYS = {
    access: "access_token",
    refresh: "refresh_token",
    user: "user",
};

const feedList = document.getElementById("feed-list");
const storiesList = document.getElementById("stories-list");
const postTemplate = document.getElementById("post-template");

const feedOrdering = document.getElementById("feed-ordering");
const loadMoreButton = document.getElementById("load-more-btn");

const openCreatePostButton = document.getElementById("open-create-post-btn");
const closeCreatePostButton = document.getElementById("close-create-post-btn");
const createPostPanel = document.getElementById("create-post-panel");
const createPostForm = document.getElementById("create-post-form");

const openCreateStoryButton = document.getElementById("open-create-story-btn");
const closeCreateStoryButton = document.getElementById("close-create-story-btn");
const createStoryPanel = document.getElementById("create-story-panel");
const createStoryForm = document.getElementById("create-story-form");

const refreshStoriesButton = document.getElementById("refresh-stories-btn");
const logoutButton = document.getElementById("logout-btn");

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");
const searchResultsList = document.getElementById("search-results-list");
const closeSearchButton = document.getElementById("close-search-btn");

let nextFeedUrl = null;

document.addEventListener("DOMContentLoaded", async () => {
    requireAuth();

    bindEvents();

    await loadStories();
    await loadFeed({ reset: true });
});

function bindEvents() {
    feedOrdering.addEventListener("change", async () => {
        await loadFeed({ reset: true });
    });

    loadMoreButton.addEventListener("click", async () => {
        await loadFeed({ reset: false });
    });

    openCreatePostButton.addEventListener("click", () => {
        createPostPanel.classList.remove("hidden");
    });

    closeCreatePostButton.addEventListener("click", () => {
        createPostPanel.classList.add("hidden");
    });

    openCreateStoryButton.addEventListener("click", () => {
        createStoryPanel.classList.remove("hidden");
    });

    closeCreateStoryButton.addEventListener("click", () => {
        createStoryPanel.classList.add("hidden");
    });

    refreshStoriesButton.addEventListener("click", async () => {
        await loadStories();
    });

    createPostForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await createPost();
    });

    createStoryForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await createStory();
    });

    searchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await searchUsers();
    });

    closeSearchButton.addEventListener("click", () => {
        searchResults.classList.add("hidden");
        searchResultsList.innerHTML = "";
        searchInput.value = "";
    });

    logoutButton.addEventListener("click", () => {
        clearAuth();
        window.location.href = "/";
    });
}

async function loadFeed({ reset }) {
    try {
        if (reset) {
            feedList.innerHTML = `<p class="empty-text">Loading feed...</p>`;
            nextFeedUrl = null;
        }

        const ordering = feedOrdering.value || "popular";
        const url = reset
            ? `${ENDPOINTS.feed}?ordering=${ordering}&page_size=10`
            : nextFeedUrl;

        if (!url) {
            return;
        }

        const data = await apiRequest(url);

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

        if (nextFeedUrl) {
            loadMoreButton.classList.remove("hidden");
        } else {
            loadMoreButton.classList.add("hidden");
        }
    } catch (error) {
        feedList.innerHTML = `<p class="empty-text">${error.message}</p>`;
        loadMoreButton.classList.add("hidden");
    }
}

async function loadStories() {
    try {
        storiesList.innerHTML = `<p class="empty-text">Loading stories...</p>`;

        const data = await apiRequest(`${ENDPOINTS.storiesFeed}?page_size=20`);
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

function renderStory(story) {
    const card = document.createElement("article");
    card.className = "story-card";

    const media = createMediaElement(story.media, "story-media");
    const username = document.createElement("strong");

    username.className = "story-username";
    username.textContent = story.username || `User ${story.user}`;

    card.appendChild(media);
    card.appendChild(username);

    return card;
}

function renderPost(post) {
    const node = postTemplate.content.cloneNode(true);

    const card = node.querySelector(".post-card");
    const username = node.querySelector(".post-username");
    const date = node.querySelector(".post-date");
    const mediaWrap = node.querySelector(".post-media-wrap");
    const likeButton = node.querySelector(".like-btn");
    const saveButton = node.querySelector(".save-btn");
    const commentToggleButton = node.querySelector(".comment-toggle-btn");
    const counts = node.querySelector(".post-counts");
    const caption = node.querySelector(".post-caption");
    const hashtags = node.querySelector(".post-hashtags");
    const commentsBox = node.querySelector(".comments-box");
    const commentsList = node.querySelector(".comments-list");
    const commentForm = node.querySelector(".comment-form");
    const commentInput = node.querySelector(".comment-input");

    card.dataset.postId = post.id;

    username.textContent = post.username || "Unknown";
    date.textContent = formatDate(post.created_at);

    mediaWrap.appendChild(createMediaElement(post.media, "post-media"));

    updateLikeButton(likeButton, post);
    updateSaveButton(saveButton, post);

    counts.textContent = `${post.likes_count || 0} likes · ${post.comments_count || 0} comments`;
    caption.textContent = post.caption || "";

    hashtags.textContent = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";

    likeButton.addEventListener("click", async () => {
        await toggleLike(post, likeButton, counts);
    });

    saveButton.addEventListener("click", async () => {
        await toggleSave(post, saveButton);
    });

    commentToggleButton.addEventListener("click", async () => {
        commentsBox.classList.toggle("hidden");

        if (!commentsBox.classList.contains("hidden")) {
            await loadComments(post.id, commentsList);
        }
    });

    commentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const text = commentInput.value.trim();

        if (!text) {
            return;
        }

        await createComment(post.id, text);
        commentInput.value = "";
        await loadComments(post.id, commentsList);

        post.comments_count = Number(post.comments_count || 0) + 1;
        counts.textContent = `${post.likes_count || 0} likes · ${post.comments_count || 0} comments`;
    });

    return node;
}

function createMediaElement(url, className) {
    const absoluteUrl = toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
        const video = document.createElement("video");
        video.className = className === "story-media" ? className : "post-video";
        video.src = absoluteUrl;
        video.controls = true;
        video.muted = true;
        video.playsInline = true;
        return video;
    }

    const image = document.createElement("img");
    image.className = className;
    image.src = absoluteUrl;
    image.alt = "media";
    return image;
}

async function toggleLike(post, button, countsElement) {
    if (post.is_liked) {
        await apiRequest(`${ENDPOINTS.likes}${post.id}/`, {
            method: "DELETE",
        });

        post.is_liked = false;
        post.likes_count = Math.max(Number(post.likes_count || 0) - 1, 0);
    } else {
        await apiRequest(ENDPOINTS.likes, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
        });

        post.is_liked = true;
        post.likes_count = Number(post.likes_count || 0) + 1;
    }

    updateLikeButton(button, post);
    countsElement.textContent = `${post.likes_count || 0} likes · ${post.comments_count || 0} comments`;
}

async function toggleSave(post, button) {
    if (post.is_saved) {
        await apiRequest(`${ENDPOINTS.savedPosts}${post.id}/`, {
            method: "DELETE",
        });

        post.is_saved = false;
    } else {
        await apiRequest(ENDPOINTS.savedPosts, {
            method: "POST",
            body: JSON.stringify({ post: post.id }),
        });

        post.is_saved = true;
    }

    updateSaveButton(button, post);
}

function updateLikeButton(button, post) {
    button.textContent = post.is_liked ? "Liked" : "Like";
    button.classList.toggle("active", Boolean(post.is_liked));
}

function updateSaveButton(button, post) {
    button.textContent = post.is_saved ? "Saved" : "Save";
    button.classList.toggle("active", Boolean(post.is_saved));
}

async function loadComments(postId, commentsList) {
    commentsList.innerHTML = `<p class="empty-text">Loading comments...</p>`;

    const data = await apiRequest(`${API_BASE_URL}/content/posts/${postId}/comments/`);
    const comments = Array.isArray(data) ? data : data.results || [];

    commentsList.innerHTML = "";

    if (!comments.length) {
        commentsList.innerHTML = `<p class="empty-text">No comments yet.</p>`;
        return;
    }

    comments.forEach((comment) => {
        commentsList.appendChild(renderComment(comment));
    });
}

function renderComment(comment) {
    const wrapper = document.createElement("div");
    wrapper.className = "comment-tree";

    const item = document.createElement("p");
    item.className = "comment-item";
    item.innerHTML = `<strong>${escapeHtml(comment.username || "User")}</strong> ${escapeHtml(comment.text || "")}`;

    wrapper.appendChild(item);

    if (Array.isArray(comment.replies) && comment.replies.length) {
        const replies = document.createElement("div");
        replies.className = "comment-replies";

        comment.replies.forEach((reply) => {
            replies.appendChild(renderComment(reply));
        });

        wrapper.appendChild(replies);
    }

    return wrapper;
}

async function createComment(postId, text) {
    await apiRequest(`${API_BASE_URL}/content/posts/${postId}/comments/`, {
        method: "POST",
        body: JSON.stringify({ text }),
    });
}

async function createPost() {
    const mediaInput = document.getElementById("post-media");
    const captionInput = document.getElementById("post-caption");

    if (!mediaInput.files.length) {
        alert("Please select an image or video.");
        return;
    }

    const formData = new FormData();
    formData.append("media", mediaInput.files[0]);
    formData.append("caption", captionInput.value.trim());

    await apiRequest(ENDPOINTS.createPost, {
        method: "POST",
        body: formData,
        isFormData: true,
    });

    createPostForm.reset();
    createPostPanel.classList.add("hidden");
    await loadFeed({ reset: true });
}

async function createStory() {
    const mediaInput = document.getElementById("story-media");
    const textInput = document.getElementById("story-text");

    if (!mediaInput.files.length) {
        alert("Please select an image or video.");
        return;
    }

    const formData = new FormData();
    formData.append("media", mediaInput.files[0]);
    formData.append("text", textInput.value.trim());

    await apiRequest(ENDPOINTS.createStory, {
        method: "POST",
        body: formData,
        isFormData: true,
    });

    createStoryForm.reset();
    createStoryPanel.classList.add("hidden");
    await loadStories();
}

async function searchUsers() {
    const query = searchInput.value.trim();

    if (!query) {
        return;
    }

    searchResults.classList.remove("hidden");
    searchResultsList.innerHTML = `<p class="empty-text">Searching...</p>`;

    try {
        const data = await apiRequest(`${ENDPOINTS.searchUsers}?q=${encodeURIComponent(query)}`);
        const users = Array.isArray(data) ? data : data.results || [];

        searchResultsList.innerHTML = "";

        if (!users.length) {
            searchResultsList.innerHTML = `<p class="empty-text">No users found.</p>`;
            return;
        }

        users.forEach((user) => {
            searchResultsList.appendChild(renderUser(user));
        });
    } catch (error) {
        searchResultsList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderUser(user) {
    const card = document.createElement("article");
    card.className = "user-card";

    const image = document.createElement("img");
    image.className = "user-avatar";
    image.src = user.image ? toAbsoluteUrl(user.image) : "";
    image.alt = user.username || "user";

    const info = document.createElement("div");
    info.innerHTML = `
        <strong>${escapeHtml(user.username || "unknown")}</strong>
        <span>${escapeHtml(user.full_name || "")}</span>
    `;

    card.appendChild(image);
    card.appendChild(info);

    return card;
}

async function apiRequest(url, options = {}) {
    const token = getAccessToken();

    const headers = {
        Authorization: `Bearer ${token}`,
        ...(options.isFormData ? {} : { "Content-Type": "application/json" }),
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

    const data = await getResponseJson(response);

    if (!response.ok) {
        throw new Error(data.detail || "Request failed.");
    }

    return data;
}

async function getResponseJson(response) {
    try {
        return await response.json();
    } catch {
        return {};
    }
}

function requireAuth() {
    if (!getAccessToken()) {
        window.location.href = "/";
    }
}

function getAccessToken() {
    return localStorage.getItem(STORAGE_KEYS.access);
}

function clearAuth() {
    localStorage.removeItem(STORAGE_KEYS.access);
    localStorage.removeItem(STORAGE_KEYS.refresh);
    localStorage.removeItem(STORAGE_KEYS.user);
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
        return "";
    }

    return new Date(value).toLocaleString();
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}