document.addEventListener('DOMContentLoaded', async () => {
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
        const icon = planet.user_icon ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(planet.user_icon)}.png` : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
        document.getElementById('profile-avatar').style.backgroundImage = `url("${icon}")`;
        if (!data.discoveries.length) { grid.innerHTML='<p class="profile-empty">No discoveries here yet.</p>'; return; }
        grid.innerHTML = data.discoveries.map(item => {
            const url = `${window.SATURNIUM_API_ORIGIN}/images/${item.img_id}.png`;
            const caption = String(item.caption || '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            return `<article class="profile-tile" data-discovery-id="${item.discovery_id}" data-caption="${caption}" data-image-url="${url}" data-owner="${Boolean(item.is_owner)}" data-author="${planet.unique_planetname}"><img src="${url}" alt="Discovery" loading="lazy">${item.is_owner ? `<button type="button" class="discovery-settings-trigger" aria-label="Discovery settings" data-edit-discovery="${item.discovery_id}">⚙</button>` : ''}</article>`;
        }).join('');
    } catch (error) { grid.innerHTML=`<p class="profile-empty">${String(error.message || 'Could not load profile.').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</p>`; }
});
