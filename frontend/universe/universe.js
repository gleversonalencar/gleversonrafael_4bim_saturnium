document.addEventListener("DOMContentLoaded", () => {

    const API_DISCOVERIES_URL = "/discoveries";
    const DEFAULT_PLANET_ICON_URL =
        `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    const DEFAULT_DISCOVERY_IMAGE_URL =
        `${window.SATURNIUM_API_ORIGIN}/images/default-avatar.jpg`;

    const discoveriesFeed = document.getElementById("discoveriesFeed");

    init();

    async function init() {
        await fetchAndRenderDiscoveries();
    }

    window.addEventListener('saturnium:discovery-shared', fetchAndRenderDiscoveries);
    window.addEventListener('saturnium:discovery-updated', fetchAndRenderDiscoveries);

    async function fetchAndRenderDiscoveries() {
        try {
            const response = await window.saturniumFetch(API_DISCOVERIES_URL);

            if (!response.ok) {
                throw new Error("Failed to load discoveries");
            }

            const discoveries = await response.json();

            renderDiscoveries(discoveries);

        } catch (error) {

            console.error(error);

            if (discoveriesFeed) {
                discoveriesFeed.innerHTML = `
                    <p class="feed-message">
                        Failed to load feed. Please try again later.
                    </p>
                `;
            }
        }
    }

    function renderDiscoveries(discoveries) {

        if (!discoveriesFeed) {
            return;
        }

        if (!discoveries || discoveries.length === 0) {

            discoveriesFeed.innerHTML = `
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

                        <img role="button" tabindex="0" aria-label="View comments"
                            src="${imageUrl}"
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

        discoveriesFeed.innerHTML = feedHTML;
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
