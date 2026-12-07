|| account.js
const API_BASE_URL = 'http://localhost:3001';

let currentUsername = null;

let operacao = null;

  

// Elementos do DOM

const form = document.getElementById('accountForm');

const searchUsername = document.getElementById('searchUsername');

const btnBuscar = document.getElementById('btnBuscar');

const btnIncluir = document.getElementById('btnIncluir');

const btnAlterar = document.getElementById('btnAlterar');

const btnExcluir = document.getElementById('btnExcluir');

const btnCancelar = document.getElementById('btnCancelar');

const btnSalvar = document.getElementById('btnSalvar');

const accountsTableBody = document.getElementById('accountsTableBody');

const messageContainer = document.getElementById('messageContainer');

const userCount = document.getElementById('userCount');

const paginationInfo = document.getElementById('paginationInfo');

  

document.addEventListener('DOMContentLoaded', () => {

    carregarAccounts();

});

  

// Event Listeners

btnBuscar.addEventListener('click', buscarAccount);

btnIncluir.addEventListener('click', incluirAccount);

btnAlterar.addEventListener('click', alterarAccount);

btnExcluir.addEventListener('click', excluirAccount);

btnCancelar.addEventListener('click', cancelarOperacao);

btnSalvar.addEventListener('click', salvarOperacao);

  

mostrarBotoes(true, true, false, false, false, false);

bloquearCampos(false);

  

function mostrarMensagem(texto, tipo = 'info') {

    messageContainer.innerHTML = `<div class="message ${tipo}">${texto}</div>`;

    setTimeout(() => {

        messageContainer.innerHTML = '';

    }, 3000);

}

  

function bloquearCampos(bloquear) {

    const inputs = document.querySelectorAll('#accountForm input');

    inputs.forEach(input => {

        input.disabled = !bloquear;

    });

}

  

function limparFormulario() {

    form.reset();

    document.getElementById('unique_username').value = '';

    document.getElementById('account_name').value = '';

    document.getElementById('account_email').value = '';

    document.getElementById('admin_canManageUsers').checked = false;

    document.getElementById('admin_canManagePosts').checked = false;

}

  

function mostrarBotoes(btBuscar, btIncluir, btAlterar, btExcluir, btSalvar, btCancelar) {

    btnBuscar.style.display = btBuscar ? 'inline-block' : 'none';

    btnIncluir.style.display = btIncluir ? 'inline-block' : 'none';

    btnAlterar.style.display = btAlterar ? 'inline-block' : 'none';

    btnExcluir.style.display = btExcluir ? 'inline-block' : 'none';

    btnSalvar.style.display = btSalvar ? 'inline-block' : 'none';

    btnCancelar.style.display = btCancelar ? 'inline-block' : 'none';

}

  

async function obterAdminPrivileges(username) {

    try {

        const response = await fetch(`${API_BASE_URL}/admin/${username}`);

        const data = await response.json();

  

        if (response.ok && data.sucesso && data.admin) {

            return {

                isAdmin: true,

                admin_canManageUsers: data.admin.admin_canmanageusers || false,

                admin_canManagePosts: data.admin.admin_canmanageposts || false

            };

        }

        return { isAdmin: false, admin_canManageUsers: false, admin_canManagePosts: false };

    } catch (error) {

        console.error('Erro ao buscar privilégios:', error);

        return { isAdmin: false, admin_canManageUsers: false, admin_canManagePosts: false };

    }

}

  

async function buscarAccount() {

    const username = searchUsername.value.trim();

    if (!username) {

        mostrarMensagem('Write a name to be searched', 'info');

        return;

    }

  

    bloquearCampos(false);

    searchUsername.focus();

    try {

        const response = await fetch(`${API_BASE_URL}/account/${username}`);

        const data = await response.json();

  

        if (response.ok && data.sucesso) {

            await preencherFormulario(data.account);

            mostrarBotoes(true, false, true, true, false, false);

            mostrarMensagem('User found!', 'success');

        } else {

            limparFormulario();

            searchUsername.value = username;

            document.getElementById('unique_username').value = username;

            mostrarBotoes(true, true, false, false, false, false);

            mostrarMensagem('User hasnt been found. You can include a new account', 'info');

            bloquearCampos(false);

        }

    } catch (error) {

        console.error('Erro:', error);

        mostrarMensagem('Erro while trying to search user', 'error');

    }

}

  

