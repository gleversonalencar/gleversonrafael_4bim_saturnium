const settingsForm = document.getElementById('settings-form');
const settingsMessage = document.getElementById('settings-message');
const settingsIconInput = document.getElementById('settings-icon-input');
const settingsAvatar = document.getElementById('settings-avatar');
const settingsSaveButton = document.getElementById('settings-save-button');
const settingsSignoutButton = document.getElementById('settings-signout-button');
let selectedIcon = null;
let iconPreviewUrl = null;
let currentPlanet = null;

document.addEventListener('DOMContentLoaded', loadSettings);

async function loadSettings() {
    try {
        const response = await window.saturniumFetch('/auth/me');
        if (!response.ok) {
            window.location.replace(window.SATURNIUM_FRONTEND_URLS.landing);
            return;
        }
        const { user } = await response.json();
        setSettingsPlanet(user);
    } catch (error) {
        setMessage(error.message || 'Could not load your settings.', 'error');
    }
}

function setSettingsPlanet(planet) {
    currentPlanet = planet;
    document.getElementById('settings-planet-name').value = planet.planet_name || '';
    document.getElementById('settings-planet-email').value = planet.planet_email || '';
    document.getElementById('settings-unique-planetname').textContent = planet.unique_planetname || '';
    setAvatar(planet.user_icon);
}

function setAvatar(icon) {
    const url = icon
        ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(icon)}.png`
        : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    settingsAvatar.style.backgroundImage = `url("${url}")`;
}

function setMessage(message, state = '') {
    settingsMessage.textContent = message;
    settingsMessage.dataset.state = state;
}

settingsIconInput.addEventListener('change', () => {
    const file = settingsIconInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        settingsIconInput.value = '';
        selectedIcon = null;
        setMessage('Choose an image file for your planet icon.', 'error');
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        settingsIconInput.value = '';
        selectedIcon = null;
        setMessage('Choose an image smaller than 5 MB.', 'error');
        return;
    }
    selectedIcon = file;
    if (iconPreviewUrl) URL.revokeObjectURL(iconPreviewUrl);
    iconPreviewUrl = URL.createObjectURL(file);
    settingsAvatar.style.backgroundImage = `url("${iconPreviewUrl}")`;
    setMessage('Icon ready to save.');
}
);

settingsForm.addEventListener('submit', async event => {
    event.preventDefault();
    setMessage('');

    const currentPassword = document.getElementById('settings-current-password').value;
    const newPassword = document.getElementById('settings-new-password').value;
    if (Boolean(currentPassword) !== Boolean(newPassword)) {
        setMessage('Enter both your current and new password to change it.', 'error');
        return;
    }

    settingsSaveButton.disabled = true;
    settingsSaveButton.textContent = 'Saving…';
    let profileSaved = false;
    try {
        const payload = {
            planet_name: document.getElementById('settings-planet-name').value.trim(),
            planet_email: document.getElementById('settings-planet-email').value.trim()
        };
        if (currentPassword && newPassword) {
            payload.current_password = currentPassword;
            payload.new_password = newPassword;
        }

        const response = await window.saturniumFetch('/auth/me', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Could not save your profile.');
        profileSaved = true;
        currentPlanet = { ...currentPlanet, ...result.user };
        document.getElementById('settings-current-password').value = '';
        document.getElementById('settings-new-password').value = '';

        if (selectedIcon) {
            const iconData = new FormData();
            iconData.append('icon', selectedIcon);
            const iconResponse = await window.saturniumFetch('/auth/me/icon', {
                method: 'POST',
                body: iconData
            });
            const iconResult = await iconResponse.json();
            if (!iconResponse.ok) throw new Error(iconResult.message || 'Profile saved, but the icon could not be uploaded.');
            currentPlanet.user_icon = iconResult.user_icon;
            selectedIcon = null;
            settingsIconInput.value = '';
            if (iconPreviewUrl) URL.revokeObjectURL(iconPreviewUrl);
            iconPreviewUrl = null;
        }

        setSettingsPlanet(currentPlanet);
        document.getElementById('settings-current-password').value = '';
        document.getElementById('settings-new-password').value = '';
        setMessage('Your settings have been saved.', 'success');
        window.dispatchEvent(new CustomEvent('saturnium:profile-updated', { detail: { user: currentPlanet } }));
    } catch (error) {
        setMessage(profileSaved
            ? 'Your profile was saved, but the icon upload failed. Please try the icon again.'
            : (error.message || 'Could not save your settings.'), 'error');
    } finally {
        settingsSaveButton.disabled = false;
        settingsSaveButton.textContent = 'Save changes';
    }
});

settingsSignoutButton.addEventListener('click', async () => {
    settingsSignoutButton.disabled = true;
    try {
        const response = await window.saturniumFetch('/auth/logout', { method: 'POST' });
        if (!response.ok) throw new Error('Could not sign out right now.');
        window.location.replace(window.SATURNIUM_FRONTEND_URLS.landing);
    } catch (error) {
        settingsSignoutButton.disabled = false;
        setMessage(error.message || 'Could not sign out right now.', 'error');
    }
});
