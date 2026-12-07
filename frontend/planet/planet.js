const API_BASE_URL = window.SATURNIUM_API_ORIGIN;
let currentPlanetname = null;
let operacao = null;
let signedInPlanetname = null;

// Elementos do DOM
const form = document.getElementById('planetForm');
const searchPlanetname = document.getElementById('searchPlanetname');
const btnBuscar = document.getElementById('btnBuscar');
const btnIncluir = document.getElementById('btnIncluir');
const btnAlterar = document.getElementById('btnAlterar');
const btnExcluir = document.getElementById('btnExcluir');
const btnCancelar = document.getElementById('btnCancelar');
const btnSalvar = document.getElementById('btnSalvar');
const planetsTableBody = document.getElementById('planetsTableBody');
const messageContainer = document.getElementById('messageContainer');
const planetCount = document.getElementById('planetCount');
const paginationInfo = document.getElementById('paginationInfo');
const passwordInput = document.getElementById('planet_password');
const iconInput = document.getElementById('planet_icon');
const iconPreview = document.getElementById('planetIconPreview');
const iconDropzone = document.getElementById('planetIconDropzone');
let previewObjectUrl = null;
iconPreview.src = `${API_BASE_URL}/user_icons/default-avatar.jpg`;

document.addEventListener('DOMContentLoaded', async () => {
    const currentUserResponse = await window.saturniumFetch('/auth/me');
    if (currentUserResponse.ok) {
        const { user } = await currentUserResponse.json();
        signedInPlanetname = user.unique_planetname;
    }
    carregarPlanets();
});

// Event Listeners
btnBuscar.addEventListener('click', buscarPlanet);
btnIncluir.addEventListener('click', incluirPlanet);
btnAlterar.addEventListener('click', alterarPlanet);
btnExcluir.addEventListener('click', excluirPlanet);
btnCancelar.addEventListener('click', cancelarOperacao);
btnSalvar.addEventListener('click', salvarOperacao);
iconDropzone.addEventListener('click', event => {
    if (event.target !== iconInput) iconInput.click();
});
iconDropzone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        iconInput.click();
    }
});
iconInput.addEventListener('change', () => previewPlanetIcon(iconInput.files[0]));
iconDropzone.addEventListener('dragover', event => {
    if (iconInput.disabled) return;
    event.preventDefault();
    iconDropzone.classList.add('drag-over');
});
iconDropzone.addEventListener('dragleave', event => {
    if (!iconDropzone.contains(event.relatedTarget)) iconDropzone.classList.remove('drag-over');
});
iconDropzone.addEventListener('drop', event => {
    if (iconInput.disabled) return;
    event.preventDefault();
    iconDropzone.classList.remove('drag-over');
    const file = event.dataTransfer.files[0];
    if (!file) return;

    const transfer = new DataTransfer();
    transfer.items.add(file);
    iconInput.files = transfer.files;
    previewPlanetIcon(file);
});

function previewPlanetIcon(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        mostrarMensagem('Choose an image file for the planet icon.', 'error');
        iconInput.value = '';
        return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    iconPreview.src = previewObjectUrl;
}

function setPlanetIconPreview(src) {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
    iconPreview.src = src;
}

mostrarBotoes(true, true, false, false, false, false);
bloquearCampos(false);

function mostrarMensagem(texto, tipo = 'info') {
    messageContainer.innerHTML = `<div class="message ${tipo}">${texto}</div>`;
    setTimeout(() => {
        messageContainer.innerHTML = '';
    }, 3000);
}

function bloquearCampos(bloquear) {
    const inputs = document.querySelectorAll('#planetForm input');
    inputs.forEach(input => {
        input.disabled = !bloquear;
    });
}

function limparFormulario() {
    form.reset();
    document.getElementById('unique_planetname').value = '';
    document.getElementById('planet_name').value = '';
    document.getElementById('planet_email').value = '';
    passwordInput.value = '';
    iconInput.value = '';
    setPlanetIconPreview(`${API_BASE_URL}/user_icons/default-avatar.jpg`);
    document.getElementById('admin_canManagePlanets').checked = false;
    document.getElementById('admin_canManageDiscoveries').checked = false;
    document.getElementById('admin_canManageProjects').checked = false;
    document.getElementById('admin_canManageGalaxies').checked = false;
}