async function preencherFormulario(account) {

    currentUsername = account.unique_username;

    searchUsername.value = account.unique_username;

    document.getElementById('unique_username').value = account.unique_username || '';

    document.getElementById('account_name').value = account.account_name || '';

    document.getElementById('account_email').value = account.account_email || '';

  

    const adminData = await obterAdminPrivileges(currentUsername);

    document.getElementById('admin_canManageUsers').checked = adminData.admin_canManageUsers;

    document.getElementById('admin_canManagePosts').checked = adminData.admin_canManagePosts;

}

  

async function incluirAccount() {

    mostrarMensagem('Fill the user data!', 'info');

    currentUsername = searchUsername.value.trim();

    limparFormulario();

    if (currentUsername) {

        document.getElementById('unique_username').value = currentUsername;

    }

    bloquearCampos(true);

    mostrarBotoes(false, false, false, false, true, true);

    document.getElementById('unique_username').disabled = true;

    operacao = 'incluir';

}

  

async function alterarAccount() {

    mostrarMensagem('Change the user data', 'info');

    bloquearCampos(true);

    document.getElementById('unique_username').disabled = true;

    mostrarBotoes(false, false, false, false, true, true);

    document.getElementById('account_name').focus();

    operacao = 'alterar';

}

  

async function excluirAccount() {

    mostrarMensagem('Click save to permanently delete this account.', 'info');

    currentUsername = searchUsername.value.trim();

    searchUsername.disabled = true;

    bloquearCampos(false);

    mostrarBotoes(false, false, false, false, true, true);

    operacao = 'excluir';

}

  

async function salvarOperacao() {

    const username = document.getElementById('unique_username').value.trim();

    const account = {

        unique_username: username,

        account_name: document.getElementById('account_name').value.trim(),

        account_email: document.getElementById('account_email').value.trim()

    };

  

    const admin = {

        admin_id: username,

        admin_canManageUsers: document.getElementById('admin_canManageUsers').checked,

        admin_canManagePosts: document.getElementById('admin_canManagePosts').checked

    };

  

    const caminhoAdmin = `${API_BASE_URL}/admin/${currentUsername || username}`;

  

    try {

        let respAccount = null;

        switch (operacao) {

            case 'incluir':

                respAccount = await fetch(`${API_BASE_URL}/account`, {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify(account)

                });

                const dataAccountInc = await respAccount.json();

  

                if (!dataAccountInc.sucesso) {

                    throw new Error(dataAccountInc.mensagem || 'Error on creating account');

                }

  

                if (admin.admin_canManageUsers || admin.admin_canManagePosts) {

                    await fetch(`${API_BASE_URL}/admin`, {

                        method: 'POST',

                        headers: { 'Content-Type': 'application/json' },

                        body: JSON.stringify(admin)

                    });

                }

  

                mostrarMensagem('User included with success!', 'success');

                limparFormulario();

                carregarAccounts();

                break;

  

            case 'alterar':

                respAccount = await fetch(`${API_BASE_URL}/account/${currentUsername}`, {

                    method: 'PUT',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify(account)

                });

  

                // Foi alterado?

                const dataAccountAlt = await respAccount.json();

                if (!dataAccountAlt.sucesso) {

                    throw new Error(dataAccountAlt.mensagem || 'Erro ao atualizar conta');

                }

  

                const respVerifAdmin = await fetch(caminhoAdmin);

                if (admin.admin_canManageUsers || admin.admin_canManagePosts) {

                    // Não é admin... logo torne-o um admin.

                    if (respVerifAdmin.status === 404) {

                        await fetch(`${API_BASE_URL}/admin`, {

                            method: 'POST',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(admin)

                        });

                    } else {

                        await fetch(caminhoAdmin, {

                            method: 'PUT',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(admin)

                        });

                    }

                } else {

                    if (respVerifAdmin.status === 200) {

                        await fetch(caminhoAdmin, { method: 'DELETE' });

                    }

                }

  

                mostrarMensagem('User updated successfully!', 'success');

                limparFormulario();

                carregarAccounts();

                break;

  

            case 'excluir':

                const respAdminDel = await fetch(caminhoAdmin);

                if (respAdminDel.status === 200) {

                    await fetch(caminhoAdmin, { method: 'DELETE' });

                }

  

                const respDelAccount = await fetch(`${API_BASE_URL}/account/${currentUsername}`, { method: 'DELETE' });

                const dataDelAccount = await respDelAccount.json();

  

                if (!dataDelAccount.sucesso) {

                    throw new Error(dataDelAccount.mensagem || 'Erro ao deletar conta');

                }

  

                mostrarMensagem('User updated successfully!', 'success');

                limparFormulario();

                carregarAccounts();

                break;

        }

    } catch (error) {

        console.error('Error on saving:', error);

        mostrarMensagem(error.message || 'Erro on processing operation', 'error');

    } finally {

        mostrarBotoes(true, true, false, false, false, false);

        bloquearCampos(false);

        searchUsername.disabled = false;

        searchUsername.focus();

    }

}

  

