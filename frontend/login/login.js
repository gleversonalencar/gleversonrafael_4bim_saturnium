const loginForm = document.querySelector('#login-form');
const signUpButton = document.querySelector('#sign-up-button');
const formMessage = document.querySelector('#form-message');
const loginButton = loginForm.querySelector('button[type="submit"]');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formMessage.textContent = '';
    loginButton.disabled = true;
    loginButton.textContent = 'Logging in…';

    const formData = new FormData(loginForm);
    try {
        const response = await window.saturniumFetch('/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: formData.get('email'),
                password: formData.get('password')
            })
        });
        const responseText = await response.text();
        let result;
        try {
            result = responseText ? JSON.parse(responseText) : null;
        } catch {
            throw new Error('The login API did not return JSON. Start the backend and open http://localhost:3001/login/login.html.');
        }
        if (!result) {
            throw new Error('The login API returned an empty response. Start the backend and open http://localhost:3001/login/login.html.');
        }
        if (!response.ok) throw new Error(result.message || 'Login failed.');
        window.location.assign(window.SATURNIUM_FRONTEND_URLS.universe);
    } catch (error) {
        formMessage.textContent = error.message === 'Failed to fetch'
            ? 'Could not connect to Saturnium. Run npm start, then open http://localhost:3001/login/login.html.'
            : error.message;
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = 'Log in';
    }
});

signUpButton.addEventListener('click', () => {
    window.location.assign(window.SATURNIUM_FRONTEND_URLS.signup);
});

loginForm.addEventListener('input', () => {
    formMessage.textContent = '';
});
