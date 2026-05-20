const AppApi = (() => {
    const API_BASE_URL = window.location.origin;

    const STORAGE_KEYS = {
        access: "access_token",
        refresh: "refresh_token",
        user: "user",
    };

    const routes = {
        requestOtp: `${API_BASE_URL}/account/request-otp/`,
        verifyOtp: `${API_BASE_URL}/account/verify-otp/`,
        logout: `${API_BASE_URL}/account/logout/`,
        myProfile: `${API_BASE_URL}/account/profiles/me/`,
        profileByUser: (userId) => `${API_BASE_URL}/account/profiles/user/${userId}/`,
        follows: `${API_BASE_URL}/account/follows/`,
        unfollow: (userId) => `${API_BASE_URL}/account/follows/${userId}/`,

        feed: `${API_BASE_URL}/content/feed/`,
        storiesFeed: `${API_BASE_URL}/content/stories/feed/`,
        createPost: `${API_BASE_URL}/content/posts/`,
        createStory: `${API_BASE_URL}/content/stories/`,
        likes: `${API_BASE_URL}/content/likes/`,
        savedPosts: `${API_BASE_URL}/content/saved-posts/`,
        searchUsers: `${API_BASE_URL}/content/search/users/`,
        searchPosts: `${API_BASE_URL}/content/search/posts/`,
        userPosts: (userId) => `${API_BASE_URL}/content/posts/user/${userId}/`,
        postComments: (postId) => `${API_BASE_URL}/content/posts/${postId}/comments/`,

        conversations: `${API_BASE_URL}/messages/conversations/`,
        conversationDetail: (conversationId) => (
            `${API_BASE_URL}/messages/conversations/${conversationId}/`
        ),
        conversationMessages: (conversationId) => (
            `${API_BASE_URL}/messages/conversations/${conversationId}/messages/`
        ),
    };

    function getAccessToken() {
        return localStorage.getItem(STORAGE_KEYS.access);
    }

    function getRefreshToken() {
        return localStorage.getItem(STORAGE_KEYS.refresh);
    }

    function getUser() {
        const rawUser = localStorage.getItem(STORAGE_KEYS.user);

        if (!rawUser) {
            return null;
        }

        try {
            return JSON.parse(rawUser);
        } catch {
            return null;
        }
    }

    function saveAuthData(data) {
        localStorage.setItem(STORAGE_KEYS.access, data.access);
        localStorage.setItem(STORAGE_KEYS.refresh, data.refresh);
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    }

    function clearAuth() {
        localStorage.removeItem(STORAGE_KEYS.access);
        localStorage.removeItem(STORAGE_KEYS.refresh);
        localStorage.removeItem(STORAGE_KEYS.user);
    }

    function requireAuth() {
        if (!getAccessToken()) {
            window.location.href = "/";
        }
    }

    async function request(url, options = {}) {
        const token = getAccessToken();
        const isFormData = options.body instanceof FormData;

        const headers = {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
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

        const data = await getJson(response);

        if (!response.ok) {
            throw new Error(data.detail || "Request failed.");
        }

        return data;
    }

    async function publicRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {}),
            },
        });

        if (response.status === 204) {
            return {};
        }

        const data = await getJson(response);

        if (!response.ok) {
            throw new Error(data.detail || "Request failed.");
        }

        return data;
    }

    async function getJson(response) {
        try {
            return await response.json();
        } catch {
            return {};
        }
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

    async function logout() {
    const refresh = getRefreshToken();

    if (!refresh) {
        return {};
    }

    return request(routes.logout, {
        method: "POST",
        body: JSON.stringify({ refresh }),
    });
    }


    return {
        API_BASE_URL,
        STORAGE_KEYS,
        routes,
        getAccessToken,
        getRefreshToken,
        getUser,
        saveAuthData,
        clearAuth,
        requireAuth,
        logout,
        request,
        publicRequest,
        toAbsoluteUrl,
        formatDate,
        escapeHtml,
    };
})();