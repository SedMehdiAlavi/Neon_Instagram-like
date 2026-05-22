const profileContainer = document.querySelector(".public_profile_container");
const targetUserId = Number(profileContainer.dataset.userId);

const profileImage = document.getElementById("public-profile-image");
const profileUsername = document.getElementById("public-profile-username");
const profileFullName = document.getElementById("public-profile-full-name");
const profileBiography = document.getElementById("public-profile-biography");
const profilePrivacy = document.getElementById("public-profile-privacy");
const postsCount = document.getElementById("public-posts-count");
const followersCount = document.getElementById("public-followers-count");
const followingCount = document.getElementById("public-following-count");
const followButton = document.getElementById("public-follow-btn");
const messageButton = document.getElementById("public-message-btn");

const postsGrid = document.getElementById("public-posts-grid");
const postTemplate = document.getElementById("public-post-template");

let currentProfile = null;

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadPublicProfile();
    await loadUserPosts();
});

function bindEvents() {
    followButton.addEventListener("click", async () => {
        await toggleFollow();
    });

    messageButton.addEventListener("click", () => {
    if (!currentProfile) {
        return;
    }

    window.location.href = `/direct/?user_id=${currentProfile.user}`;
    });
}

async function loadPublicProfile() {
    try {
        currentProfile = await AppApi.request(AppApi.routes.profileByUser(targetUserId));
        renderProfile(currentProfile);
    } catch (error) {
        profileUsername.textContent = "Profile not available";
        profileBiography.textContent = error.message;
        postsGrid.innerHTML = `<p class="empty-text">No posts available.</p>`;
    }
}

function renderProfile(profile) {
    const currentUser = AppApi.getUser();

    profileImage.src = profile.image
        ? AppApi.toAbsoluteUrl(profile.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    profileUsername.textContent = profile.username || "unknown";
    profileFullName.textContent = profile.full_name || "";
    profileBiography.textContent = profile.biography || "";
    profilePrivacy.textContent = profile.is_private ? "Private account" : "Public account";

    followersCount.textContent = profile.followers_count || 0;
    followingCount.textContent = profile.following_count || 0;

    if (currentUser && Number(currentUser.id) === Number(profile.user)) {
    followButton.classList.add("hidden");
    messageButton.classList.add("hidden");
    return;
    }

    followButton.classList.remove("hidden");
    messageButton.classList.remove("hidden");
    updateFollowButton();
    }

async function loadUserPosts() {
    postsGrid.innerHTML = `<p class="empty-text">Loading posts...</p>`;

    try {
        const data = await AppApi.request(AppApi.routes.userPosts(targetUserId));
        const posts = Array.isArray(data) ? data : data.results || [];

        postsGrid.innerHTML = "";
        postsCount.textContent = posts.length;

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

async function toggleFollow() {
    if (!currentProfile) {
        return;
    }

    followButton.disabled = true;

    try {
        if (currentProfile.is_followed_by_me) {
            await AppApi.request(AppApi.routes.unfollow(currentProfile.user), {
                method: "DELETE",
            });

            currentProfile.is_followed_by_me = false;
            currentProfile.followers_count = Math.max(
                Number(currentProfile.followers_count || 0) - 1,
                0
            );
        } else {
            await AppApi.request(AppApi.routes.follows, {
                method: "POST",
                body: JSON.stringify({
                    to_user: currentProfile.user,
                }),
            });

            currentProfile.is_followed_by_me = true;
            currentProfile.followers_count = Number(currentProfile.followers_count || 0) + 1;
        }

        updateFollowButton();
        followersCount.textContent = currentProfile.followers_count || 0;
    } catch (error) {
        alert(error.message);
    } finally {
        followButton.disabled = false;
    }
}

function updateFollowButton() {
    followButton.textContent = currentProfile.is_followed_by_me ? "Following" : "Follow";
    followButton.classList.toggle("following", Boolean(currentProfile.is_followed_by_me));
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