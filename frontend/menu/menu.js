document.addEventListener('DOMContentLoaded', async () => {
    try {
        const menuResponse = await fetch('../menu/menu.html');
        if (!menuResponse.ok) throw new Error('Could not load menu component.');

        document.body.insertAdjacentHTML('afterbegin', await menuResponse.text());
        document.body.classList.add('has-sidebar');

        const sidebarToggle = document.getElementById('sidebar-toggle');
        const setSidebarCollapsed = collapsed => {
            document.body.classList.toggle('sidebar-collapsed', collapsed);
            sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
            sidebarToggle.setAttribute('aria-label', collapsed ? 'Maximize menu' : 'Minimize menu');
            sidebarToggle.title = collapsed ? 'Maximize' : 'Minimize';
            document.getElementById('sidebar-toggle-text').textContent = collapsed ? 'Maximize' : 'Minimize';
            sidebarToggle.querySelector('.nav-toggle-glyph').textContent = collapsed ? '›' : '‹';
        };
        setSidebarCollapsed(localStorage.getItem('saturnium-sidebar-collapsed') === 'true');
        sidebarToggle.addEventListener('click', () => {
            const collapsed = !document.body.classList.contains('sidebar-collapsed');
            localStorage.setItem('saturnium-sidebar-collapsed', String(collapsed));
            setSidebarCollapsed(collapsed);
        });

        const currentPath = window.location.pathname.split('/').pop();
        const navUniverse = document.getElementById('nav-universe');
        const navDiscoveries = document.getElementById('nav-discoveries');
        const navPlanets = document.getElementById('nav-planets');
        const navProjects = document.getElementById('nav-projects');
        const navMyProjects = document.getElementById('nav-my-projects');
        const navAllGalaxies = document.getElementById('nav-all-galaxies');
        const navMyGalaxies = document.getElementById('nav-my-galaxies');
        const navManageProjects = document.getElementById('nav-manage-projects');
        const navAdmin = document.getElementById('nav-admin');
        const adminMenuItem = document.getElementById('admin-menu-item');
        const adminSubmenu = document.getElementById('admin-submenu');
        const adminMenuToggle = document.getElementById('admin-menu-toggle');
        const settingsButton = document.getElementById('settings-button');
        const pathname = window.location.pathname;
        const isProjectsAdminPage = pathname.endsWith('/projects/admin.html');
        const isGalaxiesAdminPage = pathname.endsWith('/galaxies/admin.html');
        const isDiscoveryAdminPage = pathname.endsWith('/discovery/discovery.html');
        const isPlanetAdminPage = pathname.endsWith('/planet/planet.html');
        const isAdminSubpage = isProjectsAdminPage || isDiscoveryAdminPage || isPlanetAdminPage || isGalaxiesAdminPage;

        const setAdminMenuOpen = expanded => {
            adminMenuItem.classList.toggle('admin-menu-open', expanded);
            adminMenuToggle.setAttribute('aria-expanded', String(expanded));
            adminMenuToggle.setAttribute('aria-label', expanded ? 'Hide admin pages' : 'Show admin pages');
            adminMenuToggle.title = expanded ? 'Hide admin pages' : 'Show admin pages';
            adminSubmenu.setAttribute('aria-hidden', String(!expanded));
            adminSubmenu.inert = !expanded;
        };
        adminMenuToggle.addEventListener('click', event => {
            event.stopPropagation();
            setAdminMenuOpen(adminMenuToggle.getAttribute('aria-expanded') !== 'true');
        });

        const planetResponse = await window.saturniumFetch('/auth/me');
        if (!planetResponse.ok) {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.landing);
            return;
        }

        const { user: planet } = await planetResponse.json();
        if (currentPath === 'panel.html' && planet.role !== 'admin') {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.universe);
            return;
        }
        if ((isDiscoveryAdminPage && !planet.canManageDiscoveries) ||
            (isPlanetAdminPage && !planet.canManagePlanets) ||
            (isProjectsAdminPage && !planet.canManageProjects) ||
            (isGalaxiesAdminPage && !planet.canManageGalaxies)) {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.universe);
            return;
        }
        adminMenuItem.hidden = planet.role !== 'admin';
        document.getElementById('nav-manage-projects-item').hidden = !planet.canManageProjects;
        document.getElementById('nav-discoveries-item').hidden = !planet.canManageDiscoveries;
        document.getElementById('nav-planets-item').hidden = !planet.canManagePlanets;
        document.getElementById('nav-manage-galaxies-item').hidden = !planet.canManageGalaxies;
        setAdminMenuOpen(isAdminSubpage);
        document.getElementById('nav-my-projects-item').hidden = false;

        if (currentPath === 'discovery.html') navDiscoveries?.classList.add('active');
        else if (currentPath === 'planet.html') navPlanets?.classList.add('active');
        else if (isProjectsAdminPage) navManageProjects?.classList.add('active');
        else if (isGalaxiesAdminPage) document.getElementById('nav-manage-galaxies')?.classList.add('active');
        else if (currentPath === 'panel.html') navAdmin?.classList.add('active');
        else if (currentPath === 'settings.html') settingsButton?.classList.add('active');
        else if (currentPath === 'my-projects.html') navMyProjects?.classList.add('active');
        else if (currentPath === 'travel.html') document.getElementById('nav-travel')?.classList.add('active');
        else if (currentPath === 'social.html') document.getElementById('nav-communications')?.classList.add('active');
        else if (currentPath === 'browse.html' || currentPath === 'view.html' || currentPath === 'system.html') navAllGalaxies?.classList.add('active');
        else if (currentPath === 'my-galaxies.html') navMyGalaxies?.classList.add('active');
        else if (currentPath === 'projects.html' || currentPath === 'project.html') navProjects?.classList.add('active');
        else navUniverse?.classList.add('active');

        document.getElementById('account-name').textContent = planet.planet_name;
        document.getElementById('account-planetname').textContent = planet.unique_planetname;
        document.getElementById('account-profile-link').href = `${window.SATURNIUM_FRONTEND_URLS.profile}?planet=${encodeURIComponent(planet.unique_planetname)}`;
        document.getElementById('account-role').textContent = planet.role === 'admin' ? 'Admin' : 'Regular planet';

        setAvatarBackground(document.getElementById('account-avatar'), planet.user_icon);
        await ensureProjectPicker();
        await ensureGalaxyPicker();
        await bindSharePopup(planet);
        bindNotificationsExtension();
        window.addEventListener('saturnium:profile-updated', event => {
            const updatedPlanet = event.detail?.user;
            if (!updatedPlanet) return;
            Object.assign(planet, updatedPlanet);
            document.getElementById('account-name').textContent = updatedPlanet.planet_name;
            document.getElementById('account-planetname').textContent = updatedPlanet.unique_planetname;
            document.getElementById('account-profile-link').href = `${window.SATURNIUM_FRONTEND_URLS.profile}?planet=${encodeURIComponent(updatedPlanet.unique_planetname)}`;
            setAvatarBackground(document.getElementById('account-avatar'), updatedPlanet.user_icon);
        });
    } catch (error) {
        console.error('Error loading navigation menu:', error);
    }
});

