const searchForm = document.getElementById("explore-search-form");
const searchQuery = document.getElementById("search-query");
const clearSearchButton = document.getElementById("clear-search-btn");

const mobileSearchForm = document.getElementById("mobile-explore-search-form");
const mobileSearchInput = document.getElementById("mobile-explore-search-input");

const resultsSection = document.getElementById("results-section");
const resultsTitle = document.getElementById("results-title");
const usersTab = document.getElementById("users-tab");
const postsTab = document.getElementById("posts-tab");
const usersResults = document.getElementById("users-results");
const postsResults = document.getElementById("posts-results");

const popularPosts = document.getElementById("popular-posts");
const refreshPopularButton = document.getElementById("refresh-popular-btn");
const loadMorePopularButton = document.getElementById("load-more-popular-btn");

const postTileTemplate = document.getElementById("post-tile-template");
const userCardTemplate = document.getElementById("user-card-template");

let nextPopularUrl = null;

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadPopularPosts({ reset: true });

    const initialQuery = new URLSearchParams(window.location.search).get("q");

    if (initialQuery) {
        searchQuery.value = initialQuery;
        await search();
    }
});

function bindEvents() {
    searchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await search();
    });

    mobileSearchForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const query = mobileSearchInput.value.trim();

        if (!query) {
            return;
        }

        searchQuery.value = query;
        await search();
    });

    usersTab.addEventListener("click", () => {
        activateTab("users");
    });

    postsTab.addEventListener("click", () => {
        activateTab("posts");
    });

    clearSearchButton.addEventListener("click", () => {
        clearSearch();
    });

    refreshPopularButton.addEventListener("click", async () => {
        await loadPopularPosts({ reset: true });
    });

    loadMorePopularButton.addEventListener("click", async () => {
        await loadPopularPosts({ reset: false });
    });
}

async function search() {
    const query = searchQuery.value.trim();

    if (!query) {
        return;
    }

    const url = new URL(window.location.href);
    url.searchParams.set("q", query);
    window.history.replaceState({}, "", url);

    resultsSection.classList.remove("hidden");
    resultsTitle.textContent = `Search results for "${query}"`;

    usersResults.innerHTML = `<p class="empty-text">Searching users...</p>`;
    postsResults.innerHTML = `<p class="empty-text">Searching posts...</p>`;

    await Promise.all([
        searchUsers(query),
        searchPosts(query),
    ]);

    activateTab("users");
}

