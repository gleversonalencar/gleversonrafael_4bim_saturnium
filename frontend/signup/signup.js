const signupForm = document.getElementById('signup-form');
const signupMessage = document.getElementById('signup-message');
const signupSubmit = document.getElementById('signup-submit');

signupForm.addEventListener('submit', async event => {
    event.preventDefault();
    signupMessage.textContent = '';
    signupSubmit.disabled = true;
    signupSubmit.textContent = 'Creating account…';

    const values = new FormData(signupForm);
    try {
        const response = await window.saturniumFetch('/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                unique_planetname: values.get('unique_planetname'),
                planet_name: values.get('planet_name'),
                planet_email: values.get('planet_email'),
                password: values.get('password')
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Could not create your account.');
        window.location.assign(window.SATURNIUM_FRONTEND_URLS.universe);
    } catch (error) {
        signupMessage.textContent = error.message === 'Failed to fetch'
            ? 'Could not connect to Saturnium. Run npm start and try again.'
            : error.message;
    } finally {
        signupSubmit.disabled = false;
        signupSubmit.textContent = 'Create account';
    }
});
