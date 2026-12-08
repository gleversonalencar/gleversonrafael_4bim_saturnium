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
    let pendingRemoveMessageId = null;
    const removeDialog = $('#message-remove-dialog');
    const removeStatus = $('#message-remove-status');
    const removeButton = removeDialog.querySelector('[data-confirm-remove]');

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

    async function refreshActiveMessages(force = false) {
        if (!activeConversation) return;
        const data = await api(`/social/conversations/${activeConversation}/messages`);
        const messages = data.messages || [];
        const messageIds = JSON.stringify(messages.map(message => [message.message_id, message.message_text, Boolean(message.is_deleted)]));
        if (!force && $('#message-list').querySelector('.message-inline-editor')) return;
        if (messageIds === renderedMessageIds) return;
        const list = $('#message-list');
        const wasNearBottom = list.scrollHeight - list.clientHeight - list.scrollTop < 100;
        list.innerHTML = messages.map(message => {
            const mine = message.sender_id === window.currentPlanetName;
            const deleted = Boolean(message.is_deleted);
            return `<article class="message-bubble ${mine ? 'mine' : ''} ${deleted ? 'deleted' : ''}" data-message-id="${message.message_id}"><span class="message-content">${escapeHtml(message.message_text)}</span><span class="message-footer"><small>${new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>${mine && !deleted ? `<span class="message-controls"><button type="button" data-edit-message aria-label="Edit message" title="Edit message">✎</button><button type="button" data-delete-message aria-label="Remove message" title="Remove message">×</button></span>` : ''}</span></article>`;
        }).join('') || '<p class="chat-empty">Start the conversation by sending a message.</p>';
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

    $('#message-list').addEventListener('click', async event => {
        const edit = event.target.closest('[data-edit-message]');
        const remove = event.target.closest('[data-delete-message]');
        if (!edit && !remove) return;
        const article = event.target.closest('[data-message-id]');
        if (!article) return;
        if (edit) {
            const currentText = article.querySelector('.message-content').textContent;
            const editor = document.createElement('form');
            editor.className = 'message-inline-editor';
            editor.innerHTML = `<textarea maxlength="2000" aria-label="Edit message"></textarea><p class="message-edit-status" role="status"></p><div class="message-edit-actions"><button type="button" data-cancel-edit>Cancel</button><button type="submit" class="save">Save</button></div>`;
            editor.querySelector('textarea').value = currentText;
            article.classList.add('is-editing');
            article.replaceChildren(editor);
            editor.querySelector('textarea').focus();
            editor.querySelector('textarea').setSelectionRange(currentText.length, currentText.length);
            return;
        }
        if (remove) {
            pendingRemoveMessageId = article.dataset.messageId;
            removeStatus.textContent = '';
            removeButton.disabled = false;
            removeDialog.showModal();
        }
    });

    $('#message-list').addEventListener('click', async event => {
        const cancel = event.target.closest('[data-cancel-edit]');
        if (!cancel) return;
        renderedMessageIds = null;
        await refreshActiveMessages(true);
    });

    $('#message-list').addEventListener('submit', async event => {
        const editor = event.target.closest('.message-inline-editor');
        if (!editor) return;
        event.preventDefault();
        const article = editor.closest('[data-message-id]');
        const save = editor.querySelector('[type="submit"]');
        const messageText = editor.querySelector('textarea').value.trim();
        if (!messageText) { editor.querySelector('.message-edit-status').textContent = 'Message cannot be empty.'; return; }
        save.disabled = true;
        editor.querySelector('.message-edit-status').textContent = '';
        try {
            await api(`/social/messages/${article.dataset.messageId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message_text: messageText })
            });
            renderedMessageIds = null;
            await Promise.all([refreshActiveMessages(true), loadConversations(activeConversation)]);
        } catch (error) {
            editor.querySelector('.message-edit-status').textContent = error.message;
            save.disabled = false;
        }
    });

    removeDialog.querySelector('[data-cancel-remove]').addEventListener('click', () => removeDialog.close());
    removeButton.addEventListener('click', async () => {
        if (!pendingRemoveMessageId) return;
        removeButton.disabled = true;
        removeStatus.textContent = '';
        try {
            await api(`/social/messages/${pendingRemoveMessageId}`, { method: 'DELETE' });
            removeDialog.close();
            pendingRemoveMessageId = null;
            renderedMessageIds = null;
            await Promise.all([refreshActiveMessages(), loadConversations(activeConversation)]);
        } catch (error) {
            removeStatus.textContent = error.message;
            removeButton.disabled = false;
        }
    });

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