function cancelarOperacao() {

    limparFormulario();

    mostrarBotoes(true, true, false, false, false, false);

    bloquearCampos(false);

    searchUsername.disabled = false;

    searchUsername.focus();

    mostrarMensagem('Process canceled', 'info');

}

  

async function carregarAccounts() {

    try {

        const response = await fetch(`${API_BASE_URL}/account`);

        const data = await response.json();

  

        if (response.ok && data.sucesso) {

            renderizarTabelaAccounts(data.accounts);

        } else {

            throw new Error(data.mensagem || 'Error loading users');

        }

    } catch (error) {

        console.error('Erro:', error);

        mostrarMensagem('Error loading users', 'error');

    }

}

  

async function renderizarTabelaAccounts(accounts) {

    accountsTableBody.innerHTML = '';

    const total = accounts ? accounts.length : 0;

    userCount.textContent = total;

    paginationInfo.textContent = `Showing 1–${total} of ${total} users`;

  

    if (!accounts || accounts.length === 0) {

        accountsTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No user has been found.</td></tr>';

        return;

    }

  

    const colorClasses = ['bg-pink', 'bg-blue', 'bg-green', 'bg-orange'];

  

    for (let i = 0; i < accounts.length; i++) {

        const acc = accounts[i];

        const adminData = await obterAdminPrivileges(acc.unique_username);

        const initials = acc.account_name

            ? acc.account_name.split(' ').map(n => n[0]).join('').substring(0, 2)

            : acc.unique_username.substring(0, 2);

        const colorClass = colorClasses[i % colorClasses.length];

  

        const row = document.createElement('tr');

        row.innerHTML = `

            <td>

                <div class="user-cell">

                    <span class="avatar-badge ${colorClass}">${initials}</span>

                    <button type="button" class="btn-username" onclick="selecionarAccount('${acc.unique_username}')">

                        ${acc.unique_username}

                    </button>

                </div>

            </td>

            <td>${acc.account_name}</td>

            <td>${acc.account_email}</td>

            <td>${adminData.admin_canManageUsers ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>

            <td>${adminData.admin_canManagePosts ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>

            <td>

                <button type="button" class="action-btn" onclick="selecionarAccount('${acc.unique_username}')" title="Editar">✏️</button>

                <button type="button" class="action-btn" onclick="prepararExclusao('${acc.unique_username}')" title="Excluir">🗑️</button>

            </td>

        `;

        accountsTableBody.appendChild(row);

    }

}

  

async function selecionarAccount(username) {

    searchUsername.value = username;

    await buscarAccount();

}

  

async function prepararExclusao(username) {

    await selecionarAccount(username);

    excluirAccount();

}

|| account.css
/* --- Reset & Base Variables --- */

* {

    margin: 0;

    padding: 0;

    box-sizing: border-box;

}

  

:root {

    --primary-blue: #0066ff;

    --primary-blue-hover: #0052cc;

    --light-blue-bg: #e6f0ff;

    --bg-main: #ffffff;

    --bg-card: #f9fafb;

    --text-primary: #111827;

    --text-secondary: #6b7280;

    --border-color: #e5e7eb;

    --danger-red: #ef4444;

    --danger-light: #fde8e8;

    --success-green: #10b981;

    --success-light: #d1fae5;

    --badge-pink: #ec4899;

    --badge-orange: #f97316;

    --badge-green: #10b981;

}

  

body {

    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;

    background-color: var(--bg-main);

    color: var(--text-primary);

    display: flex;

    flex-direction: column;

    min-height: 100vh;

}

  

/* --- Header Layout --- */

header {

    width: 100%;

    max-width: 1100px;

    margin: 0 auto;

    padding: 2rem 1.5rem 1rem 1.5rem;

}

  