async function searchUsers(query) {
    try {
        const url = `${AppApi.routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=20`;
        const data = await AppApi.request(url);
        const users = Array.isArray(data) ? data : data.results || [];

        usersResults.innerHTML = "";

        if (!users.length) {
            usersResults.innerHTML = `<p class="empty-text">No users found.</p>`;
            return;
        }

        users.forEach((user) => {
            usersResults.appendChild(renderUser(user));
        });
    } catch (error) {
        usersResults.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

async function searchPosts(query) {
    const cleanQuery = query.replace(/^#/, "");

    try {
        const url = `${AppApi.routes.searchPosts}?q=${encodeURIComponent(cleanQuery)}&page_size=18`;
        const data = await AppApi.request(url);
        const posts = Array.isArray(data) ? data : data.results || [];

        postsResults.innerHTML = "";

        if (!posts.length) {
            postsResults.innerHTML = `<p class="empty-text">No posts found.</p>`;
            return;
        }

        posts.forEach((post) => {
            postsResults.appendChild(renderPost(post));
        });
    } catch (error) {
        postsResults.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

async function loadPopularPosts({ reset }) {
    try {
        if (reset) {
            popularPosts.innerHTML = `<p class="empty-text">Loading popular posts...</p>`;
            nextPopularUrl = null;
        }

        const url = reset
            ? `${AppApi.routes.feed}?ordering=popular&page_size=18`
            : nextPopularUrl;

        if (!url) {
            return;
        }

        const data = await AppApi.request(url);
        const posts = Array.isArray(data) ? data : data.results || [];
        nextPopularUrl = data.next || null;

        if (reset) {
            popularPosts.innerHTML = "";
        }

        if (!posts.length && reset) {
            popularPosts.innerHTML = `<p class="empty-text">No popular posts found.</p>`;
            loadMorePopularButton.classList.add("hidden");
            return;
        }

        posts.forEach((post) => {
            popularPosts.appendChild(renderPost(post));
        });

        loadMorePopularButton.classList.toggle("hidden", !nextPopularUrl);
    } catch (error) {
        popularPosts.innerHTML = `<p class="empty-text">${error.message}</p>`;
        loadMorePopularButton.classList.add("hidden");
    }
}

function renderPost(post) {
    const node = postTileTemplate.content.cloneNode(true);

    const mediaWrap = node.querySelector(".explore_post_media");
    const username = node.querySelector(".post-username");
    const caption = node.querySelector(".post-caption");
    const hashtags = node.querySelector(".post-hashtags");
    const likes = node.querySelector(".post-likes");
    const comments = node.querySelector(".post-comments");

    mediaWrap.appendChild(createMediaElement(post.media));
    username.textContent = post.username || "Unknown";
    caption.textContent = post.caption || "";
    hashtags.textContent = Array.isArray(post.hashtags)
        ? post.hashtags.map((tag) => `#${tag}`).join(" ")
        : "";
    likes.textContent = `♥ ${post.likes_count || 0}`;
    comments.textContent = `💬 ${post.comments_count || 0}`;

    return node;
}

function renderUser(user) {
    const node = userCardTemplate.content.cloneNode(true);

    const card = node.querySelector(".explore_user_card");
    const avatar = node.querySelector(".user-avatar");
    const username = node.querySelector(".user-username");
    const fullName = node.querySelector(".user-full-name");
    const privacy = node.querySelector(".user-privacy");
    const followButton = node.querySelector(".follow-button");

    const targetUserId = user.user || user.id;

    avatar.src = user.image
        ? AppApi.toAbsoluteUrl(user.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    username.textContent = user.username || "unknown";
    fullName.textContent = user.full_name || "";
    privacy.textContent = user.is_private ? "Private profile" : "Public profile";

    setupFollowButton(followButton, user);

    card.addEventListener("click", (event) => {
        if (event.target.closest(".follow-button")) {
            return;
        }

        window.location.href = `/users/${targetUserId}/`;
    });

    return node;
}

function setupFollowButton(button, user) {
    const currentUser = AppApi.getUser();
    const targetUserId = user.user || user.id;

    if (!targetUserId || (currentUser && Number(currentUser.id) === Number(targetUserId))) {
        button.classList.add("hidden");
        return;
    }

    updateFollowButton(button, user);

    button.addEventListener("click", async () => {
        await toggleFollow(user, button);
    });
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
                body: JSON.stringify({
                    to_user: targetUserId,
                }),
            });

            user.is_followed_by_me = true;
        }

        updateFollowButton(button, user);
    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
    }
}

function updateFollowButton(button, user) {
    button.textContent = user.is_followed_by_me ? "Following" : "Follow";
    button.classList.toggle("following", Boolean(user.is_followed_by_me));
}

function createMediaElement(url) {
    const absoluteUrl = AppApi.toAbsoluteUrl(url);
    const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(absoluteUrl);

    if (isVideo) {
        const video = document.createElement("video");
        video.src = absoluteUrl;
        video.muted = true;
        video.playsInline = true;
        video.controls = true;
        return video;
    }

    const image = document.createElement("img");
    image.src = absoluteUrl;
    image.alt = "post media";
    return image;
}

function activateTab(tabName) {
    const isUsersTab = tabName === "users";

    usersTab.classList.toggle("active", isUsersTab);
    postsTab.classList.toggle("active", !isUsersTab);

    usersResults.classList.toggle("hidden", !isUsersTab);
    postsResults.classList.toggle("hidden", isUsersTab);
}

function clearSearch() {
    searchQuery.value = "";
    mobileSearchInput.value = "";
    usersResults.innerHTML = "";
    postsResults.innerHTML = "";
    resultsSection.classList.add("hidden");
    activateTab("users");

    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    window.history.replaceState({}, "", url);
}