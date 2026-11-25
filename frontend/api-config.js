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
        settings: `${frontendBase}/settings/settings.html`,
        profile: `${frontendBase}/profile/profile.html`
    };
    window.saturniumFetch = (path, options = {}) => {
        const url = /^https?:\/\//i.test(path) ? path : `${apiOrigin}${path}`;
        return fetch(url, { ...options, credentials: 'include' });
    };
})();
