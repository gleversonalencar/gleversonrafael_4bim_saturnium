(() => {
    const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let activeCard = null;
    const backdrop = document.createElement('div');
    backdrop.className = 'discovery-modal-backdrop';
    backdrop.id = 'discovery-comments-modal';
    backdrop.setAttribute('aria-hidden','true');
    backdrop.innerHTML = `<button class="discovery-modal-close" type="button" aria-label="Close">×</button><section class="discovery-modal" role="dialog" aria-modal="true" aria-label="Discovery details"><img class="discovery-modal-image" alt="Discovery"><div class="discovery-modal-panel"><header class="discovery-modal-head"></header><div class="discovery-comments" aria-live="polite"></div><div class="discovery-modal-actions"></div><time class="discovery-modal-date"></time><form class="discovery-comment-form"><input type="text" maxlength="2000" placeholder="Add a comment..." aria-label="Add a comment" required><button type="submit">Post</button></form><p class="discovery-interaction-message" role="status"></p></div></section>`;
    document.addEventListener('DOMContentLoaded', () => {
        document.body.append(backdrop);
        const comments = backdrop.querySelector('.discovery-comments');
        const form = backdrop.querySelector('form');
        const message = backdrop.querySelector('.discovery-interaction-message');
        const pendingCards = new Set();
        let hydrationTimer = null;
        const observer = new MutationObserver(records => {
            for (const record of records) for (const node of record.addedNodes) collectCards(node);
            scheduleHydration();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        document.querySelectorAll('.discovery-card[data-discovery-id],.profile-tile[data-discovery-id]').forEach(card => pendingCards.add(card));
        scheduleHydration();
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
            const incentive = event.target.closest('[data-incentive]');
            if (incentive) { event.preventDefault(); event.stopPropagation(); await toggleIncentive(incentive); return; }
            const incentiveList = event.target.closest('[data-incentive-list]');
            if (incentiveList) { event.preventDefault(); event.stopPropagation(); showPeopleList('discovery', incentiveList.dataset.discoveryId); return; }
            const commentsButton = event.target.closest('[data-open-comments]');
            if (commentsButton) { event.preventDefault(); event.stopPropagation(); activeCard=commentsButton.closest('[data-discovery-id]'); openDiscovery(activeCard); return; }
            const contribute=event.target.closest('[data-contribute]');if(contribute){event.preventDefault();event.stopPropagation();activeCard=contribute.closest('[data-discovery-id]');showContribution(activeCard);return;}
            const profileTile = event.target.closest('.profile-tile[data-discovery-id]');
            if (profileTile && !event.target.closest('button,a')) { activeCard=profileTile; openDiscovery(profileTile); return; }
            const anchor = event.target.closest('a');
            if (anchor) return;
            const card = event.target.closest('[data-discovery-id]');
            if (!card) return;
        });
        document.addEventListener('keydown', event => {
            if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.profile-tile[tabindex="0"]')) {
                event.preventDefault();
                activeCard=event.target;
                openDiscovery(event.target);
            }
        });
        async function openDiscovery(card) {
            if (!card) return;
            const image=card.dataset.imageUrl || card.querySelector('.discovery-image, img')?.src || '';
            const author=card.dataset.author || card.dataset.planetname || card.dataset.owner || '';
            backdrop.querySelector('.discovery-modal-image').src=image;
            backdrop.querySelector('.discovery-modal-head').innerHTML=`<img class="discovery-comment-avatar" src="${avatarFor(card.dataset.authorIcon)}" alt=""><div><a href="../profile/profile.html?planet=${encodeURIComponent(author)}">${escapeHTML(author)}</a><small>${escapeHTML(card.dataset.planetName||'')}</small></div>${card.dataset.owner==='true'?'':`<button class="discovery-follow-inline" type="button" data-follow-planet="${escapeHTML(author)}" ${card.dataset.following==='true'?'hidden':''}>Follow</button>`}`;
            backdrop.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
            const action=backdrop.querySelector('.discovery-modal-actions');
            const ownDiscovery=card.dataset.owner==='true';
            action.innerHTML=`<div class="discovery-modal-action-links"><button type="button" data-incentive data-discovery-id="${card.dataset.discoveryId}" aria-label="Give incentive" aria-pressed="${ownDiscovery||card.dataset.incentivized==='true'}" ${ownDiscovery?'disabled':''}><img src="${window.SATURNIUM_API_ORIGIN}/references/${ownDiscovery||card.dataset.incentivized==='true'?'icon-incentive':'icon-incentive-border'}.png" alt="Incentive"></button><button type="button" aria-label="Comments" disabled><img src="${window.SATURNIUM_API_ORIGIN}/references/icon-comments.png" alt="Comments"></button></div><button type="button" class="modal-incentive-count" data-incentive-list data-discovery-id="${card.dataset.discoveryId}">${card.dataset.incentiveCount||0} incentives</button>`;
            backdrop.querySelector('.discovery-modal-date').textContent=card.dataset.createdAt?new Date(card.dataset.createdAt).toLocaleDateString() : '';
            await loadComments();
        }
        async function toggleIncentive(button){
            if (button.disabled || button.closest('[data-discovery-id]')?.dataset.owner==='true') return;
            const id=button.dataset.discoveryId;button.classList.add('incentive-tap');setTimeout(()=>button.classList.remove('incentive-tap'),220);try { const r=await window.saturniumFetch(`/social/discoveries/${id}/incentive`,{method:'PUT'}); const d=await r.json(); if(!r.ok)throw new Error(d.message); document.querySelectorAll(`[data-discovery-id="${id}"]`).forEach(card=>{card.dataset.incentiveCount=d.count;card.dataset.incentivized=d.liked?'true':'false'; const count=card.querySelector('[data-incentive-list] .action-count');if(count)count.textContent=d.count;const icon=card.querySelector('[data-incentive] img');if(icon)icon.src=`${window.SATURNIUM_API_ORIGIN}/references/${d.liked?'icon-incentive':'icon-incentive-border'}.png`;}); const img=button.querySelector('img');if(img)img.src=`${window.SATURNIUM_API_ORIGIN}/references/${d.liked?'icon-incentive':'icon-incentive-border'}.png`;const modalCount=button.closest('.discovery-modal-actions')?.querySelector('.modal-incentive-count');if(modalCount)modalCount.textContent=`${d.count} incentives`; } catch(e){message.textContent=e.message;}
        }
        async function showPeopleList(kind,id){
            let listBackdrop=document.querySelector('.social-list-backdrop'); if(!listBackdrop){listBackdrop=document.createElement('div');listBackdrop.className='social-list-backdrop entering';document.body.append(listBackdrop);requestAnimationFrame(()=>listBackdrop?.classList.remove('entering'));}if(listBackdrop._closeTimer){clearTimeout(listBackdrop._closeTimer);listBackdrop._closeTimer=null;}listBackdrop.classList.remove('closing');listBackdrop.onclick=e=>{if(e.target===listBackdrop||e.target.closest('[data-list-close]')){listBackdrop.classList.add('closing');listBackdrop._closeTimer=setTimeout(()=>listBackdrop.remove(),200);}};
            listBackdrop.innerHTML='<section class="social-list-dialog"><header><button data-list-close aria-label="Close">×</button><strong>Incentives</strong></header><div class="social-list-items">Loading…</div></section>';
            try { const r=await window.saturniumFetch(`/discoveries/${id}/incentives`);const d=await r.json();if(!r.ok)throw new Error(d.message);const host=listBackdrop.querySelector('.social-list-items');host.innerHTML=d.incentives.map(person=>`<article><a href="../profile/profile.html?planet=${encodeURIComponent(person.unique_planetname)}"><img src="${avatarFor(person.user_icon)}" alt=""><span><strong>${escapeHTML(person.unique_planetname)}</strong><small>${escapeHTML(person.planet_name)}</small></span></a><button type="button" data-follow-planet="${escapeHTML(person.unique_planetname)}" ${person.is_following?'hidden':''}>Follow</button></article>`).join('');if(!d.incentives.length){host.classList.add('is-empty');host.innerHTML='<p>No incentives yet.</p>';}}catch(e){listBackdrop.querySelector('.social-list-items').textContent=e.message;}
        }
        document.addEventListener('click', async event=>{const follow=event.target.closest('[data-follow-planet]');if(!follow)return;event.preventDefault();event.stopPropagation();try{const r=await window.saturniumFetch(`/social/follows/${encodeURIComponent(follow.dataset.followPlanet)}`,{method:'PUT'});const d=await r.json();if(!r.ok)throw new Error(d.message);if(d.following){document.querySelectorAll(`[data-discovery-id]`).forEach(card=>{if(card.dataset.author===follow.dataset.followPlanet){card.dataset.following='true';card.querySelectorAll('[data-follow-planet]').forEach(button=>button.hidden=true);}});follow.hidden=true;}else{follow.hidden=false;follow.textContent='Follow';}}catch(e){message.textContent=e.message;}});
        function avatarFor(icon){return icon?`${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(icon)}.png`:`${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;}
        function collectCards(node){
            if(node.nodeType!==Node.ELEMENT_NODE)return;
            if(node.matches('.discovery-card[data-discovery-id],.profile-tile[data-discovery-id]')&&!node.dataset.interactionsLoaded)pendingCards.add(node);
            node.querySelectorAll?.('.discovery-card[data-discovery-id],.profile-tile[data-discovery-id]').forEach(card=>{if(!card.dataset.interactionsLoaded)pendingCards.add(card);});
        }
        function scheduleHydration(){
            if(!pendingCards.size||hydrationTimer)return;
            hydrationTimer=setTimeout(flushHydration,40);
        }
        async function flushHydration(){
            hydrationTimer=null;
            const cards=[...pendingCards].filter(card=>card.isConnected&&!card.dataset.interactionsLoaded);
            pendingCards.clear();
            for(let start=0;start<cards.length;start+=100){
                const batch=cards.slice(start,start+100);
                batch.forEach(card=>card.dataset.interactionsLoaded='true');
                try{
                    const ids=[...new Set(batch.map(card=>card.dataset.discoveryId))];
                    const response=await window.saturniumFetch(`/discoveries/interactions?ids=${encodeURIComponent(ids.join(','))}`);
                    const data=await response.json();if(!response.ok)throw new Error(data.message||'Could not load interactions.');
                    const byId=new Map((data.interactions||[]).map(item=>[String(item.discovery_id),item]));
                    batch.forEach(card=>{const item=byId.get(String(card.dataset.discoveryId));if(item)enhanceCard(card,item);});
                }catch{batch.forEach(card=>{delete card.dataset.interactionsLoaded;});}
            }
        }
        function enhanceCard(card,d){
            if(card.classList.contains('profile-tile')){card.dataset.author=card.dataset.author||new URLSearchParams(location.search).get('planet')||'';}
            const id=card.dataset.discoveryId; if(!id)return;
                const ownDiscovery=Boolean(d.is_owner);card.dataset.owner=String(ownDiscovery);card.dataset.author=d.planetname;card.dataset.planetName=d.planet_name||d.planetname;card.dataset.authorIcon=d.user_icon||'';card.dataset.createdAt=d.created_at;card.dataset.incentiveCount=d.incentive_count;card.dataset.incentivized=String(ownDiscovery||d.is_incentivized);card.dataset.commentCount=d.comment_count;card.dataset.following=d.is_following?'true':'false';card.dataset.associations=JSON.stringify({galaxies:d.galaxies||[],projects:d.projects||[]});
                const head=card.querySelector('.discovery-header');
                if(head&&!head.querySelector('[data-follow-planet]')){if(card.dataset.owner!=='true'&&!d.is_following){const follow=document.createElement('button');follow.type='button';follow.className='discovery-follow-inline';follow.dataset.followPlanet=d.planetname;follow.textContent='Follow';head.append(follow);}const stamp=document.createElement('small');stamp.className='discovery-posted-at';stamp.textContent=`· ${timeAgo(d.created_at)}`;head.querySelector('.discovery-planetname')?.after(stamp);}
                const row=document.createElement('div');row.className='discovery-action-row';row.innerHTML=`<button type="button" data-incentive data-discovery-id="${id}" aria-label="Give incentive" aria-pressed="${ownDiscovery||d.is_incentivized}" ${ownDiscovery?'disabled':''}><img src="${window.SATURNIUM_API_ORIGIN}/references/${ownDiscovery||d.is_incentivized?'icon-incentive':'icon-incentive-border'}.png" alt="Incentive"></button><button type="button" class="incentive-count-link" data-incentive-list data-discovery-id="${id}" aria-label="${d.incentive_count} incentives"><span class="action-count">${d.incentive_count}</span></button><button type="button" data-open-comments aria-label="Open comments"><img src="${window.SATURNIUM_API_ORIGIN}/references/icon-comments.png" alt="Comments"><span class="action-count">${d.comment_count}</span></button><button type="button" data-contribute aria-label="Contribute" ${ownDiscovery?'disabled aria-disabled="true"':''}><img src="${window.SATURNIUM_API_ORIGIN}/references/icon-contribute.png" alt="Contribute"></button>`;
                const caption=card.querySelector('.discovery-caption-container');if(caption){caption.insertAdjacentElement('beforebegin',row);caption.insertAdjacentHTML('afterend',`<div class="discovery-associations">${associationLinks(d)}</div>`);}else card.append(row);
        }
        function associationLinks(d){return [...(d.galaxies||[]).map(x=>`<a href="../galaxies/view.html?id=${encodeURIComponent(x.id)}">${escapeHTML(x.name)}</a>`),...(d.projects||[]).map(x=>`<a href="../projects/project.html?id=${encodeURIComponent(x.id)}">${escapeHTML(x.name)}</a>`)].join(' · ')}
        function associationsHTML(card){try{const a=JSON.parse(card.dataset.associations||'{}');return `<span class="discovery-associations">${associationLinks(a)}</span>`}catch{return ''}}
        async function showContribution(card){
            if (card?.dataset.owner==='true') return;
            let modal=document.querySelector('.contribute-modal');
            if(!modal){
                modal=document.createElement('div');modal.className='contribute-modal';
                modal.innerHTML='<form class="contribute-card"><button type="button" data-contribute-close class="contribute-close">×</button><h2>Contribute to this discovery</h2><div class="contributor-preview"><img data-contributor-avatar alt=""><strong data-contributor-name></strong></div><label>Amount (R$)<input name="amount" type="number" min="1" max="1000000" step="0.01" required></label><label>Message<textarea name="message" maxlength="500" placeholder="Write a message"></textarea></label><img class="contribute-qr" src="../../references/false-qr-code.png" alt="QR code"><button type="submit">Continue</button><button type="button" data-finish hidden>Finish payment</button><p class="contribute-status" aria-live="polite"></p></form>';
                document.body.append(modal);
                modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('[data-contribute-close]'))modal.classList.remove('open')});
                const form=modal.querySelector('form');
                form.onsubmit=e=>{e.preventDefault();form.dataset.amount=form.amount.value;form.dataset.message=form.message.value;form.querySelector('.contribute-qr').classList.add('visible');form.querySelector('[data-finish]').hidden=false;form.querySelector('button[type=submit]').hidden=true;};
                modal.querySelector('[data-finish]').onclick=async()=>{const amount=form.dataset.amount,message=form.dataset.message;try{const r=await window.saturniumFetch(`/social/discoveries/${activeCard.dataset.discoveryId}/contributions`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount,message})});const d=await r.json();if(!r.ok)throw Error(d.message);modal.classList.remove('open');form.reset();form.querySelector('.contribute-qr').classList.remove('visible');form.querySelector('[data-finish]').hidden=true;form.querySelector('button[type=submit]').hidden=false;}catch(err){form.querySelector('.contribute-status').textContent=err.message;}};
            }
            try{const r=await window.saturniumFetch('/auth/me'),d=await r.json();if(r.ok){const user=d.user||d;modal.querySelector('[data-contributor-name]').textContent=user.unique_planetname||user.planet_name||'';modal.querySelector('[data-contributor-avatar]').src=user.user_icon?`${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(user.user_icon)}.png`:`${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;}}catch{}
            modal.classList.add('open');
        }
        function timeAgo(value){const date=new Date(value),now=new Date();if(date.toDateString()===now.toDateString())return 'Today';const days=Math.floor((now-date)/86400000);return days<7?`${Math.max(1,days)}d`:`${Math.floor(days/7)}w`;}
        form.addEventListener('submit', async event => {
            event.preventDefault(); if (!activeCard) return;
            const textarea = form.querySelector('input'); const text = textarea.value.trim();
            if (!text) return;
            const button = form.querySelector('button'); button.disabled = true; message.textContent='';
            try {
                const response = await window.saturniumFetch(`/discoveries/${activeCard.dataset.discoveryId}/comments`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({comment_text:text})});
                const result = await response.json(); if(!response.ok) throw new Error(result.message || 'Could not add comment.');
                textarea.value=''; await loadComments(); const refreshed=await window.saturniumFetch(`/discoveries/${activeCard.dataset.discoveryId}/interactions`);if(refreshed.ok){const state=await refreshed.json();activeCard.dataset.commentCount=state.comment_count;const counter=activeCard.querySelector('[data-open-comments] .action-count');if(counter)counter.textContent=state.comment_count;}
            } catch(error) { message.textContent=error.message; } finally { button.disabled=false; }
        });
        async function loadComments(){
            comments.innerHTML='<p class="discovery-comment">Loading comments…</p>'; message.textContent='';
            try { const response=await window.saturniumFetch(`/discoveries/${activeCard.dataset.discoveryId}/comments`); const data=await response.json(); if(!response.ok) throw new Error(data.message); const author=activeCard.dataset.author||'',caption=activeCard.dataset.caption||''; const owner=`<article class="discovery-comment-row"><img class="discovery-comment-avatar" src="${avatarFor(activeCard.dataset.authorIcon)}" alt=""><p><a href="../profile/profile.html?planet=${encodeURIComponent(author)}"><strong>${escapeHTML(author)}</strong></a> ${escapeHTML(caption)} ${associationsHTML(activeCard)}</p></article>`; comments.innerHTML=owner+(data.comments.length?data.comments.map(c=>`<article class="discovery-comment-row"><img class="discovery-comment-avatar" src="${avatarFor(c.user_icon)}" alt=""><p><a href="../profile/profile.html?planet=${encodeURIComponent(c.planetname)}"><strong>${escapeHTML(c.planetname)}</strong></a> ${escapeHTML(c.comment_text)}<small>${timeAgo(c.created_at)}</small></p></article>`).join(''):''); }
            catch(error){comments.innerHTML=`<p class="discovery-comment">${escapeHTML(error.message || 'Could not load comments.')}</p>`;}
        }
        function showPopover(button){
            document.querySelectorAll('.discovery-settings-popover').forEach(el=>el.remove());
            const card=button.closest('[data-discovery-id]'); const pop=document.createElement('div'); pop.className='discovery-settings-popover'; pop.innerHTML='<button type="button" data-edit-action>Edit discovery</button><button type="button" data-delete-action>Delete discovery</button>'; card.append(pop);
            setTimeout(()=>document.addEventListener('click',function dismiss(e){if(!pop.contains(e.target)&&e.target!==button){pop.remove();document.removeEventListener('click',dismiss);}}, {once:true}),0);
        }
        async function openEditor(card){
            document.querySelector('.discovery-settings-popover')?.remove();
            let discoveryData;
            try {
                const response = await window.saturniumFetch(`/discoveries/${card.dataset.discoveryId}`);
                discoveryData = await response.json();
                if (!response.ok) throw new Error(discoveryData.message || 'Could not load discovery.');
            } catch (error) { window.alert(error.message || 'Could not load this discovery.'); return; }
            const dialog=document.createElement('dialog'); dialog.className='discovery-edit-dialog';
            dialog.innerHTML=`<h2>Edit discovery</h2><p class="discovery-edit-intro">Update the photo, caption, or project and galaxy links for this discovery.</p><label class="discovery-edit-field">Discovery image<span class="discovery-edit-image-help">Click the image or drag a new photo onto it to change the discovery image.</span><img src="${escapeHTML(card.dataset.imageUrl)}" alt="Current discovery image"><input type="file" accept="image/*" hidden></label><label class="discovery-edit-field">Caption<textarea maxlength="2200" aria-label="Caption" wrap="soft" style="text-align:left!important">${escapeHTML(card.dataset.caption)}</textarea></label><label class="discovery-edit-field">Projects<div class="project-picker" id="edit-discovery-project-picker"></div></label><label class="discovery-edit-field">Galaxies<div class="galaxy-picker" id="edit-discovery-galaxy-picker"></div></label><p class="discovery-interaction-message" role="status"></p><div class="discovery-edit-actions"><button type="button" class="discovery-delete-button">Delete discovery</button><button type="button" class="discovery-edit-cancel">Cancel</button><button class="discovery-edit-save" type="button">Save changes</button></div>`;
            document.body.append(dialog); dialog.showModal(); dialog.querySelector('.discovery-edit-cancel').onclick=()=>dialog.close();
            const projectPicker=await window.bindProjectPicker(dialog.querySelector('#edit-discovery-project-picker'),discoveryData.project_ids || []);
            const galaxyPicker=await window.bindGalaxyPicker(dialog.querySelector('#edit-discovery-galaxy-picker'),discoveryData.galaxy_selections || []);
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
                const input=dialog.querySelector('input[type="file"]'); const text=dialog.querySelector('textarea').value; const msg=dialog.querySelector('.discovery-interaction-message'); const fd=new FormData(); fd.append('caption',text); fd.append('project_ids',projectPicker.getSelectedIds().join(',')); fd.append('galaxy_selections',JSON.stringify(galaxyPicker.getSelections())); if(input.files[0]) fd.append('image',input.files[0]);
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
