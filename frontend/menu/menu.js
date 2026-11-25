document.addEventListener('DOMContentLoaded', async () => {
    try {
        const menuResponse = await fetch('../menu/menu.html');
        if (!menuResponse.ok) throw new Error('Could not load menu component.');

        document.body.insertAdjacentHTML('afterbegin', await menuResponse.text());
        document.body.classList.add('has-sidebar');

        const currentPath = window.location.pathname.split('/').pop();
        const navUniverse = document.getElementById('nav-universe');
        const navDiscoveries = document.getElementById('nav-discoveries');
        const navPlanets = document.getElementById('nav-planets');
        const settingsButton = document.getElementById('settings-button');

        const discoveriesItem = navDiscoveries?.closest('.nav-item');
        const planetsItem = navPlanets?.closest('.nav-item');
        if (discoveriesItem) discoveriesItem.hidden = true;
        if (planetsItem) planetsItem.hidden = true;

        if (currentPath === 'discovery.html') navDiscoveries?.classList.add('active');
        else if (currentPath === 'planet.html') navPlanets?.classList.add('active');
        else if (currentPath === 'settings.html') settingsButton?.classList.add('active');
        else navUniverse?.classList.add('active');

        const planetResponse = await window.saturniumFetch('/auth/me');
        if (!planetResponse.ok) {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.landing);
            return;
        }

        const { user: planet } = await planetResponse.json();
        if ((currentPath === 'discovery.html' && !planet.canManageDiscoveries) ||
            (currentPath === 'planet.html' && !planet.canManagePlanets)) {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.universe);
            return;
        }
        if (planet.canManageDiscoveries && discoveriesItem) discoveriesItem.hidden = false;
        if (planet.canManagePlanets && planetsItem) planetsItem.hidden = false;

        document.getElementById('account-name').textContent = planet.planet_name;
        document.getElementById('account-planetname').textContent = planet.unique_planetname;
        document.getElementById('account-profile-link').href = `${window.SATURNIUM_FRONTEND_URLS.profile}?planet=${encodeURIComponent(planet.unique_planetname)}`;
        document.getElementById('account-role').textContent = planet.role === 'admin' ? 'Admin' : 'Regular planet';

        setAvatarBackground(document.getElementById('account-avatar'), planet.user_icon);
        bindSharePopup(planet);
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

function setAvatarBackground(element, icon) {
    if (!element) return;
    const iconUrl = icon
        ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(icon)}.png`
        : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    element.style.backgroundImage = `url("${iconUrl}")`;
}

function bindSharePopup(planet) {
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
