(function ($, Neon) {
  "use strict";

const { routes, apiRequest, clearAuth, getAccessToken, getRefreshToken, requireAuth, sanitizeText, getInitial, STORAGE_KEYS, logout } = Neon;
  const formatDate = (value) => Neon.formatDate(value, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }, "");

const appShell = document.getElementById("appShell");
    const conversationList = document.getElementById("conversationList");
    const emptyInbox = document.getElementById("emptyInbox");
    const searchInput = document.getElementById("searchInput");

    const chatAvatar = document.getElementById("chatAvatar");
    const chatName = document.getElementById("chatName");
    const chatStatus = document.getElementById("chatStatus");
    const chatBody = document.getElementById("chatBody");

    const messageForm = document.getElementById("messageForm");
    const messageInput = document.getElementById("messageInput");
    const sendBtn = document.getElementById("sendBtn");
    const backBtn = document.getElementById("backBtn");

    const newMessageBtn = document.getElementById("newMessageBtn");
    const createBtn = document.getElementById("createBtn");
    const newMessageModal = document.getElementById("newMessageModal");
    const newMessageForm = document.getElementById("newMessageForm");
    const recipientInput = document.getElementById("recipientInput");
    const recipientResults = document.getElementById("recipientResults");
    const firstMessageInput = document.getElementById("firstMessageInput");

    const refreshMessagesBtn = document.getElementById("refreshMessagesBtn");
    const deleteConversationBtn = document.getElementById("deleteConversationBtn");
    const chatProfileBtn = document.getElementById("chatProfileBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const profileMini = document.getElementById("profileMini");
    const profileInitial = document.getElementById("profileInitial");
    const profileName = document.getElementById("profileMiniName");
    const profileUsername = document.getElementById("profileMiniUsername");

    let conversations = [];
    let selectedConversation = null;
    let recipientUsers = [];
    let selectedRecipient = null;
    let searchTimeout = null;
    let recipientSearchTimeout = null;

    function getCurrentUser() {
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

    async function loadProfile() {
      try {
        const profile = await apiRequest(routes.myProfile);
        const username = profile.username || "neon_user";
        const fullName = profile.full_name || "Neon User";
        Neon.setAvatarElement(profileInitial, profile.image, username || fullName, fullName);
        profileName.textContent = fullName;
        profileUsername.textContent = `@${username}`;

        document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
          Neon.setAvatarElement(item, profile.image, username || fullName, fullName);
        });

        Neon.saveCurrentProfile(profile);
        
      } catch {
        profileInitial.textContent = "N";
        profileName.textContent = "Neon User";
        profileUsername.textContent = "@freedom";
      }
    }

    function getOtherUser(conversation) {
      return conversation.other_user || {};
    }

    function getLastMessage(conversation) {
      const lastMessage = conversation.last_message;

      if (!lastMessage) {
        return "No messages yet.";
      }

      return lastMessage.text || "No messages yet.";
    }

    function getConversationStatus(conversation) {
      const messagesCount = conversation.messages_count || 0;

      if (!messagesCount) {
        return "New conversation";
      }

      return `${messagesCount} message${messagesCount === 1 ? "" : "s"}`;
    }

    async function loadConversations() {
      conversationList.innerHTML = "";
      emptyInbox.classList.remove("active");

      try {
        const data = await apiRequest(`${routes.conversations}?page_size=50`);
        conversations = Array.isArray(data) ? data : data.results || [];

        renderConversations();

        if (!selectedConversation && conversations.length) {
          await selectConversation(conversations[0].id);
        }

        const initialUserId = new URLSearchParams(window.location.search).get("user_id");

        if (initialUserId) {
          await createOrOpenConversation(Number(initialUserId));
          const url = new URL(window.location.href);
          url.searchParams.delete("user_id");
          window.history.replaceState({}, "", url);
        }
      } catch (error) {
        conversationList.innerHTML = `<div class="empty-inbox active"><div><strong>${sanitizeText(error.message)}</strong><span>Could not load conversations.</span></div></div>`;
      }
    }

    function renderConversations() {
      const query = searchInput.value.toLowerCase().trim();

      const filtered = conversations.filter((conversation) => {
        const otherUser = getOtherUser(conversation);
        const target = [
          otherUser.username,
          otherUser.full_name,
          getLastMessage(conversation),
        ].join(" ").toLowerCase();

        return target.includes(query);
      });

      conversationList.innerHTML = "";

      filtered.forEach((conversation) => {
        conversationList.appendChild(createConversationButton(conversation));
      });

      emptyInbox.classList.toggle("active", filtered.length === 0);
    }

    function createConversationButton(conversation) {
      const otherUser = getOtherUser(conversation);
      const username = otherUser.username || `User ${otherUser.id || ""}`;
      const fullName = otherUser.full_name || username;
      const isActive = selectedConversation && Number(selectedConversation.id) === Number(conversation.id);

      const button = document.createElement("button");
      button.className = `conversation ${isActive ? "active" : ""}`;
      button.type = "button";
      button.dataset.id = conversation.id;

      button.innerHTML = `
        <div class="avatar has-image">${Neon.avatarMarkup(otherUser.image, username || fullName, fullName)}</div>

        <div class="conversation-info">
          <strong>${sanitizeText(fullName)}</strong>
          <span>${sanitizeText(getLastMessage(conversation))}</span>
        </div>

        <div class="conversation-meta">
          <span class="time">${sanitizeText(formatDate(conversation.updated_at || conversation.created_at))}</span>
        </div>
      `;

      button.addEventListener("click", async () => {
        await selectConversation(conversation.id);
        appShell.classList.add("mobile-chat-open");
      });

      return button;
    }

    async function selectConversation(conversationId) {
      const conversation = conversations.find((item) => Number(item.id) === Number(conversationId));

      if (!conversation) {
        return;
      }

      selectedConversation = conversation;

      const otherUser = getOtherUser(conversation);
      const username = otherUser.username || `User ${otherUser.id || ""}`;
      const fullName = otherUser.full_name || username;

      Neon.setAvatarElement(chatAvatar, otherUser.image, username || fullName, fullName);      chatAvatar.classList.add("online");
      chatName.textContent = fullName;
      chatStatus.textContent = getConversationStatus(conversation);

      renderConversations();
      await loadMessages();
    }

    async function loadMessages() {
      if (!selectedConversation) {
        chatBody.innerHTML = `<span class="day-pill">Select a conversation</span>`;
        return;
      }

      chatBody.innerHTML = `<span class="day-pill">Loading...</span>`;

      try {
        const data = await apiRequest(`${routes.conversationMessages(selectedConversation.id)}?page_size=100`);
        const messages = Array.isArray(data) ? data : data.results || [];

        renderMessages(messages);
      } catch (error) {
        chatBody.innerHTML = `<span class="day-pill">${sanitizeText(error.message)}</span>`;
      }
    }

    function renderMessages(messages) {
      chatBody.innerHTML = `<span class="day-pill">Messages</span>`;

      if (!messages.length) {
        chatBody.innerHTML += `<span class="day-pill">No messages yet.</span>`;
        return;
      }

      const currentUser = getCurrentUser();

      messages.forEach((message) => {
        const isMine = currentUser && Number(currentUser.id) === Number(message.owner);
        const row = document.createElement("div");
        row.className = `message-row ${isMine ? "me" : "them"}`;

        row.innerHTML = `
          <div class="bubble">
            ${sanitizeText(message.text)}
            <span class="bubble-time">${sanitizeText(formatDate(message.created_at))}</span>
          </div>
        `;

        chatBody.append(row);
      });

      chatBody.scrollTop = chatBody.scrollHeight;
    }

    function updateSendState() {
      const hasText = messageInput.value.trim().length > 0;
      sendBtn.disabled = !hasText || !selectedConversation;

      messageInput.style.height = "24px";
      messageInput.style.height = `${Math.min(messageInput.scrollHeight, 88)}px`;
    }

    async function sendMessage() {
      if (!selectedConversation) {
        return;
      }

      const text = messageInput.value.trim();

      if (!text) {
        return;
      }

      sendBtn.disabled = true;

      try {
        await apiRequest(routes.conversationMessages(selectedConversation.id), {
          method: "POST",
          body: JSON.stringify({ text }),
        });

        messageInput.value = "";
        updateSendState();

        await loadConversations();
        await selectConversation(selectedConversation.id);
      } catch (error) {
        alert(error.message);
      } finally {
        updateSendState();
      }
    }

    function openModal(modal) {
      modal.classList.add("active");
    }

    function closeModal(modal) {
      modal.classList.remove("active");
    }

    async function searchRecipients(query) {
      selectedRecipient = null;
      recipientResults.innerHTML = "";

      if (!query.trim()) {
        return;
      }

      recipientResults.innerHTML = `<div class="recipient-result"><div class="avatar">${Neon.iconHtml("search.png")}</div><div><strong>Searching...</strong><span>Please wait</span></div></div>`;

      try {
        const data = await apiRequest(`${routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=8`);
        recipientUsers = Array.isArray(data) ? data : data.results || [];

        recipientResults.innerHTML = "";

        if (!recipientUsers.length) {
          recipientResults.innerHTML = `<div class="recipient-result"><div class="avatar">${Neon.iconHtml("problem.png")}</div><div><strong>No users found</strong><span>Try another username</span></div></div>`;
          return;
        }

        recipientUsers.forEach((user) => {
          recipientResults.appendChild(createRecipientResult(user));
        });
      } catch (error) {
        recipientResults.innerHTML = `<div class="recipient-result"><div class="avatar">!</div><div><strong>${sanitizeText(error.message)}</strong><span>Search failed</span></div></div>`;
      }
    }

    function createRecipientResult(user) {
      const username = user.username || "unknown";
      const fullName = user.full_name || username;
      const button = document.createElement("button");

      button.type = "button";
      button.className = "recipient-result";
      button.innerHTML = `
        <div class="avatar has-image">${Neon.avatarMarkup(user.image, username || fullName, fullName)}</div>
        <div>
          <strong>${sanitizeText(fullName)}</strong>
          <span>@${sanitizeText(username)}</span>
        </div>
      `;

      button.addEventListener("click", () => {
        selectedRecipient = user;
        recipientInput.value = username;

        document.querySelectorAll(".recipient-result").forEach((item) => {
          item.classList.remove("selected");
        });

        button.classList.add("selected");
      });

      return button;
    }

    async function createOrOpenConversation(userId, firstMessage = "") {
      const conversation = await apiRequest(routes.conversations, {
        method: "POST",
        body: JSON.stringify({
          other_user: userId,
        }),
      });

      selectedConversation = conversation;

      if (firstMessage.trim()) {
        await apiRequest(routes.conversationMessages(conversation.id), {
          method: "POST",
          body: JSON.stringify({
            text: firstMessage.trim(),
          }),
        });
      }

      await loadConversations();
      await selectConversation(conversation.id);

      appShell.classList.add("mobile-chat-open");
    }

    async function startNewConversation() {
      const query = recipientInput.value.trim();
      const firstMessage = firstMessageInput.value.trim() || "Hey, let’s start a clean conversation.";

      if (!selectedRecipient) {
        await searchRecipients(query);
        selectedRecipient = recipientUsers.find((user) => {
          return String(user.username || "").toLowerCase() === query.toLowerCase();
        }) || recipientUsers[0];
      }

      if (!selectedRecipient) {
        alert("Select a user first.");
        return;
      }

      const targetUserId = selectedRecipient.user || selectedRecipient.id;

      await createOrOpenConversation(targetUserId, firstMessage);

      recipientInput.value = "";
      firstMessageInput.value = "";
      recipientResults.innerHTML = "";
      selectedRecipient = null;
      closeModal(newMessageModal);
    }

    async function deleteConversation() {
      if (!selectedConversation) {
        return;
      }

      const confirmed = confirm("Delete this conversation?");

      if (!confirmed) {
        return;
      }

      try {
        await apiRequest(routes.conversationDetail(selectedConversation.id), {
          method: "DELETE",
        });

        selectedConversation = null;
        chatBody.innerHTML = `<span class="day-pill">Select a conversation</span>`;
        chatName.textContent = "No conversation";
        chatStatus.textContent = "Choose someone from inbox";
        Neon.setAvatarElement(chatAvatar, "", "N");

        await loadConversations();
      } catch (error) {
        alert(error.message);
      }
    }function bindEvents() {
      messageForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await sendMessage();
      });

      messageInput.addEventListener("input", updateSendState);

      messageInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          messageForm.requestSubmit();
        }
      });

      searchInput.addEventListener("input", () => {
        window.clearTimeout(searchTimeout);

        searchTimeout = window.setTimeout(() => {
          renderConversations();
        }, 250);
      });

      recipientInput.addEventListener("input", () => {
        const query = recipientInput.value.trim();

        window.clearTimeout(recipientSearchTimeout);
        recipientSearchTimeout = window.setTimeout(async () => {
          await searchRecipients(query);
        }, 350);
      });

      backBtn.addEventListener("click", () => {
        appShell.classList.remove("mobile-chat-open");
      });

      newMessageBtn.addEventListener("click", () => {
        openModal(newMessageModal);
        recipientInput.focus({ preventScroll: true });
      });

      createBtn.addEventListener("click", () => {
        openModal(newMessageModal);
        recipientInput.focus({ preventScroll: true });
      });

      newMessageForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        try {
          await startNewConversation();
        } catch (error) {
          alert(error.message);
        }
      });

      refreshMessagesBtn.addEventListener("click", async () => {
        await loadMessages();
      });

      deleteConversationBtn.addEventListener("click", async () => {
        await deleteConversation();
      });

      chatProfileBtn.addEventListener("click", () => {
        if (!selectedConversation) {
          return;
        }

        const otherUser = getOtherUser(selectedConversation);

        if (otherUser.id) {
          window.location.href = `/users/${otherUser.id}/`;
        }
      });

      logoutBtn.addEventListener("click", async () => {
        await logout();
      });

      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });

      document.querySelectorAll("[data-close]").forEach((button) => {
        button.addEventListener("click", () => {
          const modal = document.getElementById(button.dataset.close);
          closeModal(modal);
        });
      });

      newMessageModal.addEventListener("click", (event) => {
        if (event.target === newMessageModal) {
          closeModal(newMessageModal);
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          closeModal(newMessageModal);
        }
      });
    }

    async function init() {
      requireAuth();
      Neon.enforceCompletedProfile();
      bindEvents();
      updateSendState();

      await loadProfile();
      await loadConversations();

      chatBody.innerHTML = `<span class="day-pill">Select a conversation</span>`;
    }

    init();
})(window.jQuery, window.Neon);