function mostrarBotoes(btBuscar, btIncluir, btAlterar, btExcluir, btSalvar, btCancelar) {
    btnBuscar.style.display = btBuscar ? 'inline-block' : 'none';
    btnIncluir.style.display = btIncluir ? 'inline-block' : 'none';
    btnAlterar.style.display = btAlterar ? 'inline-block' : 'none';
    btnExcluir.style.display = btExcluir ? 'inline-block' : 'none';
    btnSalvar.style.display = btSalvar ? 'inline-block' : 'none';
    btnCancelar.style.display = btCancelar ? 'inline-block' : 'none';
}

async function obterAdminPrivileges(planetname) {
    try {
        const response = await window.saturniumFetch(`${API_BASE_URL}/admin/${planetname}`);
        const data = await response.json();

        if (response.ok && data.sucesso && data.admin) {
            return {
                isAdmin: true,
                admin_canManagePlanets: data.admin.admin_canmanageplanets || false,
                admin_canManageDiscoveries: data.admin.admin_canmanagediscoveries || false,
                admin_canManageProjects: data.admin.admin_canmanageprojects || false,
                admin_canManageGalaxies: data.admin.admin_canmanagegalaxies || false
            };
        }
        return { isAdmin: false, admin_canManagePlanets: false, admin_canManageDiscoveries: false, admin_canManageProjects: false, admin_canManageGalaxies: false };
    } catch (error) {
        console.error('Erro ao buscar privilégios:', error);
        return { isAdmin: false, admin_canManagePlanets: false, admin_canManageDiscoveries: false, admin_canManageProjects: false, admin_canManageGalaxies: false };
    }
}

async function buscarPlanet() {
    const planetname = searchPlanetname.value.trim();
    if (!planetname) {
        mostrarMensagem('Write a name to be searched', 'info');
        return;
    }

    bloquearCampos(false);
    searchPlanetname.focus();
    try {
        const response = await window.saturniumFetch(`${API_BASE_URL}/planets/${planetname}`);
        const data = await response.json();

        if (response.ok && data.sucesso) {
            await preencherFormulario(data.planet);
            if (planetname.toLowerCase() === String(signedInPlanetname || '').toLowerCase()) {
                bloquearCampos(true);
                mostrarBotoes(true, false, false, false, false, false);
                mostrarMensagem('You cannot edit your own account from this page.', 'error');
                return;
            }
            mostrarBotoes(true, false, true, true, false, false);
            mostrarMensagem('Planet found!', 'success');
        } else {
            limparFormulario();
            searchPlanetname.value = planetname;
            document.getElementById('unique_planetname').value = planetname;
            mostrarBotoes(true, true, false, false, false, false);
            mostrarMensagem('Planet hasnt been found. You can include a new planet', 'info');
            bloquearCampos(false);
        }
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('Erro while trying to search planet', 'error');
    }
}

async function preencherFormulario(planet) {
    currentPlanetname = planet.unique_planetname;
    searchPlanetname.value = planet.unique_planetname;
    document.getElementById('unique_planetname').value = planet.unique_planetname || '';
    document.getElementById('planet_name').value = planet.planet_name || '';
    document.getElementById('planet_email').value = planet.planet_email || '';
    passwordInput.value = '';
    iconInput.value = '';
    setPlanetIconPreview(planet.user_icon
        ? `${API_BASE_URL}/user_icons/${encodeURIComponent(planet.user_icon)}.png`
        : `${API_BASE_URL}/user_icons/default-avatar.jpg`);

    const adminData = await obterAdminPrivileges(currentPlanetname);
    document.getElementById('admin_canManagePlanets').checked = adminData.admin_canManagePlanets;
    document.getElementById('admin_canManageDiscoveries').checked = adminData.admin_canManageDiscoveries;
    document.getElementById('admin_canManageProjects').checked = adminData.admin_canManageProjects;
    document.getElementById('admin_canManageGalaxies').checked = adminData.admin_canManageGalaxies;
}