.header-container {

    display: flex;

    justify-content: space-between;

    align-items: center;

    margin-bottom: 1.5rem;

}

  

header h1 {

    font-size: 2.25rem;

    font-weight: 800;

    color: var(--text-primary);

}

  

.search-container {

    display: flex;

    gap: 0.5rem;

}

  

#searchUsername {

    width: 280px;

    padding: 0.6rem 1rem;

    border: 1px solid var(--border-color);

    border-radius: 8px;

    background-color: var(--bg-card);

    font-size: 0.95rem;

    outline: none;

}

  

#searchUsername:focus {

    border-color: var(--primary-blue);

    background-color: #fff;

}

  

.btn-search {

    background-color: var(--primary-blue);

    color: white;

    border: none;

    padding: 0.6rem 1.5rem;

    border-radius: 20px;

    font-weight: 600;

    cursor: pointer;

    transition: background 0.2s;

}

  

.btn-search:hover {

    background-color: var(--primary-blue-hover);

}

  

/* --- Action Pills Navigation --- */

.action-bar {

    display: flex;

    gap: 0.75rem;

    border-bottom: 1px solid var(--border-color);

    padding-bottom: 1.5rem;

}

  

.btn-pill {

    padding: 0.5rem 1.25rem;

    border-radius: 20px;

    font-weight: 600;

    font-size: 0.9rem;

    border: 1px solid var(--border-color);

    background-color: #fff;

    cursor: pointer;

    display: inline-flex;

    align-items: center;

    gap: 0.3rem;

    transition: all 0.2s;

}

  

.btn-pill.btn-primary {

    background-color: #c7d2fe;

    color: #3730a3;

    border: none;

}

  

.btn-pill.btn-primary:hover {

    background-color: #a5b4fc;

}

  

.btn-pill.btn-secondary:hover,

.btn-pill.btn-cancel:hover {

    background-color: var(--bg-card);

}

  

.btn-pill.btn-danger {

    color: #991b1b;

    border-color: #fca5a5;

}

  

.btn-pill.btn-danger:hover {

    background-color: var(--danger-light);

}

  

.btn-pill.btn-save {

    background-color: #d1fae5;

    color: #065f46;

    border: none;

}

  

.btn-pill.btn-save:hover {

    background-color: #a7f3d0;

}

  

/* --- Main Layout --- */

main {

    flex: 1;

    width: 100%;

    max-width: 1100px;

    margin: 0 auto;

    padding: 0 1.5rem;

}

  

.form-grid {

    display: grid;

    grid-template-columns: 1fr 1fr;

    gap: 3rem;

    margin-bottom: 2.5rem;

}

  

.form-col h2 {

    font-size: 1.25rem;

    font-weight: 700;

}

  

.form-col .subtitle {

    font-size: 0.875rem;

    color: var(--text-secondary);

    margin-bottom: 1.25rem;

}

  

.form-group {

    display: flex;

    flex-direction: column;

    margin-bottom: 1rem;

}

  

.form-group label {

    font-size: 0.85rem;

    font-weight: 600;

    margin-bottom: 0.35rem;

    color: var(--text-primary);

}

  

.form-group input {

    padding: 0.65rem 0.85rem;

    border: 1px solid var(--border-color);

    border-radius: 8px;

    font-size: 0.95rem;

    background-color: #fff;

    outline: none;

}

  

.form-group input:focus {

    border-color: var(--primary-blue);

}

  

/* --- Privilege Cards (1:1 Relationship Toggles) --- */

.privilege-card {

    display: flex;

    justify-content: space-between;

    align-items: center;

    padding: 0.85rem 1.25rem;

    border: 1px solid var(--border-color);

    border-radius: 12px;

    margin-bottom: 1rem;

    background-color: #fff;

    font-weight: 600;

    font-size: 0.95rem;

}

  

/* Switch Toggle Styling */

.switch {

    position: relative;

    display: inline-block;

    width: 48px;

    height: 26px;

}

  

.switch input {

    opacity: 0;

    width: 0;

    height: 0;

}

  

.slider {

    position: absolute;

    cursor: pointer;

    top: 0; left: 0; right: 0; bottom: 0;

    background-color: #cbd5e1;

    transition: .3s;

    border-radius: 34px;

}

  

