document.addEventListener("DOMContentLoaded", () => {

    const API_DISCOVERIES_URL = "/discoveries";
    const DEFAULT_PLANET_ICON_URL =
        `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    const DEFAULT_DISCOVERY_IMAGE_URL =
        `${window.SATURNIUM_API_ORIGIN}/images/default-avatar.jpg`;

    const discoveriesFeed = document.getElementById("discoveriesFeed");
    let discoveryOffset = 0, discoveryLoading = false, discoveryHasMore = true;
    const savedCycle = Number(localStorage.getItem('saturnium-feed-cycle') || '0');
    const discoveryCycle = Number.isInteger(savedCycle) ? ((savedCycle % 4) + 4) % 4 : 0;
    localStorage.setItem('saturnium-feed-cycle', String((discoveryCycle + 1) % 4));
    const randomFeedSeed = `${Date.now()}-${Math.random()}`;
    const discoverySentinel = document.createElement('div');
    discoverySentinel.className = 'universe-feed-sentinel';
    const discoveryObserver = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) fetchAndRenderDiscoveries(false); }, { rootMargin: '420px' });

    init();

    async function init() {
        await fetchAndRenderDiscoveries();
    }

    window.addEventListener('saturnium:discovery-shared', fetchAndRenderDiscoveries);
    window.addEventListener('saturnium:discovery-updated', fetchAndRenderDiscoveries);

    async function fetchAndRenderDiscoveries(reset = true) {
        if (discoveryLoading || (!reset && !discoveryHasMore)) return;
        if (reset) { discoveryOffset = 0; discoveryHasMore = true; discoveryObserver.disconnect(); discoveriesFeed.replaceChildren(); }
        discoveryLoading = true;
        try {
            const response = await window.saturniumFetch(`${API_DISCOVERIES_URL}?limit=10&offset=${discoveryOffset}`);

            if (!response.ok) {
                throw new Error("Failed to load discoveries");
            }

            const discoveries = await response.json();
            renderDiscoveries(orderDiscoveries(discoveries), discoveryOffset > 0);
            discoveryOffset += discoveries.length;
            discoveryHasMore = discoveries.length === 10;
            if (discoveryHasMore) { discoveriesFeed.append(discoverySentinel); discoveryObserver.observe(discoverySentinel); }

        } catch (error) {

            if (discoveriesFeed) {
                discoveriesFeed.innerHTML = `
                    <p class="feed-message">
                        ${error?.name === 'SaturniumConnectionError' ? 'Saturnium is not reachable. Start the backend with npm start, then reload this page.' : 'Failed to load feed. Please try again later.'}
                    </p>
                `;
            }
            console.error(error);
        } finally { discoveryLoading = false; }
    }

    function orderDiscoveries(items) {
        const rows = [...items];
        const score = item => discoveryCycle === 0
            ? (item.is_following ? 1000000 : 0) + Number(item.incentive_reach_score || 0)
            : discoveryCycle === 1 ? (item.is_following ? 1000000 : 0) + Number(item.incentive_count || 0)
            : (item.is_following ? 1000000 : 0) + Number(item.follower_count || 0);
        if (discoveryCycle === 3) return rows.sort((a,b) => stableRandomKey(a.discovery_id)-stableRandomKey(b.discovery_id));
        return rows.sort((a,b) => score(b)-score(a) || Number(b.discovery_id)-Number(a.discovery_id));
    }

    function stableRandomKey(id) {
        let hash = 2166136261;
        for (const char of `${randomFeedSeed}:${id}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
        return hash >>> 0;
    }

    function renderDiscoveries(discoveries, append = false) {

        if (!discoveriesFeed) {
            return;
        }

        if (!discoveries || discoveries.length === 0) {

            if (!append) discoveriesFeed.innerHTML = `
                <p class="feed-message">
                    No discoveries available right now.
                </p>
            `;

            return;
        }

        let feedHTML = "";

        for (const discovery of discoveries) {

            const planetname = escapeHTML(
                discovery.planetname || "anonymous"
            );

            const caption = escapeHTML(
                discovery.caption || ""
            );

            const imageUrl =
                `${window.SATURNIUM_API_ORIGIN}/images/${discovery.img_id}.png`;
            const avatarUrl = discovery.user_icon
                ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(discovery.user_icon)}.png`
                : DEFAULT_PLANET_ICON_URL;
            const displayName = escapeHTML(discovery.planet_name || planetname);
            const ownerControl = discovery.is_owner ? `<button class="discovery-settings-trigger" type="button" aria-label="Discovery settings" data-edit-discovery="${discovery.discovery_id}">⚙</button>` : '';

            feedHTML += `
                <article class="discovery-card" data-discovery-id="${discovery.discovery_id}" data-caption="${caption}" data-image-url="${imageUrl}" data-owner="${Boolean(discovery.is_owner)}" data-author="${planetname}">

                    <header class="discovery-header">

                        <img
                            src="${avatarUrl}"
                            alt="${displayName}'s avatar"
                            class="discovery-avatar"
                            onerror="this.onerror=null;this.src='${DEFAULT_PLANET_ICON_URL}'"
                        >

                        <a class="discovery-planetname" href="../profile/profile.html?planet=${encodeURIComponent(discovery.planetname || '')}">
                            ${planetname}
                        </a>
                        ${ownerControl}

                    </header>

                    <div class="discovery-image-container">

                        <img
                            src="${imageUrl}"
                            loading="lazy"
                            decoding="async"
                            alt="Discovery image"
                            class="discovery-image"
                            onerror="
                                this.onerror = null;
                                this.src = '${DEFAULT_DISCOVERY_IMAGE_URL}';
                            "
                        >

                    </div>

                    <div class="discovery-caption-container">

                        <a class="discovery-caption-planetname" href="../profile/profile.html?planet=${encodeURIComponent(discovery.planetname || '')}">
                            ${planetname}
                        </a>

                        <span class="discovery-caption-text">
                            ${caption}
                        </span>

                    </div>

                </article>
            `;
        }

        if (append) discoveriesFeed.insertAdjacentHTML('beforeend', feedHTML);
        else discoveriesFeed.innerHTML = feedHTML;
    }

    function escapeHTML(str) {

        return String(str).replace(
            /[&<>'"]/g,
            tag => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                "'": "&#39;",
                '"': "&quot;"
            }[tag] || tag)
        );
    }
});