async function incluirPlanet() {
    mostrarMensagem('Fill the planet data!', 'info');
    currentPlanetname = searchPlanetname.value.trim();
    limparFormulario();
    if (currentPlanetname) {
        document.getElementById('unique_planetname').value = currentPlanetname;
    }
    bloquearCampos(true);
    mostrarBotoes(false, false, false, false, true, true);
    
    document.getElementById('unique_planetname').disabled = true;
    operacao = 'incluir';
}

async function alterarPlanet() {
    mostrarMensagem('Change the planet data', 'info');
    bloquearCampos(true);
    document.getElementById('unique_planetname').disabled = true;
    mostrarBotoes(false, false, false, false, true, true);
    document.getElementById('planet_name').focus();
    operacao = 'alterar';
}

async function excluirPlanet() {
    mostrarMensagem('Click save to permanently delete this planet.', 'info');
    currentPlanetname = searchPlanetname.value.trim();
    searchPlanetname.disabled = true;
    bloquearCampos(false);
    mostrarBotoes(false, false, false, false, true, true);
    operacao = 'excluir';
}

async function salvarOperacao() {
    const planetname = document.getElementById('unique_planetname').value.trim();
    const planet = {
        unique_planetname: planetname,
        planet_name: document.getElementById('planet_name').value.trim(),
        planet_email: document.getElementById('planet_email').value.trim(),
        password: passwordInput.value
    };

    const admin = {
        admin_id: planetname,
        admin_canManagePlanets: document.getElementById('admin_canManagePlanets').checked,
        admin_canManageDiscoveries: document.getElementById('admin_canManageDiscoveries').checked,
        admin_canManageProjects: document.getElementById('admin_canManageProjects').checked,
        admin_canManageGalaxies: document.getElementById('admin_canManageGalaxies').checked
    };

    const caminhoAdmin = `${API_BASE_URL}/admin/${currentPlanetname || planetname}`;

    try {
        let respPlanet = null;
        switch (operacao) {
            case 'incluir':
                if (planet.password.length < 8) {
                    throw new Error('Set a password with at least 8 characters for this new planet.');
                }
                respPlanet = await window.saturniumFetch(`${API_BASE_URL}/planets`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(planet)
                });
                const dataPlanetInc = await respPlanet.json();

                if (!dataPlanetInc.sucesso) {
                    throw new Error(dataPlanetInc.mensagem || 'Error on creating planet');
                }

                await uploadPlanetIcon(planetname);

                if (admin.admin_canManagePlanets || admin.admin_canManageDiscoveries || admin.admin_canManageProjects || admin.admin_canManageGalaxies) {
                    await window.saturniumFetch(`${API_BASE_URL}/admin`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(admin)
                    });
                }

                mostrarMensagem('Planet included with success!', 'success');
                limparFormulario();
                carregarPlanets();
                break;

            case 'alterar':
                respPlanet = await window.saturniumFetch(`${API_BASE_URL}/planets/${currentPlanetname}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(planet)
                });

                // Foi alterado?
                const dataPlanetAlt = await respPlanet.json();
                if (!dataPlanetAlt.sucesso) {
                    throw new Error(dataPlanetAlt.mensagem || 'Erro ao atualizar conta');
                }

                await uploadPlanetIcon(planetname);

                const respVerifAdmin = await window.saturniumFetch(caminhoAdmin);
                if (admin.admin_canManagePlanets || admin.admin_canManageDiscoveries || admin.admin_canManageProjects || admin.admin_canManageGalaxies) {
                    // Não é admin... logo torne-o um admin.
                    if (respVerifAdmin.status === 404) {
                        await window.saturniumFetch(`${API_BASE_URL}/admin`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(admin)
                        });
                    } else {
                        await window.saturniumFetch(caminhoAdmin, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(admin)
                        });
                    }
                } else {
                    if (respVerifAdmin.status === 200) {
                        await window.saturniumFetch(caminhoAdmin, { method: 'DELETE' });
                    }
                }

                mostrarMensagem('Planet updated successfully!', 'success');
                limparFormulario();
                carregarPlanets();
                break;

            case 'excluir':
                const respDelPlanet = await window.saturniumFetch(`${API_BASE_URL}/planets/${currentPlanetname}`, { method: 'DELETE' });
                const dataDelPlanet = await respDelPlanet.json();

                if (!dataDelPlanet.sucesso) {
                    throw new Error(dataDelPlanet.mensagem || 'Erro ao deletar conta');
                }

                mostrarMensagem('Planet updated successfully!', 'success');
                limparFormulario();
                carregarPlanets();
                break;
        }
    } catch (error) {
        console.error('Error on saving:', error);
        mostrarMensagem(error.message || 'Erro on processing operation', 'error');
    } finally {
        mostrarBotoes(true, true, false, false, false, false);
        bloquearCampos(false);
        searchPlanetname.disabled = false;
        searchPlanetname.focus();
    }
}

async function uploadPlanetIcon(planetname) {
    const file = iconInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('icon', file);
    const response = await window.saturniumFetch(`${API_BASE_URL}/planets/${encodeURIComponent(planetname)}/icon`, {
        method: 'POST',
        body: formData
    });
    const result = await response.json();
    if (!response.ok || !result.sucesso) {
        throw new Error(result.mensagem || 'Could not save the planet icon.');
    }
    setPlanetIconPreview(`${API_BASE_URL}/user_icons/${encodeURIComponent(result.user_icon)}.png`);
}

function cancelarOperacao() {
    limparFormulario();
    mostrarBotoes(true, true, false, false, false, false);
    bloquearCampos(false);
    searchPlanetname.disabled = false;
    searchPlanetname.focus();
    mostrarMensagem('Process canceled', 'info');
}

async function carregarPlanets() {
    try {
        const response = await window.saturniumFetch(`${API_BASE_URL}/planets`);
        const data = await response.json();

        if (response.ok && data.sucesso) {
            renderizarTabelaPlanets(data.planets);
        } else {
            throw new Error(data.mensagem || 'Error loading planets');
        }
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('Error loading planets', 'error');
    }
}

async function renderizarTabelaPlanets(planets) {
    planetsTableBody.innerHTML = '';
    const total = planets ? planets.length : 0;
    planetCount.textContent = total;
    paginationInfo.textContent = `Showing 1–${total} of ${total} planets`;

    if (!planets || planets.length === 0) {
        planetsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No planet has been found.</td></tr>';
        return;
    }

    const colorClasses = ['bg-pink', 'bg-blue', 'bg-green', 'bg-orange'];

    for (let i = 0; i < planets.length; i++) {
        const acc = planets[i];
        const adminData = await obterAdminPrivileges(acc.unique_planetname);
        
        const initials = acc.planet_name
            ? acc.planet_name.split(' ').map(n => n[0]).join('').substring(0, 2)
            : acc.unique_planetname.substring(0, 2);
        const colorClass = colorClasses[i % colorClasses.length];
        const iconMarkup = acc.user_icon
            ? `<span class="avatar-badge has-image" style="background-image:url('${API_BASE_URL}/user_icons/${encodeURIComponent(acc.user_icon)}.png')"></span>`
            : `<span class="avatar-badge ${colorClass}">${initials}</span>`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="planet-cell">
                    ${iconMarkup}
                    <button type="button" class="btn-planetname" onclick="selecionarPlanet('${acc.unique_planetname}')">
                        ${acc.unique_planetname}
                    </button>
                </div>
            </td>
            <td>${acc.planet_name}</td>
            <td>${acc.planet_email}</td>
            <td>${adminData.admin_canManagePlanets ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>
            <td>${adminData.admin_canManageDiscoveries ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>
            <td>${adminData.admin_canManageProjects ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>
            <td>${adminData.admin_canManageGalaxies ? '<span class="badge-yes">✓ Yes</span>' : '<span class="badge-no">No</span>'}</td>
            <td>
                ${acc.unique_planetname.toLowerCase() === String(signedInPlanetname || '').toLowerCase() ? '<span class="self-account-label">Your account</span>' : `
                <button type="button" class="action-btn" onclick="selecionarPlanet('${acc.unique_planetname}')" title="Editar">✏️</button>
                <button type="button" class="action-btn" onclick="prepararExclusao('${acc.unique_planetname}')" title="Excluir">🗑️</button>`}
            </td>
        `;
        planetsTableBody.appendChild(row);
    }
}

async function selecionarPlanet(planetname) {
    searchPlanetname.value = planetname;
    await buscarPlanet();
}

async function prepararExclusao(planetname) {
    await selecionarPlanet(planetname);
    excluirPlanet();
}
