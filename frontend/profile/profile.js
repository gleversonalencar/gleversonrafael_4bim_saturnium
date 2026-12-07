document.addEventListener('DOMContentLoaded', async () => {
    const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    window.addEventListener('saturnium:discovery-updated', () => location.reload());
    const params = new URLSearchParams(location.search);
    const profileName = params.get('planet');
    const grid = document.getElementById('profile-grid');
    try {
        const meResponse = await window.saturniumFetch('/auth/me');
        if (!meResponse.ok) { location.replace(window.SATURNIUM_FRONTEND_URLS.landing); return; }
        const me = (await meResponse.json()).user;
        const target = profileName || me.unique_planetname;
        const response = await window.saturniumFetch(`/profiles/${encodeURIComponent(target)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load this profile.');
        const planet = data.planet;
        document.title = `${planet.planet_name} · Saturnium`;
        document.getElementById('profile-name').textContent = planet.planet_name;
        document.getElementById('profile-unique-name').textContent = planet.unique_planetname;
        document.getElementById('profile-discovery-count').textContent = data.discoveries.length;
        document.getElementById('profile-follower-count').textContent = Number(planet.follower_count || 0).toLocaleString();
        document.getElementById('profile-following-count').textContent = Number(planet.following_count || 0).toLocaleString();
        const followButton=document.getElementById('profile-follow-button');
        followButton.hidden=target===me.unique_planetname;
        followButton.textContent=planet.is_following?'Unfollow':'Follow';
        let isFollowing=Boolean(planet.is_following);followButton.setAttribute('aria-pressed',String(isFollowing));followButton.onclick=async()=>{followButton.disabled=true;try{const r=await window.saturniumFetch(`/social/follows/${encodeURIComponent(target)}`,{method:'PUT'});const d=await r.json();if(!r.ok)throw new Error(d.message);isFollowing=Boolean(d.following);followButton.textContent=isFollowing?'Unfollow':'Follow';followButton.setAttribute('aria-pressed',String(isFollowing));const count=document.getElementById('profile-follower-count');count.textContent=Math.max(0,Number(count.textContent.replace(/\D/g,''))+(isFollowing?1:-1)).toLocaleString();}catch(e){alert(e.message)}finally{followButton.disabled=false}};
        const messageButton=document.getElementById('profile-message-button');messageButton.hidden=target===me.unique_planetname;messageButton.onclick=async()=>{try{const r=await window.saturniumFetch(`/social/conversations/${encodeURIComponent(target)}`,{method:'POST'}),d=await r.json();if(!r.ok)throw Error(d.message);location.href=`../social/social.html?conversation=${d.conversation_id}`}catch(e){alert(e.message)}};
        document.getElementById('profile-followers-stat').onclick=()=>showPlanetList(`/social/follows/${encodeURIComponent(target)}`,'Followers','followers');
        const icon = planet.user_icon ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(planet.user_icon)}.png` : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
        document.getElementById('profile-avatar').style.backgroundImage = `url("${icon}")`;
        const renderDiscoveries=()=>data.discoveries.length?data.discoveries.map(item => {
            const url = `${window.SATURNIUM_API_ORIGIN}/images/${item.img_id}.png`;
            const caption = String(item.caption || '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            return `<article class="profile-tile" tabindex="0" aria-label="View discovery by ${escapeHTML(planet.unique_planetname)}" data-discovery-id="${item.discovery_id}" data-caption="${caption}" data-image-url="${url}" data-owner="${Boolean(item.is_owner)}" data-author="${planet.unique_planetname}"><img src="${url}" alt="Discovery" loading="lazy">${item.is_owner ? `<button type="button" class="discovery-settings-trigger" aria-label="Discovery settings" data-edit-discovery="${item.discovery_id}">⚙</button>` : ''}</article>`;
        }).join(''):'<p class="profile-empty">No discoveries here yet.</p>';
        const renderGalaxies=()=>data.galaxies.length?data.galaxies.map(g=>`<a class="profile-tile profile-related-tile" href="../galaxies/view.html?id=${g.galaxy_id}" aria-label="View ${escapeHTML(g.name)}" title="${escapeHTML(g.name)}"><img src="${g.icon_id?`${window.SATURNIUM_API_ORIGIN}/images/galaxies/${encodeURIComponent(g.icon_id)}`:`${window.SATURNIUM_API_ORIGIN}/references/icon-galaxies.png`}" alt="${escapeHTML(g.name)}" loading="lazy" onerror="this.onerror=null;this.src='${window.SATURNIUM_API_ORIGIN}/references/icon-galaxies.png'"><span class="profile-tile-label">${escapeHTML(g.name)}</span></a>`).join(''):'<p class="profile-empty">No public galaxies to show.</p>';
        const renderProjects=()=>data.projects.length?data.projects.map(p=>`<a class="profile-tile profile-related-tile" href="../projects/project.html?id=${p.project_id}" aria-label="View ${escapeHTML(p.title)}" title="${escapeHTML(p.title)}"><img src="${p.icon_id?`${window.SATURNIUM_API_ORIGIN}/images/projects/${encodeURIComponent(p.icon_id)}`:`${window.SATURNIUM_API_ORIGIN}/references/icon-projects.png`}" alt="${escapeHTML(p.title)}" loading="lazy" onerror="this.onerror=null;this.src='${window.SATURNIUM_API_ORIGIN}/references/icon-projects.png'"><span class="profile-tile-label">${escapeHTML(p.title)}</span></a>`).join(''):'<p class="profile-empty">No projects to show.</p>';
        const renderStep=step=>{document.querySelectorAll('[data-profile-step]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.profileStep===step)));document.getElementById('profile-content-title').textContent=step[0].toUpperCase()+step.slice(1);grid.innerHTML=step==='discoveries'?renderDiscoveries():step==='galaxies'?renderGalaxies():renderProjects();};
        document.querySelectorAll('[data-profile-step]').forEach(button=>button.addEventListener('click',()=>renderStep(button.dataset.profileStep)));
        renderStep('discoveries');
    } catch (error) { grid.innerHTML=`<p class="profile-empty">${String(error.message || 'Could not load profile.').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</p>`; }

    async function showPlanetList(url,title,key){
        let back=document.querySelector('.social-list-backdrop');if(!back){back=document.createElement('div');back.className='social-list-backdrop entering';document.body.append(back);requestAnimationFrame(()=>back?.classList.remove('entering'));}if(back._closeTimer){clearTimeout(back._closeTimer);back._closeTimer=null;}back.classList.remove('closing');back.onclick=e=>{if(e.target===back||e.target.closest('[data-list-close]')){back.classList.add('closing');back._closeTimer=setTimeout(()=>back.remove(),200);}};
        back.innerHTML=`<section class="social-list-dialog"><header><button data-list-close aria-label="Close">×</button><strong>${title}</strong></header><div class="social-list-items">Loading…</div></section>`;
        try{const r=await window.saturniumFetch(url);const d=await r.json();if(!r.ok)throw new Error(d.message);const people=d[key]||[];back.querySelector('.social-list-items').innerHTML=people.map(p=>`<article><a href="profile.html?planet=${encodeURIComponent(p.unique_planetname)}"><img src="${p.user_icon?`${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(p.user_icon)}.png`:`${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`}" alt=""><span><strong>${escapeHTML(p.unique_planetname)}</strong><small>${escapeHTML(p.planet_name)}</small></span></a><button type="button" data-follow-planet="${escapeHTML(p.unique_planetname)}" ${p.is_following?'hidden':''}>Follow</button></article>`).join('')||`<p>No ${title.toLowerCase()} yet.</p>`;}catch(e){back.querySelector('.social-list-items').textContent=e.message}
    }
});