.slider:before {

    position: absolute;

    content: "";

    height: 20px;

    width: 20px;

    left: 3px;

    bottom: 3px;

    background-color: white;

    transition: .3s;

    border-radius: 50%;

}

  

input:checked + .slider {

    background-color: var(--primary-blue);

}

  

input:checked + .slider:before {

    transform: translateX(22px);

}

  

/* --- Table Section --- */

.list-section {

    border-top: 1px solid var(--border-color);

    padding-top: 1.5rem;

    margin-bottom: 3rem;

}

  

.list-header h2 {

    font-size: 1.5rem;

    font-weight: 700;

    margin-bottom: 1rem;

}

  

.table-container {

    overflow-x: auto;

    border: 1px solid var(--border-color);

    border-radius: 12px;

}

  

table {

    width: 100%;

    border-collapse: collapse;

    text-align: left;

    font-size: 0.9rem;

}

  

th {

    background-color: #f3f4f6;

    padding: 0.85rem 1rem;

    font-weight: 700;

    color: var(--text-primary);

    border-bottom: 1px solid var(--border-color);

}

  

td {

    padding: 0.85rem 1rem;

    border-bottom: 1px solid var(--border-color);

    vertical-align: middle;

}

  

tbody tr:last-child td {

    border-bottom: none;

}

  

/* Avatar Badge & User Details */

.user-cell {

    display: flex;

    align-items: center;

    gap: 0.75rem;

}

  

.avatar-badge {

    width: 32px;

    height: 32px;

    border-radius: 50%;

    color: white;

    font-weight: 700;

    font-size: 0.8rem;

    display: flex;

    align-items: center;

    justify-content: center;

    text-transform: uppercase;

}

  

.bg-pink { background-color: var(--badge-pink); }

.bg-blue { background-color: var(--primary-blue); }

.bg-green { background-color: var(--badge-green); }

.bg-orange { background-color: var(--badge-orange); }

  

.btn-username {

    background: none;

    border: none;

    color: var(--text-primary);

    font-weight: 600;

    font-size: 0.9rem;

    cursor: pointer;

    text-decoration: underline;

}

  

/* Status Badges */

.badge-yes {

    background-color: var(--primary-blue);

    color: white;

    padding: 0.2rem 0.6rem;

    border-radius: 12px;

    font-size: 0.75rem;

    font-weight: 700;

}

  

.badge-no {

    color: var(--text-secondary);

    font-weight: 500;

}

  

.action-btn {

    background: none;

    border: none;

    cursor: pointer;

    font-size: 1.1rem;

    margin-right: 0.5rem;

    opacity: 0.7;

    transition: opacity 0.2s;

}

  

.action-btn:hover {

    opacity: 1;

}

  

/* --- Table Footer & Pagination --- */

.table-footer {

    display: flex;

    justify-content: space-between;

    align-items: center;

    margin-top: 1rem;

    font-size: 0.85rem;

    color: var(--text-secondary);

}

  

.pagination-controls {

    display: flex;

    gap: 0.3rem;

}

  

.btn-page {

    padding: 0.35rem 0.75rem;

    border: 1px solid var(--border-color);

    background-color: #fff;

    border-radius: 6px;

    font-size: 0.85rem;

    cursor: pointer;

}

  

.btn-page.active {

    background-color: var(--primary-blue);

    color: white;

    border-color: var(--primary-blue);

}

  

.btn-page:disabled {

    opacity: 0.5;

    cursor: not-allowed;

}

  

/* --- Notifications & Footer --- */

.message-container {

    position: fixed;

    bottom: 20px;

    right: 20px;

    z-index: 1000;

}

  

.message {

    padding: 0.85rem 1.25rem;

    border-radius: 8px;

    font-weight: 600;

    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

}

  

.message.success { background-color: var(--success-light); color: #065f46; }

.message.error { background-color: var(--danger-light); color: #991b1b; }

.message.info { background-color: var(--light-blue-bg); color: #1e40af; }

  

footer {

    border-top: 1px solid var(--border-color);

    text-align: center;

    padding: 1.5rem;

    font-size: 0.85rem;

    color: var(--text-secondary);

}

  

@media (max-width: 768px) {

    .form-grid {

        grid-template-columns: 1fr;

        gap: 1.5rem;

    }

    .header-container {

        flex-direction: column;

        align-items: flex-start;

        gap: 1rem;

    }

    #searchUsername {

        width: 100%;

    }

}