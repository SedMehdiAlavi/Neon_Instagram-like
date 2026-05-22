const conversationsList = document.getElementById("conversations-list");
const refreshConversationsButton = document.getElementById("refresh-conversations-btn");
const startConversationForm = document.getElementById("start-conversation-form");

const conversationUserSearchInput = document.getElementById("conversation-user-search");
const conversationUserResults = document.getElementById("conversation-user-results");
const conversationUserTemplate = document.getElementById("conversation-user-template");

const emptyChat = document.getElementById("empty-chat");
const activeChat = document.getElementById("active-chat");
const chatAvatar = document.getElementById("chat-avatar");
const chatUsername = document.getElementById("chat-username");
const chatSubtitle = document.getElementById("chat-subtitle");
const deleteConversationButton = document.getElementById("delete-conversation-btn");

const messagesList = document.getElementById("messages-list");
const loadMoreMessagesButton = document.getElementById("load-more-messages-btn");
const sendMessageForm = document.getElementById("send-message-form");
const messageTextInput = document.getElementById("message-text");

const conversationTemplate = document.getElementById("conversation-template");
const messageTemplate = document.getElementById("message-template");

let selectedConversation = null;
let nextMessagesUrl = null;
let searchTimeout = null;

document.addEventListener("DOMContentLoaded", async () => {
    AppApi.requireAuth();

    bindEvents();

    await loadConversations();

    const initialUserId = new URLSearchParams(window.location.search).get("user_id");

    if (initialUserId) {
        await createOrOpenConversation(Number(initialUserId));
}
});

function bindEvents() {
    refreshConversationsButton.addEventListener("click", async () => {
        await loadConversations();
    });

    startConversationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    });

    conversationUserSearchInput.addEventListener("input", () => {
        clearTimeout(searchTimeout);

        searchTimeout = setTimeout(async () => {
            await searchConversationUsers();
        }, 350);
    });

    sendMessageForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await sendMessage();
    });

    loadMoreMessagesButton.addEventListener("click", async () => {
        await loadMessages({ reset: false });
    });

    deleteConversationButton.addEventListener("click", async () => {
        await deleteConversation();
    });
}

