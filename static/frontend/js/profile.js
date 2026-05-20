const profileImage = document.getElementById("profile-image");
const profileUsername = document.getElementById("profile-username");
const profileFullName = document.getElementById("profile-full-name");
const profilePhone = document.getElementById("profile-phone");
const profileBiography = document.getElementById("profile-biography");
const profilePrivacy = document.getElementById("profile-privacy");
const profilePostsCount = document.getElementById("profile-posts-count");
const profileFollowersCount = document.getElementById("profile-followers-count");
const profileFollowingCount = document.getElementById("profile-following-count");

const profileForm = document.getElementById("profile-form");
const profileMessage = document.getElementById("profile-message");

const usernameInput = document.getElementById("username");
const fullNameInput = document.getElementById("full-name");
const biographyInput = document.getElementById("biography");
const imageInput = document.getElementById("image");
const isPrivateInput = document.getElementById("is-private");

const postsGrid = document.getElementById("posts-grid");
const refreshPostsButton = document.getElementById("refresh-posts-btn");
const logoutButton = document.getElementById("logout-btn");
const postTemplate = document.getElementById("profile-post-template");

let currentProfile = null;

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadProfile();
    await loadMyPosts();
});

function bindEvents() {
    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await updateProfile();
    });

    refreshPostsButton.addEventListener("click", async () => {
        await loadMyPosts();
    });

    logoutButton.addEventListener("click", () => {
        AppApi.clearAuth();
        window.location.href = "/";
    });
}

async function loadProfile() {
    try {
        currentProfile = await AppApi.request(AppApi.routes.myProfile);
        renderProfile(currentProfile);
        fillProfileForm(currentProfile);
    } catch (error) {
        showProfileMessage(error.message, "error");
    }
}

function renderProfile(profile) {
    profileImage.src = profile.image
        ? AppApi.toAbsoluteUrl(profile.image)
        : "";

    profileUsername.textContent = profile.username || "unknown";
    profileFullName.textContent = profile.full_name || "";
    profilePhone.textContent = profile.phone ? `Phone: ${profile.phone}` : "";
    profileBiography.textContent = profile.biography || "";
    profilePrivacy.textContent = profile.is_private ? "Private" : "Public";
    profileFollowersCount.textContent = `${profile.followers_count || 0} followers`;
    profileFollowingCount.textContent = `${profile.following_count || 0} following`;
}

function fillProfileForm(profile) {
    usernameInput.value = profile.username || "";
    fullNameInput.value = profile.full_name || "";
    biographyInput.value = profile.biography || "";
    isPrivateInput.checked = Boolean(profile.is_private);
}

async function updateProfile() {
    const formData = new FormData();

    formData.append("username", usernameInput.value.trim());
    formData.append("full_name", fullNameInput.value.trim());
    formData.append("biography", biographyInput.value.trim());
    formData.append("is_private", isPrivateInput.checked ? "true" : "false");

    if (imageInput.files.length) {
        formData.append("image", imageInput.files[0]);
    }

    try {
        const updatedProfile = await AppApi.request(AppApi.routes.myProfile, {
            method: "PATCH",
            body: formData,
        });

        currentProfile = updatedProfile;
        renderProfile(updatedProfile);
        fillProfileForm(updatedProfile);
        imageInput.value = "";

        showProfileMessage("Profile updated successfully.", "success");
    } catch (error) {
        showProfileMessage(error.message, "error");
    }
}

async function loadMyPosts() {
    if (!currentProfile) {
        return;
    }

    postsGrid.innerHTML = `<p class="empty-text">Loading posts...</p>`;

    try {
        const data = await AppApi.request(AppApi.routes.userPosts(currentProfile.user));
        const posts = Array.isArray(data) ? data : data.results || [];

        postsGrid.innerHTML = "";
        profilePostsCount.textContent = `${posts.length} posts`;

        if (!posts.length) {
            postsGrid.innerHTML = `<p class="empty-text">No posts yet.</p>`;
            return;
        }

        posts.forEach((post) => {
            postsGrid.appendChild(renderPostTile(post));
        });
    } catch (error) {
        postsGrid.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderPostTile(post) {
    const node = postTemplate.content.cloneNode(true);
    const mediaWrap = node.querySelector(".post-media-wrap");
    const likes = node.querySelector(".post-likes");
    const comments = node.querySelector(".post-comments");

    mediaWrap.appendChild(createMediaElement(post.media));
    likes.textContent = `♥ ${post.likes_count || 0}`;
    comments.textContent = `💬 ${post.comments_count || 0}`;

    return node;
}

function createMediaElement(url) {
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

function showProfileMessage(message, type) {
    profileMessage.textContent = message;
    profileMessage.className = "profile-message";

    if (!message) {
        return;
    }

    profileMessage.classList.add("show", type);
}