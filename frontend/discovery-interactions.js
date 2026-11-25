(() => {
    const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let activeCard = null;
    const backdrop = document.createElement('div');
    backdrop.className = 'discovery-modal-backdrop';
    backdrop.id = 'discovery-comments-modal';
    backdrop.setAttribute('aria-hidden','true');
    backdrop.innerHTML = `<section class="discovery-modal" role="dialog" aria-modal="true" aria-label="Discovery comments"><img class="discovery-modal-image" alt="Discovery"><div class="discovery-modal-panel"><header class="discovery-modal-head"><strong class="discovery-modal-author">Comments</strong><button class="discovery-modal-close" type="button" aria-label="Close">×</button></header><div class="discovery-comments" aria-live="polite"></div><form class="discovery-comment-form"><textarea maxlength="2000" placeholder="Add a comment..." aria-label="Add a comment" required></textarea><button type="submit">Comment</button></form><p class="discovery-interaction-message" role="status"></p></div></section>`;
    document.addEventListener('DOMContentLoaded', () => {
        document.body.append(backdrop);
        const comments = backdrop.querySelector('.discovery-comments');
        const form = backdrop.querySelector('form');
        const message = backdrop.querySelector('.discovery-interaction-message');
        const close = () => { backdrop.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };
        backdrop.querySelector('.discovery-modal-close').addEventListener('click', close);
        backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
        document.addEventListener('keydown', event => { if(event.key === 'Escape') close(); });
        document.addEventListener('click', async event => {
            const edit = event.target.closest('[data-edit-discovery]');
            if (edit) { event.stopPropagation(); showPopover(edit); return; }
            const editAction = event.target.closest('[data-edit-action]');
            if (editAction) { event.stopPropagation(); openEditor(editAction.closest('[data-discovery-id]')); return; }
            const deleteAction = event.target.closest('[data-delete-action]');
            if (deleteAction) { event.stopPropagation(); deleteDiscovery(deleteAction.closest('[data-discovery-id]')); return; }
            const anchor = event.target.closest('a');
            if (anchor) return;
            const card = event.target.closest('[data-discovery-id]');
            if (!card) return;
            activeCard = card;
            backdrop.querySelector('.discovery-modal-image').src = card.dataset.imageUrl;
            backdrop.querySelector('.discovery-modal-author').textContent = 'Comments';
            backdrop.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
            await loadComments();
        });
        document.addEventListener('keydown', event => {
            if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.discovery-image')) {
                event.preventDefault();
                event.target.closest('[data-discovery-id]')?.click();
            }
        });
        form.addEventListener('submit', async event => {
            event.preventDefault(); if (!activeCard) return;
            const textarea = form.querySelector('textarea'); const text = textarea.value.trim();
            if (!text) return;
            const button = form.querySelector('button'); button.disabled = true; message.textContent='';
            try {
                const response = await window.saturniumFetch(`/discoveries/${activeCard.dataset.discoveryId}/comments`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({comment_text:text})});
                const result = await response.json(); if(!response.ok) throw new Error(result.message || 'Could not add comment.');
                textarea.value=''; await loadComments();
            } catch(error) { message.textContent=error.message; } finally { button.disabled=false; }
        });
        async function loadComments(){
            comments.innerHTML='<p class="discovery-comment">Loading comments…</p>'; message.textContent='';
            try { const response=await window.saturniumFetch(`/discoveries/${activeCard.dataset.discoveryId}/comments`); const data=await response.json(); if(!response.ok) throw new Error(data.message); comments.innerHTML=data.comments.length?data.comments.map(c=>`<p class="discovery-comment"><strong>${escapeHTML(c.planetname)}</strong>${escapeHTML(c.comment_text)}</p>`).join(''):'<p class="discovery-comment">No comments yet.</p>'; }
            catch(error){comments.innerHTML=`<p class="discovery-comment">${escapeHTML(error.message || 'Could not load comments.')}</p>`;}
        }
        function showPopover(button){
            document.querySelectorAll('.discovery-settings-popover').forEach(el=>el.remove());
            const card=button.closest('[data-discovery-id]'); const pop=document.createElement('div'); pop.className='discovery-settings-popover'; pop.innerHTML='<button type="button" data-edit-action>Edit discovery</button><button type="button" data-delete-action>Delete discovery</button>'; card.append(pop);
            setTimeout(()=>document.addEventListener('click',function dismiss(e){if(!pop.contains(e.target)&&e.target!==button){pop.remove();document.removeEventListener('click',dismiss);}}, {once:true}),0);
        }
        function openEditor(card){
            document.querySelector('.discovery-settings-popover')?.remove();
            const dialog=document.createElement('dialog'); dialog.className='discovery-edit-dialog';
            dialog.innerHTML=`<h2>Edit discovery</h2><p class="discovery-edit-intro">Update the photo or caption shown with this discovery.</p><label class="discovery-edit-field">Discovery image<span class="discovery-edit-image-help">Click the image or drag a new photo onto it to change the discovery image.</span><img src="${escapeHTML(card.dataset.imageUrl)}" alt="Current discovery image"><input type="file" accept="image/*" hidden></label><label class="discovery-edit-field">Caption<textarea maxlength="2200" aria-label="Caption" wrap="soft" style="text-align:left!important">${escapeHTML(card.dataset.caption)}</textarea></label><p class="discovery-interaction-message" role="status"></p><div class="discovery-edit-actions"><button type="button" class="discovery-delete-button">Delete discovery</button><button type="button" class="discovery-edit-cancel">Cancel</button><button class="discovery-edit-save" type="button">Save changes</button></div>`;
            document.body.append(dialog); dialog.showModal(); dialog.querySelector('.discovery-edit-cancel').onclick=()=>dialog.close();
            dialog.querySelector('.discovery-delete-button').onclick=()=>deleteDiscovery(card, dialog);
            const image=dialog.querySelector('img'); const input=dialog.querySelector('input[type=file]'); let previewUrl=null;
            image.addEventListener('click',event=>{event.preventDefault();input.click();});
            image.addEventListener('dragover',event=>{event.preventDefault();image.style.outline='2px solid #9C83D1';});
            image.addEventListener('dragleave',()=>{image.style.outline='';});
            image.addEventListener('drop',event=>{event.preventDefault();image.style.outline='';if(event.dataTransfer.files[0]){input.files=event.dataTransfer.files;showImagePreview(event.dataTransfer.files[0]);}});
            input.addEventListener('change',()=>{if(input.files[0])showImagePreview(input.files[0]);});
            function showImagePreview(file){
                if(!file.type.startsWith('image/')){dialog.querySelector('.discovery-interaction-message').textContent='Choose an image file.';input.value='';return;}
                if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);image.src=previewUrl;
                dialog.querySelector('.discovery-interaction-message').textContent='';
            }
            dialog.querySelector('.discovery-edit-save').onclick=async()=>{
                const input=dialog.querySelector('input'); const text=dialog.querySelector('textarea').value; const msg=dialog.querySelector('.discovery-interaction-message'); const fd=new FormData(); fd.append('caption',text); if(input.files[0]) fd.append('image',input.files[0]);
                try{const response=await window.saturniumFetch(`/discoveries/${card.dataset.discoveryId}/mine`,{method:'PUT',body:fd});const result=await response.json();if(!response.ok)throw new Error(result.message);dialog.close();window.dispatchEvent(new CustomEvent('saturnium:discovery-updated'));}
                catch(error){msg.textContent=error.message || 'Could not update discovery.';}
            };
            dialog.addEventListener('close',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);dialog.remove();},{once:true});
        }
        async function deleteDiscovery(card, dialog){
            if (!card || !window.confirm('Delete this discovery? This will also remove its comments.')) return;
            const messageTarget=dialog?.querySelector('.discovery-interaction-message');
            try {
                const response=await window.saturniumFetch(`/discoveries/${card.dataset.discoveryId}/mine`,{method:'DELETE'});
                const result=await response.json(); if(!response.ok) throw new Error(result.message || 'Could not delete discovery.');
                dialog?.close(); card.remove(); window.dispatchEvent(new CustomEvent('saturnium:discovery-updated'));
            } catch(error) { if(messageTarget) messageTarget.textContent=error.message; else window.alert(error.message || 'Could not delete discovery.'); }
        }
    });
})();
