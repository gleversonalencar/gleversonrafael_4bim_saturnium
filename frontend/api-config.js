(() => {
    const hostname = window.location.hostname || 'localhost';
    const isApiOrigin = window.location.port === '3001';
    const apiOrigin = isApiOrigin
        ? window.location.origin
        : `${window.location.protocol}//${hostname}:3001`;

    const frontendMarker = '/frontend/';
    const markerIndex = window.location.pathname.indexOf(frontendMarker);
    const frontendBase = markerIndex >= 0
        ? `${window.location.pathname.slice(0, markerIndex)}/frontend`
        : '';

    window.SATURNIUM_API_ORIGIN = apiOrigin;
    window.SATURNIUM_FRONTEND_URLS = {
        login: `${frontendBase}/login/login.html`,
        landing: `${frontendBase}/landing/landing.html`,
        signup: `${frontendBase}/signup/signup.html`,
        universe: `${frontendBase}/universe/universe.html`,
        projects: `${frontendBase}/projects/projects.html`,
        myProjects: `${frontendBase}/projects/my-projects.html`,
        galaxies: `${frontendBase}/galaxies/my-galaxies.html`,
        myGalaxies: `${frontendBase}/galaxies/my-galaxies.html`,
        allGalaxies: `${frontendBase}/galaxies/browse.html`,
        galaxyAdmin: `${frontendBase}/galaxies/admin.html`,
        projectAdmin: `${frontendBase}/projects/admin.html`,
        adminPanel: `${frontendBase}/admin/panel.html`,
        discoveries: `${frontendBase}/discovery/discovery.html`,
        planets: `${frontendBase}/planet/planet.html`,
        settings: `${frontendBase}/settings/settings.html`,
        profile: `${frontendBase}/profile/profile.html`
    };
    window.saturniumFetch = (path, options = {}) => {
        const url = /^https?:\/\//i.test(path) ? path : `${apiOrigin}${path}`;
        return fetch(url, { ...options, credentials: 'include' }).catch(error => {
            const unavailable = new Error(`Saturnium API is unreachable at ${apiOrigin}. Start the backend with "npm start" from the project root, then reload this page.`);
            unavailable.name = 'SaturniumConnectionError';
            unavailable.cause = error;
            throw unavailable;
        });
    };
})();
