const profileImage = document.getElementById("profile-image");
const profileUsername = document.getElementById("profile-username");
const profileFullName = document.getElementById("profile-full-name");
const profileBiography = document.getElementById("profile-biography");
const profilePrivacy = document.getElementById("profile-privacy");
const profilePostsCount = document.getElementById("profile-posts-count");
const profileFollowersCount = document.getElementById("profile-followers-count");
const profileFollowingCount = document.getElementById("profile-following-count");

const postsTab = document.getElementById("posts-tab");
const savedTab = document.getElementById("saved-tab");
const postsGrid = document.getElementById("posts-grid");
const savedGrid = document.getElementById("saved-grid");

const openEditProfileButton = document.getElementById("open-edit-profile-btn");
const editProfileModal = document.getElementById("edit-profile-modal");
const closeEditProfileButton = document.getElementById("close-edit-profile-btn");
const closeEditProfileBackdrop = document.getElementById("close-edit-profile-backdrop");

const profileForm = document.getElementById("profile-form");
const profileMessage = document.getElementById("profile-message");

const usernameInput = document.getElementById("username");
const fullNameInput = document.getElementById("full-name");
const biographyInput = document.getElementById("biography");
const imageInput = document.getElementById("image");
const isPrivateInput = document.getElementById("is-private");

const postTemplate = document.getElementById("profile-post-template");

let currentProfile = null;

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadProfile();
    await loadMyPosts();
});

function bindEvents() {
    postsTab.addEventListener("click", async () => {
        activateTab("posts");
        await loadMyPosts();
    });

    savedTab.addEventListener("click", async () => {
        activateTab("saved");
        await loadSavedPosts();
    });

    openEditProfileButton.addEventListener("click", () => {
        openEditProfileModal();
    });

    closeEditProfileButton.addEventListener("click", () => {
        closeEditProfileModal();
    });

    closeEditProfileBackdrop.addEventListener("click", () => {
        closeEditProfileModal();
    });

    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await updateProfile();
    });
}

async function loadProfile() {
    try {
        currentProfile = await AppApi.request(AppApi.routes.myProfile);

        renderProfile(currentProfile);
        fillProfileForm(currentProfile);
    } catch (error) {
        profileUsername.textContent = "Profile unavailable";
        profileBiography.textContent = error.message;
    }
}

function renderProfile(profile) {
    profileImage.src = profile.image
        ? AppApi.toAbsoluteUrl(profile.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    profileUsername.textContent = profile.username || "unknown";
    profileFullName.textContent = profile.full_name || "";
    profileBiography.textContent = profile.biography || "";
    profilePrivacy.textContent = profile.is_private ? "Private account" : "Public account";

    profileFollowersCount.textContent = profile.followers_count || 0;
    profileFollowingCount.textContent = profile.following_count || 0;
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

        setTimeout(() => {
            closeEditProfileModal();
        }, 700);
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
        profilePostsCount.textContent = posts.length;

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

async function loadSavedPosts() {
    savedGrid.innerHTML = `<p class="empty-text">Loading saved posts...</p>`;

    try {
        const data = await AppApi.request(`${AppApi.routes.savedPosts}?page_size=30`);
        const posts = Array.isArray(data) ? data : data.results || [];

        savedGrid.innerHTML = "";

        if (!posts.length) {
            savedGrid.innerHTML = `<p class="empty-text">No saved posts yet.</p>`;
            return;
        }

        posts.forEach((post) => {
            savedGrid.appendChild(renderPostTile(post));
        });
    } catch (error) {
        savedGrid.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderPostTile(post) {
    const node = postTemplate.content.cloneNode(true);
    const mediaWrap = node.querySelector(".profile_post_media");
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

function activateTab(tabName) {
    const isPostsTab = tabName === "posts";

    postsTab.classList.toggle("active", isPostsTab);
    savedTab.classList.toggle("active", !isPostsTab);

    postsGrid.classList.toggle("hidden", !isPostsTab);
    savedGrid.classList.toggle("hidden", isPostsTab);
}

function openEditProfileModal() {
    profileMessage.textContent = "";
    profileMessage.className = "profile-message";
    editProfileModal.classList.remove("hidden");
}

function closeEditProfileModal() {
    editProfileModal.classList.add("hidden");
    profileMessage.textContent = "";
    profileMessage.className = "profile-message";
}

function showProfileMessage(message, type) {
    profileMessage.textContent = message;
    profileMessage.className = "profile-message";

    if (!message) {
        return;
    }

    profileMessage.classList.add("show", type);
}