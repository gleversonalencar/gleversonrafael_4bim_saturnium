document.addEventListener('DOMContentLoaded', async () => {
    const $ = selector => document.querySelector(selector);
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
    const api = async (url, options = {}) => {
        const response = await window.saturniumFetch(url, options);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Request failed.');
        return data;
    };
    const avatar = icon => icon
        ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(icon)}.png`
        : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;

    let activeConversation = null;
    let renderedMessageIds = null;
    let refreshing = false;

    async function loadConversations(selectedId) {
        const data = await api('/social/conversations');
        const list = $('#conversation-list');
        list.innerHTML = data.conversations.map(conversation => `
            <button class="conversation-row ${String(conversation.conversation_id) === String(selectedId) ? 'selected' : ''}" data-conversation="${conversation.conversation_id}">
                <img src="${avatar(conversation.user_icon)}" alt="">
                <span><strong>${escapeHtml(conversation.planet_name)}</strong><small>@${escapeHtml(conversation.unique_planetname)}</small><small>${escapeHtml(conversation.last_message || 'No messages yet')}</small></span>
            </button>`).join('') || '<p class="conversation-empty">No conversations yet.</p>';
        list.querySelectorAll('[data-conversation]').forEach(button => {
            button.onclick = () => openConversation(button.dataset.conversation);
        });
    }

    async function refreshActiveMessages() {
        if (!activeConversation) return;
        const data = await api(`/social/conversations/${activeConversation}/messages`);
        const messages = data.messages || [];
        const messageIds = messages.map(message => message.message_id).join(',');
        if (messageIds === renderedMessageIds) return;
        const list = $('#message-list');
        const wasNearBottom = list.scrollHeight - list.clientHeight - list.scrollTop < 100;
        list.innerHTML = messages.map(message => `
            <article class="message-bubble ${message.sender_id === window.currentPlanetName ? 'mine' : ''}">
                ${escapeHtml(message.message_text)}
                <small>${new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
            </article>`).join('') || '<p class="chat-empty">Start the conversation by sending a message.</p>';
        renderedMessageIds = messageIds;
        if (wasNearBottom || !messageIds) list.scrollTop = list.scrollHeight;
    }

    async function openConversation(id) {
        activeConversation = String(id);
        renderedMessageIds = null;
        $('#communications-empty').hidden = true;
        $('#active-chat').hidden = false;
        $('#message-list').replaceChildren();
        try {
            await Promise.all([refreshActiveMessages(), loadConversations(activeConversation)]);
        } catch (error) {
            $('#message-list').textContent = error.message;
        }
    }

    try {
        const current = await api('/auth/me');
        window.currentPlanetName = current.user.unique_planetname;
        await loadConversations(null);
        const requestedConversation = new URLSearchParams(location.search).get('conversation');
        if (requestedConversation) await openConversation(requestedConversation);
    } catch (error) {
        $('#conversation-list').textContent = error.message;
    }

    $('#message-form').onsubmit = async event => {
        event.preventDefault();
        if (!activeConversation) return;
        const input = $('#message-input');
        const messageText = input.value.trim();
        if (!messageText) return;
        try {
            await api(`/social/conversations/${activeConversation}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message_text: messageText })
            });
            input.value = '';
            await Promise.all([refreshActiveMessages(), loadConversations(activeConversation)]);
        } catch (error) { alert(error.message); }
    };

    setInterval(async () => {
        if (!activeConversation || refreshing || document.hidden) return;
        refreshing = true;
        try { await refreshActiveMessages(); } catch { /* keep the current chat visible during a brief network issue */ }
        finally { refreshing = false; }
    }, 1200);

    window.addEventListener('saturnium:open-conversation', event => {
        if (event.detail?.conversationId) openConversation(event.detail.conversationId);
    });
});
