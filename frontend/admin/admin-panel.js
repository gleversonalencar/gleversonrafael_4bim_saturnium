document.addEventListener('DOMContentLoaded', loadAdminPanel);

async function loadAdminPanel() {
    const grid = document.getElementById('admin-option-grid');
    const message = document.getElementById('admin-permissions');
    try {
        const response = await window.saturniumFetch('/auth/me');
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.user || result.user.role !== 'admin') {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.universe);
            return;
        }

        const { user } = result;
        document.getElementById('admin-name').textContent = user.planet_name || user.unique_planetname;
        document.getElementById('admin-avatar').src = user.user_icon
            ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(user.user_icon)}.png`
            : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;

        const options = [
            { permission: 'canManagePlanets', title: 'Planets', description: 'Manage planet accounts and permissions.', href: window.SATURNIUM_FRONTEND_URLS.planets, icon:'icon-planets.png' },
            { permission: 'canManageDiscoveries', title: 'Discoveries', description: 'Review and manage shared discoveries.', href: window.SATURNIUM_FRONTEND_URLS.discoveries, icon:'icon-discoveries.png' },
            { permission: 'canManageProjects', title: 'Projects', description: 'Manage project records and ownership.', href: window.SATURNIUM_FRONTEND_URLS.projectAdmin, icon:'icon-projects.png' },
            { permission: 'canManageGalaxies', title: 'Galaxies', description: 'Manage galaxy communities and ownership.', href: window.SATURNIUM_FRONTEND_URLS.galaxyAdmin, icon:'icon-galaxies.png' }
        ];
        const available = options.filter(option => user[option.permission] && option.href);
        const names = available.map(option => option.title);
        message.textContent = names.length
            ? `Your current permissions let you manage ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`}.`
            : 'Your admin account does not have any management pages enabled right now.';
        grid.innerHTML = available.map(option => `
            <a class="admin-option" href="${option.href}">
                <span class="admin-option-visual"><img class="admin-option-icon" src="../../references/${option.icon}" alt=""></span>
                <span class="admin-option-label">${option.title}</span>
                <span class="admin-option-description">${option.description}</span>
            </a>`).join('');
        document.getElementById('admin-empty').hidden = available.length > 0;
    } catch (error) {
        message.textContent = 'Could not load your admin permissions. Please refresh the page.';
        document.getElementById('admin-empty').hidden = false;
        grid.replaceChildren();
    }
}