function bindNotificationsExtension(){
    const trigger=document.getElementById('notifications-menu-trigger'),panel=document.getElementById('notifications-extension'),close=document.getElementById('notifications-extension-close'),list=document.getElementById('notifications-extension-list');
    if(!trigger||!panel)return;
    let notifications=[],filter='all';
    const show=open=>{panel.classList.toggle('open',open);panel.setAttribute('aria-hidden',String(!open));trigger.setAttribute('aria-expanded',String(open));if(open)load();};
    trigger.addEventListener('click',()=>show(!panel.classList.contains('open')));close.addEventListener('click',()=>show(false));
    panel.querySelectorAll('[data-notification-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.notificationFilter;panel.querySelectorAll('[data-notification-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render();}));
    list.addEventListener('click',async event=>{
        const button=event.target.closest('[data-notification-remove]');if(!button)return;
        const row=button.closest('.notification-extension-row');if(!row)return;
        button.disabled=true;
        try{
            const response=await window.saturniumFetch(`/social/notifications/${encodeURIComponent(row.dataset.notificationId)}`,{method:'DELETE'});
            const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.message||'Could not remove notification.');
            notifications=notifications.filter(item=>String(item.notification_id)!==row.dataset.notificationId);
            const unread=notifications.filter(item=>!item.read_at).length;document.getElementById('menu-unread-count').textContent=unread?`(${unread})`:'';
            render();
        }catch(error){button.disabled=false;button.title=error.message;}
    });
    async function load(markRead=true){list.textContent='Loading…';try{const r=await window.saturniumFetch('/social/notifications');const d=await r.json();if(!r.ok)throw new Error(d.message);notifications=d.notifications||[];const unread=notifications.filter(n=>!n.read_at).length;document.getElementById('menu-unread-count').textContent=unread?`(${unread})`:'';render();if(markRead){await window.saturniumFetch('/social/notifications/read',{method:'PUT'});notifications=notifications.map(n=>({...n,read_at:n.read_at||new Date().toISOString()}));document.getElementById('menu-unread-count').textContent='';render();}}catch(e){list.textContent=e.name==='SaturniumConnectionError'?'Notifications are unavailable. Start the Saturnium backend and reload.':'No notifications were found.';}}
    function render(){const rows=notifications.filter(n=>['discovery_post','project_post','contribution'].includes(n.notification_type)&&(filter==='all'||n.notification_type==='contribution'||n.actor_is_followed));const grouped=new Map();for(const n of rows){const date=new Date(n.created_at),days=(Date.now()-date.getTime())/86400000,label=days<1?'Today':days<7?'This week':days<31?'This month':'Earlier';if(!grouped.has(label))grouped.set(label,[]);grouped.get(label).push(n);}list.innerHTML=[...grouped].map(([label,items])=>`<h3 class="notification-period-heading">${label}</h3>${items.map(n=>{const actor=String(n.actor_id||''),type=n.notification_type,contribution=type==='contribution';const href=contribution||type==='discovery_post'?`../universe/universe.html?discovery=${n.discovery_id||''}`:`../projects/project.html?id=${n.project_id}`;const avatar=contribution?`${window.SATURNIUM_API_ORIGIN}/references/saturnium-icon.png`:n.user_icon?`${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(n.user_icon)}.png`:`${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;let message;if(contribution){const amount=`R$ ${Number(n.contribution_amount||0).toFixed(2).replace('.',',')}`,discovery=`“${n.discovery_caption||'your discovery'}”`;message=n.recipient_id===actor?`Your payment of ${amount} was finalized for ${discovery}.`:`${amount} was contributed to ${discovery} by @${actor}${n.contribution_message?`: “${n.contribution_message}”`:'.'}`;}else message=`@${actor} ${type==='project_post'?'posted a project':'posted a discovery'}`;return `<article class="notification-extension-row ${n.read_at?'':'unread'}" data-notification-id="${n.notification_id}"><a href="${href}"><img src="${avatar}" alt="${contribution?'Saturnium':''}"><span><strong>${contribution?'Saturnium':'@'+actor}</strong> ${message}<small>${new Date(n.created_at).toLocaleString()}</small></span></a><button type="button" class="notification-remove" data-notification-remove aria-label="Remove notification" title="Remove notification">×</button></article>`;}).join('')}`).join('')||'<p class="notification-empty">No notifications were found.</p>';}
    load(false);
}

async function ensureProjectPicker() {
    if (window.bindProjectPicker) return;
    const menuUrl = new URL('../menu/menu.html', window.location.href);
    const scriptUrl = new URL('../project-picker.js', menuUrl);
    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = scriptUrl.href;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load project selection.'));
        document.head.appendChild(script);
    });
}

async function ensureGalaxyPicker() {
    if (window.bindGalaxyPicker) return;
    const menuUrl = new URL('../menu/menu.html', window.location.href);
    const scriptUrl = new URL('../galaxy-picker.js', menuUrl);
    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = scriptUrl.href;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load galaxy selection.'));
        document.head.appendChild(script);
    });
}

function setAvatarBackground(element, icon) {
    if (!element) return;
    const iconUrl = icon
        ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(icon)}.png`
        : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    element.style.backgroundImage = `url("${iconUrl}")`;
}

