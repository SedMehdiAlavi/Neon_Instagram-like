(function ($, Neon) {
  "use strict";

  const {
    routes,
    apiRequest,
    requireAuth,
    sanitizeText,
    STORAGE_KEYS,
    logout,
  } = Neon;

  const formatDate = (value) => {
    return Neon.formatDate(
      value,
      { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" },
      ""
    );
  };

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
  const newMessageModal = document.getElementById("newMessageModal");
  const newMessageForm = document.getElementById("newMessageForm");
  const recipientInput = document.getElementById("recipientInput");
  const recipientResults = document.getElementById("recipientResults");
  const selectedRecipientBox = document.getElementById("selectedRecipientBox");
  const firstMessageInput = document.getElementById("firstMessageInput");
  const startChatBtn = document.getElementById("startChatBtn");
  const newMessageStatus = document.getElementById("newMessageStatus");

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

  function setNewMessageStatus(message, type = "") {
    if (!newMessageStatus) {
      return;
    }

    newMessageStatus.textContent = message;
    newMessageStatus.className = "new-message-status";

    if (type) {
      newMessageStatus.classList.add(type);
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

  async function loadConversations() {
    conversationList.innerHTML = "";
    emptyInbox.classList.remove("active");

    try {
      const data = await apiRequest(`${routes.conversations}?page_size=50`);
      conversations = Array.isArray(data) ? data : data.results || [];

      renderConversations();

      const initialUserId = new URLSearchParams(window.location.search).get("user_id");

      if (initialUserId) {
        const url = new URL(window.location.href);
        url.searchParams.delete("user_id");
        window.history.replaceState({}, "", url);

        await createOrOpenConversation(Number(initialUserId), "", {
          skipReload: true,
        });

        return;
      }

      if (!selectedConversation && conversations.length) {
        await selectConversation(conversations[0].id);
      }
    } catch (error) {
      conversationList.innerHTML = `
        <div class="empty-inbox active">
          <div>
            <strong>${sanitizeText(error.message)}</strong>
            <span>Could not load conversations.</span>
          </div>
        </div>
      `;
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

    Neon.setAvatarElement(chatAvatar, otherUser.image, username || fullName, fullName);
    chatAvatar.classList.add("online");

    chatName.textContent = fullName;
    chatStatus.textContent = getConversationStatus(conversation);

    renderConversations();
    await loadMessages();
    updateSendState();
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

  function resetNewMessageModal() {
    recipientInput.value = "";
    firstMessageInput.value = "";
    recipientResults.innerHTML = "";
    recipientUsers = [];
    selectedRecipient = null;

    selectedRecipientBox.innerHTML = "";
    selectedRecipientBox.classList.add("hidden");

    startChatBtn.disabled = true;
    startChatBtn.textContent = "Start conversation";

    setNewMessageStatus("Search a username to start.");
  }

  function renderSelectedRecipient(user) {
    if (!user) {
      selectedRecipientBox.innerHTML = "";
      selectedRecipientBox.classList.add("hidden");
      startChatBtn.disabled = true;
      return;
    }

    const username = user.username || "unknown";
    const fullName = user.full_name || username;

    selectedRecipientBox.innerHTML = `
      <div class="avatar has-image">${Neon.avatarMarkup(user.image, username || fullName, fullName)}</div>

      <div>
        <strong>${sanitizeText(fullName)}</strong>
        <span>@${sanitizeText(username)}</span>
      </div>

      <button id="clearRecipientBtn" class="clear-recipient-btn" type="button" aria-label="Clear selected user">×</button>
    `;

    selectedRecipientBox.classList.remove("hidden");
    startChatBtn.disabled = false;

    document.getElementById("clearRecipientBtn").addEventListener("click", () => {
      selectedRecipient = null;
      renderSelectedRecipient(null);
      recipientInput.focus({ preventScroll: true });
      setNewMessageStatus("Search a username to start.");
    });
  }

  async function searchRecipients(query) {
    const cleanQuery = query.trim().replace(/^@/, "").toLowerCase();

    selectedRecipient = null;
    renderSelectedRecipient(null);
    recipientResults.innerHTML = "";

    if (!cleanQuery) {
      setNewMessageStatus("Search a username to start.");
      return;
    }

    if (cleanQuery.length < 2) {
      setNewMessageStatus("Type at least 2 characters.", "error");
      return;
    }

    recipientResults.innerHTML = `
      <div class="recipient-result">
        <div class="avatar">${Neon.iconHtml("search.png")}</div>
        <div>
          <strong>Searching...</strong>
          <span>Please wait</span>
        </div>
      </div>
    `;

    setNewMessageStatus("Searching users...");

    try {
      const data = await apiRequest(`${routes.searchUsers}?q=${encodeURIComponent(cleanQuery)}&page_size=8`);
      recipientUsers = Array.isArray(data) ? data : data.results || [];

      recipientResults.innerHTML = "";

      if (!recipientUsers.length) {
        setNewMessageStatus("No user found with this username.", "error");
        recipientResults.innerHTML = `
          <div class="recipient-result">
            <div class="avatar">${Neon.iconHtml("problem.png")}</div>
            <div>
              <strong>No users found</strong>
              <span>Try another username</span>
            </div>
          </div>
        `;
        return;
      }

      setNewMessageStatus("Select a user from results.", "success");

      recipientUsers.forEach((user) => {
        recipientResults.appendChild(createRecipientResult(user));
      });
    } catch (error) {
      setNewMessageStatus(error.message || "Search failed.", "error");

      recipientResults.innerHTML = `
        <div class="recipient-result">
          <div class="avatar">!</div>
          <div>
            <strong>${sanitizeText(error.message)}</strong>
            <span>Search failed</span>
          </div>
        </div>
      `;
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
      renderSelectedRecipient(user);
      setNewMessageStatus("User selected. Start the conversation.", "success");
    });

    return button;
  }

  async function createOrOpenConversation(userId, firstMessage = "", options = {}) {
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

    if (!options.skipReload) {
      await loadConversations();
    }

    const exists = conversations.find((item) => Number(item.id) === Number(conversation.id));

    if (!exists) {
      conversations.unshift(conversation);
    } else {
      conversations = conversations.map((item) => {
        return Number(item.id) === Number(conversation.id) ? conversation : item;
      });
    }

    renderConversations();
    await selectConversation(conversation.id);

    appShell.classList.add("mobile-chat-open");
  }

  async function startNewConversation() {
    const query = recipientInput.value.trim().replace(/^@/, "");
    const firstMessage = firstMessageInput.value.trim();

    if (!selectedRecipient && query) {
      await searchRecipients(query);

      selectedRecipient = recipientUsers.find((user) => {
        return String(user.username || "").toLowerCase() === query.toLowerCase();
      }) || null;

      if (selectedRecipient) {
        renderSelectedRecipient(selectedRecipient);
      }
    }

    if (!selectedRecipient) {
      setNewMessageStatus("Select a user first.", "error");
      return;
    }

    const targetUserId = selectedRecipient.user || selectedRecipient.id;

    if (!targetUserId) {
      setNewMessageStatus("This user cannot be selected.", "error");
      return;
    }

    startChatBtn.disabled = true;
    startChatBtn.textContent = "Starting...";
    setNewMessageStatus("Creating conversation...");

    await createOrOpenConversation(targetUserId, firstMessage);

    resetNewMessageModal();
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
      updateSendState();
    } catch (error) {
      alert(error.message);
    }
  }


  function bindEvents() {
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

    recipientInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();

        if (selectedRecipient) {
          newMessageForm.requestSubmit();
        }
      }
    });

    backBtn.addEventListener("click", () => {
      appShell.classList.remove("mobile-chat-open");
    });

    newMessageBtn.addEventListener("click", () => {
      resetNewMessageModal();
      openModal(newMessageModal);
      recipientInput.focus({ preventScroll: true });
    });

    newMessageForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      try {
        await startNewConversation();
      } catch (error) {
        setNewMessageStatus(error.message || "Could not start conversation.", "error");
        startChatBtn.disabled = !selectedRecipient;
        startChatBtn.textContent = "Start conversation";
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

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await logout();
      });
    }

    if (profileMini) {
      profileMini.addEventListener("click", () => {
        window.location.href = "/profile/";
      });
    }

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

    if (!selectedConversation) {
      chatBody.innerHTML = `<span class="day-pill">Select a conversation</span>`;
    }
  }

  init();
})(window.jQuery, window.Neon);