async function loadConversations() {
    conversationsList.innerHTML = `<p class="empty-text">Loading conversations...</p>`;

    try {
        const data = await AppApi.request(`${AppApi.routes.conversations}?page_size=30`);
        const conversations = Array.isArray(data) ? data : data.results || [];

        conversationsList.innerHTML = "";

        if (!conversations.length) {
            conversationsList.innerHTML = `<p class="empty-text">No conversations yet.</p>`;
            return;
        }

        conversations.forEach((conversation) => {
            conversationsList.appendChild(renderConversation(conversation));
        });
    } catch (error) {
        conversationsList.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

function renderConversation(conversation) {
    const node = conversationTemplate.content.cloneNode(true);
    const button = node.querySelector(".conversation_item");
    const avatar = node.querySelector(".conversation-avatar");
    const username = node.querySelector(".conversation-username");
    const lastMessage = node.querySelector(".conversation-last-message");

    const otherUser = conversation.other_user || {};
    const message = conversation.last_message;

    button.dataset.conversationId = conversation.id;
    avatar.src = otherUser.image
        ? AppApi.toAbsoluteUrl(otherUser.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    username.textContent = otherUser.username || `User ${otherUser.id || ""}`;
    lastMessage.textContent = message ? message.text : "No messages yet.";

    button.addEventListener("click", async () => {
        selectedConversation = conversation;
        markActiveConversation(conversation.id);
        openChat(conversation);
        await loadMessages({ reset: true });
    });

    return node;
}

function markActiveConversation(conversationId) {
    document.querySelectorAll(".conversation_item").forEach((item) => {
        item.classList.toggle(
            "active",
            Number(item.dataset.conversationId) === Number(conversationId)
        );
    });
}

function openChat(conversation) {
    const otherUser = conversation.other_user || {};

    emptyChat.classList.add("hidden");
    activeChat.classList.remove("hidden");

    chatAvatar.src = otherUser.image
        ? AppApi.toAbsoluteUrl(otherUser.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    chatUsername.textContent = otherUser.username || `User ${otherUser.id || ""}`;
    chatSubtitle.textContent = conversation.messages_count
        ? `${conversation.messages_count} messages`
        : "No messages yet.";
}

async function searchConversationUsers() {
    const query = conversationUserSearchInput.value.trim();

    if (!query) {
        conversationUserResults.innerHTML = "";
        conversationUserResults.classList.add("hidden");
        return;
    }

    conversationUserResults.classList.remove("hidden");
    conversationUserResults.innerHTML = `<p class="empty-text">Searching users...</p>`;

    try {
        const data = await AppApi.request(
            `${AppApi.routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=8`
        );

        const users = Array.isArray(data) ? data : data.results || [];

        conversationUserResults.innerHTML = "";

        if (!users.length) {
            conversationUserResults.innerHTML = `<p class="empty-text">No users found.</p>`;
            return;
        }

        users.forEach((user) => {
            conversationUserResults.appendChild(renderConversationUser(user));
        });
    } catch (error) {
        conversationUserResults.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }
}

    conversationUserResults.classList.remove("hidden");
    conversationUserResults.innerHTML = `<p class="empty-text">Searching users...</p>`;

    try {
        const data = await AppApi.request(
            `${AppApi.routes.searchUsers}?q=${encodeURIComponent(query)}&page_size=8`
        );

        const users = Array.isArray(data) ? data : data.results || [];

        conversationUserResults.innerHTML = "";

        if (!users.length) {
            conversationUserResults.innerHTML = `<p class="empty-text">No users found.</p>`;
            return;
        }

        users.forEach((user) => {
            conversationUserResults.appendChild(renderConversationUser(user));
        });
    } catch (error) {
        conversationUserResults.innerHTML = `<p class="empty-text">${error.message}</p>`;
    }



function renderConversationUser(user) {
    const node = conversationUserTemplate.content.cloneNode(true);

    const button = node.querySelector(".conversation_user_item");
    const avatar = node.querySelector(".conversation-user-avatar");
    const username = node.querySelector(".conversation-user-username");
    const fullName = node.querySelector(".conversation-user-full-name");

    const targetUserId = user.user || user.id;

    avatar.src = user.image
        ? AppApi.toAbsoluteUrl(user.image)
        : "/static/frontend/assets/images/profile_img.jpg";

    username.textContent = user.username || "unknown";
    fullName.textContent = user.full_name || "";

    button.addEventListener("click", async () => {
        await createOrOpenConversation(targetUserId);
    });

    return node;
}


async function createOrOpenConversation(otherUserId) {
    if (!otherUserId) {
        return;
    }

    try {
        const conversation = await AppApi.request(AppApi.routes.conversations, {
            method: "POST",
            body: JSON.stringify({
                other_user: otherUserId,
            }),
        });

        selectedConversation = conversation;
        conversationUserSearchInput.value = "";
        conversationUserResults.innerHTML = "";
        conversationUserResults.classList.add("hidden");

        await loadConversations();
        openChat(conversation);
        markActiveConversation(conversation.id);
        await loadMessages({ reset: true });

        const url = new URL(window.location.href);
        url.searchParams.delete("user_id");
        window.history.replaceState({}, "", url);
    } catch (error) {
        alert(error.message);
    }
}


async function loadMessages({ reset }) {
    if (!selectedConversation) {
        return;
    }

    try {
        if (reset) {
            messagesList.innerHTML = `<p class="empty-text">Loading messages...</p>`;
            nextMessagesUrl = null;
        }

        const url = reset
            ? `${AppApi.routes.conversationMessages(selectedConversation.id)}?page_size=30`
            : nextMessagesUrl;

        if (!url) {
            return;
        }

        const data = await AppApi.request(url);
        const messages = Array.isArray(data) ? data : data.results || [];
        nextMessagesUrl = data.next || null;

        if (reset) {
            messagesList.innerHTML = "";
        }

        if (!messages.length && reset) {
            messagesList.innerHTML = `<p class="empty-text">No messages yet.</p>`;
            loadMoreMessagesButton.classList.add("hidden");
            return;
        }

        messages.forEach((message) => {
            messagesList.appendChild(renderMessage(message));
        });

        loadMoreMessagesButton.classList.toggle("hidden", !nextMessagesUrl);
        messagesList.scrollTop = messagesList.scrollHeight;
    } catch (error) {
        messagesList.innerHTML = `<p class="empty-text">${error.message}</p>`;
        loadMoreMessagesButton.classList.add("hidden");
    }
}

function renderMessage(message) {
    const node = messageTemplate.content.cloneNode(true);
    const item = node.querySelector(".message_item");
    const text = node.querySelector(".message-text");
    const date = node.querySelector(".message-date");

    const currentUser = AppApi.getUser();

    if (currentUser && Number(currentUser.id) === Number(message.owner)) {
        item.classList.add("mine");
    }

    text.textContent = message.text || "";
    date.textContent = AppApi.formatDate(message.created_at);

    return node;
}

async function sendMessage() {
    if (!selectedConversation) {
        return;
    }

    const text = messageTextInput.value.trim();

    if (!text) {
        return;
    }

    try {
        await AppApi.request(AppApi.routes.conversationMessages(selectedConversation.id), {
            method: "POST",
            body: JSON.stringify({ text }),
        });

        messageTextInput.value = "";
        await loadMessages({ reset: true });
        await loadConversations();
        markActiveConversation(selectedConversation.id);
    } catch (error) {
        alert(error.message);
    }
}

async function deleteConversation() {
    if (!selectedConversation) {
        return;
    }

    const isConfirmed = confirm("Delete this conversation?");

    if (!isConfirmed) {
        return;
    }

    try {
        await AppApi.request(AppApi.routes.conversationDetail(selectedConversation.id), {
            method: "DELETE",
        });

        selectedConversation = null;
        activeChat.classList.add("hidden");
        emptyChat.classList.remove("hidden");
        messagesList.innerHTML = "";

        await loadConversations();
    } catch (error) {
        alert(error.message);
    }
}