async function bindSharePopup(planet) {
    const modal = document.getElementById('share-discovery-modal');
    const openButton = document.getElementById('share-discovery-button');
    const closeButton = document.getElementById('share-close-button');
    const cancelButton = document.getElementById('share-cancel-button');
    const doneButton = document.getElementById('share-done-button');
    const selectButton = document.getElementById('share-select-button');
    const fileInput = document.getElementById('share-image-input');
    const dropzone = document.getElementById('share-dropzone');
    const preview = document.getElementById('share-image-preview');
    const captionInput = document.getElementById('share-caption-input');
    captionInput.style.setProperty('text-align', 'left', 'important');
    captionInput.style.setProperty('direction', 'ltr', 'important');
    const captionCount = document.getElementById('share-caption-count');
    const submitButton = document.getElementById('share-submit-button');
    const selectMessage = document.getElementById('share-select-message');
    const captionMessage = document.getElementById('share-caption-message');
    const projectPicker = await window.bindProjectPicker(document.getElementById('share-project-picker'));
    const galaxyPicker = await window.bindGalaxyPicker(document.getElementById('share-galaxy-picker'));
    let selectedImage = null;
    let previewUrl = null;
    let busy = false;

    const isOpen = () => modal.getAttribute('aria-hidden') === 'false';
    const setStep = step => {
        document.querySelectorAll('#share-discovery-modal .share-step').forEach(section => {
            section.hidden = section.id !== `share-${step}-step`;
        });
        document.getElementById('share-dialog-title').textContent =
            step === 'done' ? 'Discovery shared' : 'Create a discovery';
        closeButton.hidden = step !== 'select';
    };
    const reset = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        selectedImage = null;
        fileInput.value = '';
        captionInput.value = '';
        projectPicker.clear();
        galaxyPicker.clear();
        captionCount.textContent = '0/2,200';
        selectMessage.textContent = '';
        captionMessage.textContent = '';
        submitButton.disabled = false;
        submitButton.textContent = 'Share';
        setStep('select');
    };
    const close = () => {
        if (busy) return;
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        reset();
        openButton.focus();
    };

    openButton.addEventListener('click', () => {
        reset();
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        closeButton.focus();
    });
    closeButton.addEventListener('click', close);
    cancelButton.addEventListener('click', close);
    doneButton.addEventListener('click', close);
    selectButton.addEventListener('click', event => {
        event.stopPropagation();
        fileInput.click();
    });
    dropzone.addEventListener('click', event => {
        if (event.target !== selectButton) fileInput.click();
    });
    dropzone.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            fileInput.click();
        }
    });
    fileInput.addEventListener('change', () => setSelectedImage(fileInput.files[0]));
    dropzone.addEventListener('dragover', event => {
        event.preventDefault();
        dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', event => {
        if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', event => {
        event.preventDefault();
        dropzone.classList.remove('drag-over');
        setSelectedImage(event.dataTransfer.files[0]);
    });
    captionInput.addEventListener('input', () => {
        captionCount.textContent = `${captionInput.value.length.toLocaleString()}/2,200`;
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isOpen()) close();
    });

    function setSelectedImage(file) {
        selectMessage.textContent = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            selectMessage.textContent = 'Choose an image file to share.';
            fileInput.value = '';
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            selectMessage.textContent = 'Choose an image smaller than 5 MB.';
            fileInput.value = '';
            return;
        }

        selectedImage = file;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        document.getElementById('share-author-name').textContent = planet.unique_planetname;
        setAvatarBackground(document.getElementById('share-author-avatar'), planet.user_icon);
        setStep('caption');
        captionInput.focus();
    }

    submitButton.addEventListener('click', async () => {
        if (!selectedImage || busy) return;
        busy = true;
        submitButton.disabled = true;
        submitButton.textContent = 'Sharing…';
        captionMessage.textContent = '';

        const formData = new FormData();
        formData.append('image', selectedImage);
        formData.append('caption', captionInput.value.trim());
        formData.append('project_ids', projectPicker.getSelectedIds().join(','));
        formData.append('galaxy_selections', JSON.stringify(galaxyPicker.getSelections()));

        try {
            const response = await window.saturniumFetch('/discoveries/share', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not share this discovery.');
            setStep('done');
            window.dispatchEvent(new CustomEvent('saturnium:discovery-shared'));
        } catch (error) {
            captionMessage.textContent = error.message || 'Could not share this discovery.';
            submitButton.disabled = false;
            submitButton.textContent = 'Share';
        } finally {
            busy = false;
        }
    });
}
