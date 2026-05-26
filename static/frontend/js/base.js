(function (window, $) {
  "use strict";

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
    profileByUser: (userId) => `${API_BASE_URL}/account/profiles/${userId}/`,
    feed: `${API_BASE_URL}/content/feed/`,
    createPost: `${API_BASE_URL}/content/posts/`,
    likes: `${API_BASE_URL}/content/likes/`,
    savedPosts: `${API_BASE_URL}/content/saved-posts/`,
    searchUsers: `${API_BASE_URL}/content/search/users/`,
    searchPosts: `${API_BASE_URL}/content/search/posts/`,
    postComments: (postId) => `${API_BASE_URL}/content/posts/${postId}/comments/`,
    userPosts: (userId) => `${API_BASE_URL}/content/posts/user/${userId}/`,
    follows: `${API_BASE_URL}/account/follows/`,
    unfollow: (userId) => `${API_BASE_URL}/account/follows/${userId}/`,
    conversations: `${API_BASE_URL}/messages/conversations/`,
    conversationDetail: (conversationId) => `${API_BASE_URL}/messages/conversations/${conversationId}/`,
    conversationMessages: (conversationId) => `${API_BASE_URL}/messages/conversations/${conversationId}/messages/`,
  };

  function getAccessToken() {
    return localStorage.getItem(STORAGE_KEYS.access);
  }

  function getRefreshToken() {
    return localStorage.getItem(STORAGE_KEYS.refresh);
  }

  function clearAuth() {
    localStorage.removeItem(STORAGE_KEYS.access);
    localStorage.removeItem(STORAGE_KEYS.refresh);
    localStorage.removeItem(STORAGE_KEYS.user);
  }

  function saveAuthData(data) {
    if (!data) {
      return;
    }

    if (data.access) {
      localStorage.setItem(STORAGE_KEYS.access, data.access);
    }

    if (data.refresh) {
      localStorage.setItem(STORAGE_KEYS.refresh, data.refresh);
    }

    if (data.user) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    }
  }

  function getStoredUser() {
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

  function requireAuth() {
    if (!getAccessToken()) {
      window.location.href = "/";
    }
  }

  async function getJson(response) {
    try {
      return await response.json();
    } catch {
      return {};
    }
  }

  function getErrorMessage(data, fallback) {
    if (!data) {
      return fallback;
    }

    if (typeof data === "string") {
      return data;
    }

    if (Array.isArray(data)) {
      return data.join(" ");
    }

    return data.detail || data.phone || data.otp || data.message || fallback;
  }

  async function apiRequest(url, options = {}) {
    const token = getAccessToken();
    const isFormData = options.body instanceof FormData;
    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    };

    const response = await fetch(url, {
      credentials: "same-origin",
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
      throw new Error(getErrorMessage(data, "Request failed."));
    }

    return data;
  }

  function ajax(url, options = {}) {
    return apiRequest(url, options);
  }

  function ajaxGet(url, options = {}) {
    return apiRequest(url, { ...options, method: "GET" });
  }

  function ajaxPost(url, body = {}, options = {}) {
    return apiRequest(url, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function sanitizeText(value) {
    return escapeHtml(value);
  }

  function toAbsoluteUrl(url) {
    if (!url) {
      return "";
    }

    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return `${API_BASE_URL}${url}`;
  }

  function assetUrl(fileName) {
    const imageBase = window.NeonStatic?.imageBase || "/static/frontend/assets/images/";
    return `${imageBase}${fileName}`;
  }

  function iconHtml(fileName, className = "inline-icon") {
    return `<img class="${className}" src="${assetUrl(fileName)}" alt="" aria-hidden="true" />`;
  }

  function getInitial(value) {
    const cleaned = String(value || "N").trim();
    return cleaned ? cleaned[0].toUpperCase() : "N";
  }

  function formatDate(value, options, fallback = "") {
    if (!value) {
      return fallback;
    }

    return new Date(value).toLocaleString([], options || undefined);
  }

  function setActiveNavigation() {
    const currentPage = document.body.dataset.currentPage;

    if (!currentPage) {
      return;
    }

    document.querySelectorAll("[data-page]").forEach((item) => {
      item.classList.toggle("active", item.dataset.page === currentPage || (currentPage === "public_profile" && item.dataset.page === "profile"));
    });
  }

  function onReady(callback) {
    if ($) {
      $(callback);
      return;
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  async function logout() {
    try {
      await apiRequest(routes.logout, {
        method: "POST",
        body: JSON.stringify({ refresh: getRefreshToken() }),
      });
    } finally {
      clearAuth();
      window.location.href = "/";
    }
  }

  onReady(setActiveNavigation);

  window.Neon = {
    API_BASE_URL,
    STORAGE_KEYS,
    routes,
    ajax,
    ajaxGet,
    ajaxPost,
    apiRequest,
    getAccessToken,
    getRefreshToken,
    clearAuth,
    saveAuthData,
    getStoredUser,
    requireAuth,
    getJson,
    escapeHtml,
    sanitizeText,
    toAbsoluteUrl,
    assetUrl,
    iconHtml,
    getInitial,
    formatDate,
    onReady,
    logout,
  };

  window.AppApi = window.Neon;
})(window, window.jQuery);
