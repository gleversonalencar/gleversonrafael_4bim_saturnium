
|| pessoa.html
<!DOCTYPE html>

<html lang="pt-BR">

  

<head>

    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>CRUD - Pessoa</title>

    <link rel="stylesheet" href="./pessoa.css">

</head>

  

<body>

    <header>

        <h1>CRUD Pessoa</h1>

    </header>

  

    <main>

        <section class="form-section">

            <h2>Cadastro de Pessoa</h2>

  

            <form id="pessoaForm">

                <div class="search-container">

                    <label for="searchId">Buscar por ID:</label>

                    <div class="search-input-group">

                        <input type="number" id="searchId" placeholder="Digite o ID para buscar">

                        <button type="button" id="btnBuscar">🔍 Buscar</button>

  

                        <button type="button" id="btnIncluir" class="btn-primary">Incluir</button>

                        <button type="button" id="btnAlterar" class="btn-secondary"

                            style="display: none;">Alterar</button>

                        <button type="button" id="btnExcluir" class="btn-danger" style="display: none;">Excluir</button>

                        <button type="button" id="btnSalvar" class="btn-save" style="display: none;">Salvar</button>

                        <button type="button" id="btnCancelar" class="btn-cancel">Cancelar</button>

                    </div>

                </div>

  

                <fieldset id="formFields">

                    <legend>Dados da Pessoa</legend>

  

                    <div class="form-group">

                        <label for="nome_pessoa">Nome:</label>

                        <input type="text" id="nome_pessoa" name="nome_pessoa" required>

                    </div>

                    <div class="form-group">

                        <label for="data_nascimento">Data de Nascimento:</label>

                        <input type="date" id="data_nascimento" name="data_nascimento">

                    </div>

                    <div class="form-group">

                        <label for="endereco_pessoa">Endereço:</label>

                        <input type="text" id="endereco_pessoa" name="endereco_pessoa" required>

                    </div>

  

                    <div class="form-group">

                        <label for="senha_pessoa">Senha:</label>

                        <input type="password" id="senha_pessoa" name="senha_pessoa" required>

                    </div>

  

                    <div class="form-group">

                        <label for="email_pessoa">Email:</label>

                        <input type="email" id="email_pessoa" name="email_pessoa" required>

                    </div>

  

                </fieldset>

            </form>

            <div class="umParaum">

                <div class="funcionario">

                    <input type="checkbox" id="checkboxFuncionario" name="checkboxFuncionario">

                    <span id="spanFuncionario">Funcionário</span>

                    <select id="cargo_id_cargo" name="cargo_id_cargo" style="display: inline;">

                        <option value="">Cargo</option>

                    </select>

                    <label for="salario_funcionario">  Salário</label>

                    <input type="number" id="salario_funcionario" name="salario_funcionario" placeholder="Salário"

                        style="display: inline;">

                        <label for="porcentagem_comissao_funcionario"> Comissão</label>

                    <input type="text" id="porcentagem_comissao_funcionario" name="porcentagem_comissao_funcionario"

                        placeholder="Porcentagem Comissão" style="display: inline;">

  

                </div>

                <div class="cliente">

                    <input type="checkbox" id="checkboxCliente" name="checkboxCliente">

                    <span id="spanCliente">Cliente</span>

                    <label for="renda_cliente">  Renda mensal</label>

                    <input type="number" id="renda_cliente" name="renda_cliente" placeholder="Renda mensal do cliente"

                        style="display: inline;">

                    <label for="data_cadastro_cliente">Data de cadastro</label>

                    <input type="date" id="data_cadastro_cliente" name="data_cadastro_cliente"

                        placeholder="Data de cadastro do cliente" style="display: inline;">

                </div>

            </div>

        </section>

  

        <!--  //cpf_pessoa,

                      nome_pessoa,

                      data_nascimento_pessoa,

                      endereco_pessoa,

                      senha_pessoa,

                      email_pessoa

                      -->

  

        <section class="list-section">

            <div class="table-container">

                <table id="pessoasTable">

                    <thead>

                        <tr>

                            <th>CPF</th>

                            <th>Nome</th>

                            <th>Data Nascimento</th>

                            <th>Endereço</th>

                            <th>Senha</th>

                            <th>Email</th>

                        </tr>

                    </thead>

                    <tbody id="pessoasTableBody">

                        <!-- Dados serão carregados dinamicamente -->

                    </tbody>

                </table>

            </div>

        </section>

    </main>

  

    <footer>

        <p>&copy; 2025 CRUD Pessoa</p>

    </footer>

  

    <div id="messageContainer" class="message-container"></div>

  

    <script src="./pessoa.js" defer></script>

  

</body>

  

</html>

|| pessoa.css
/* --- Reset Básico --- */

* {

    margin: 0;

    padding: 0;

    box-sizing: border-box;

}

  

/* --- Variáveis de Cores --- */

:root {

    --cor-primaria: #2c3e50;

    --cor-secundaria: #3498db;

    --cor-secundaria-hover: #2980b9;

    --cor-fundo: #f8f9fa;

    --cor-texto: #333333;

    --cor-aviso: #e74c3c;

    --cor-borda: #ced4da;

    --cor-branco: #ffffff;

}

  

/* --- Estrutura Geral --- */

body {

    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;

    background-color: var(--cor-fundo);

    color: var(--cor-texto);

    display: flex;

    flex-direction: column;

    min-height: 100vh;

}

  

/* --- Header Semântico --- */

header {

    background-color: var(--cor-primaria);

    color: var(--cor-branco);

    padding: 2rem 1rem;

    text-align: center;

    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);

}

  

header h1 {

    margin-bottom: 0.5rem;

    font-size: 2.2rem;

}

  

/* --- Main (Conteúdo Central) --- */

main {

    flex: 1;

    width: 100%;

    max-width: 1000px;

    margin: 2rem auto;

    padding: 0 1rem;

}

  

/* --- Seções em Cards --- */

.form-section,

.list-section {

    background-color: var(--cor-branco);

    padding: 2rem;

    border-radius: 8px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

    margin-bottom: 2rem;

}

  

.form-section h2 {

    margin-bottom: 1.5rem;

    font-size: 1.4rem;

    color: var(--cor-primaria);

    border-bottom: 2px solid var(--cor-secundaria);

    padding-bottom: 0.5rem;

}

  

/* --- Busca e Agrupamento de Ações --- */

.search-container {

    margin-bottom: 1.5rem;

    display: flex;

    flex-direction: column;

    gap: 0.5rem;

}

  

.search-container label {

    font-weight: bold;

    font-size: 0.95rem;

}

  

.search-input-group {

    display: flex;

    flex-wrap: wrap;

    gap: 0.5rem;

    align-items: center;

}

  

#searchId {

    width: 200px;

}

  

/* --- Entradas de Texto / Dados --- */

input[type="text"],

input[type="number"],

input[type="date"],

input[type="password"],

input[type="email"],

select {

    padding: 0.6rem;

    border: 1px solid var(--cor-borda);

    border-radius: 4px;

    font-size: 1rem;

    transition: border-color 0.3s;

}

  

input:focus,

select:focus {

    outline: none;

    border-color: var(--cor-secundaria);

}

  

/* --- Fieldset e Agrupamentos do Formulário --- */

fieldset#formFields {

    border: 1px solid var(--cor-borda);

    border-radius: 6px;

    padding: 1.5rem;

    margin-bottom: 1.5rem;

}

  

fieldset#formFields legend {

    font-weight: bold;

    color: var(--cor-primaria);

    padding: 0 0.5rem;

}

  

.form-group {

    display: flex;

    flex-direction: column;

    margin-bottom: 1rem;

}

  

.form-group label {

    font-weight: bold;

    margin-bottom: 0.3rem;

    font-size: 0.95rem;

}

  

.form-group input {

    width: 100%;

}

  

/* --- Blocos Relacionados (Funcionário / Cliente) --- */

.umParaum {

    display: flex;

    flex-direction: column;

    gap: 1rem;

    margin-top: 1rem;

}

  

.funcionario,

.cliente {

    background-color: var(--cor-fundo);

    border: 1px solid var(--cor-borda);

    padding: 1rem;

    border-radius: 6px;

    display: flex;

    flex-wrap: wrap;

    align-items: center;

    gap: 0.75rem;

}

  

.funcionario span,

.cliente span {

    font-weight: bold;

    color: var(--cor-primaria);

}

  

.funcionario label,

.cliente label {

    font-weight: bold;

    font-size: 0.9rem;

}

  

.funcionario input[type="checkbox"],

.cliente input[type="checkbox"] {

    width: 18px;

    height: 18px;

    cursor: pointer;

}

  

/* --- Botões --- */

button,

input[type="button"] {

    background-color: var(--cor-secundaria);

    color: var(--cor-branco);

    border: none;

    padding: 0.6rem 1.2rem;

    border-radius: 4px;

    cursor: pointer;

    font-weight: bold;

    font-size: 0.9rem;

    transition: background-color 0.3s;

}

  

button:hover,

input[type="button"]:hover {

    background-color: var(--cor-secundaria-hover);

}

  

.btn-primary {

    background-color: var(--cor-secundaria);

}

  

.btn-secondary {

    background-color: #7f8c8d;

}

.btn-secondary:hover {

    background-color: #6c7a89;

}

  

.btn-danger {

    background-color: var(--cor-aviso);

}

.btn-danger:hover {

    background-color: #c0392b;

}

  

.btn-save {

    background-color: #2ecc71;

}

.btn-save:hover {

    background-color: #27ae60;

}

  

.btn-cancel {

    background-color: #95a5a6;

}

.btn-cancel:hover {

    background-color: #7f8c8d;

}

  

/* --- Listagem / Tabela --- */

.table-container {

    overflow-x: auto;

}

  

table {

    width: 100%;

    border-collapse: collapse;

    margin-top: 1rem;

}

  

th, td {

    border: 1px solid var(--cor-borda);

    padding: 0.75rem;

    text-align: left;

    font-size: 0.95rem;

}

  

th {

    background-color: var(--cor-primaria);

    color: var(--cor-branco);

    font-weight: bold;

}

  

tbody tr:nth-child(even) {

    background-color: #f2f4f7;

}

  

tbody tr:hover {

    background-color: #e9ecef;

}

  

/* --- Notificações --- */

.message-container {

    position: fixed;

    bottom: 20px;

    right: 20px;

    z-index: 1000;

}

  

.message {

    padding: 1rem 1.5rem;

    border-radius: 4px;

    font-weight: bold;

    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);

}

  

.message.success {

    background-color: #d4edda;

    color: #155724;

    border-left: 5px solid #28a745;

}

  

.message.error {

    background-color: #f8d7da;

    color: #721c24;

    border-left: 5px solid var(--cor-aviso);

}

  

.message.info {

    background-color: #d1ecf1;

    color: #0c5460;

    border-left: 5px solid var(--cor-secundaria);

}

  

/* --- Footer Semântico --- */

footer {

    background-color: var(--cor-primaria);

    color: var(--cor-branco);

    text-align: center;

    padding: 1.5rem 1rem;

    margin-top: 2rem;

    font-size: 0.9rem;

}

  

/* --- Responsividade --- */

@media (max-width: 768px) {

    .search-input-group {

        flex-direction: column;

        align-items: stretch;

    }

  

    #searchId {

        width: 100%;

    }

  

    .funcionario,

    .cliente {

        flex-direction: column;

        align-items: flex-start;

    }

  

    .funcionario input,

    .funcionario select,

    .cliente input {

        width: 100%;

    }

}


|| pessoa.js
const API_BASE_URL = 'http://localhost:3001';

let currentPersonId = null;

let operacao = null;

  

// Elementos do DOM

const form = document.getElementById('pessoaForm');

const searchId = document.getElementById('searchId');

const btnBuscar = document.getElementById('btnBuscar');

const btnIncluir = document.getElementById('btnIncluir');

const btnAlterar = document.getElementById('btnAlterar');

const btnExcluir = document.getElementById('btnExcluir');

const btnCancelar = document.getElementById('btnCancelar');

const btnSalvar = document.getElementById('btnSalvar');

const pessoasTableBody = document.getElementById('pessoasTableBody');

const messageContainer = document.getElementById('messageContainer');

  

// Carregar lista de pessoas e popular menu de cargos ao inicializar

document.addEventListener('DOMContentLoaded', () => {

    carregarPessoas();

    popularCargosSelect();

});

  

// Event Listeners

btnBuscar.addEventListener('click', buscarPessoa);

btnIncluir.addEventListener('click', incluirPessoa);

btnAlterar.addEventListener('click', alterarPessoa);

btnExcluir.addEventListener('click', excluirPessoa);

btnCancelar.addEventListener('click', cancelarOperacao);

btnSalvar.addEventListener('click', salvarOperacao);

  

mostrarBotoes(true, false, false, false, false, false);

bloquearCampos(false);

  

function mostrarMensagem(texto, tipo = 'info') {

    messageContainer.innerHTML = `<div class="message ${tipo}">${texto}</div>`;

    setTimeout(() => {

        messageContainer.innerHTML = '';

    }, 3000);

}

  

function bloquearCampos(bloquearPrimeiro) {

    const inputs = document.querySelectorAll('input, select, checkbox');

    inputs.forEach((input, index) => {

        if (index === 0) {

            input.disabled = bloquearPrimeiro;

        } else {

            input.disabled = !bloquearPrimeiro;

        }

    });

}

  

function limparFormulario() {

    form.reset();

    document.getElementById('checkboxFuncionario').checked = false;

    document.getElementById('salario_funcionario').value = '';

    document.getElementById('cargo_id_cargo').value = '';

    document.getElementById('porcentagem_comissao_funcionario').value = '';

  

    document.getElementById('checkboxCliente').checked = false;

    document.getElementById('renda_cliente').value = '';

    document.getElementById('data_cadastro_cliente').value = '';

}

  

function mostrarBotoes(btBuscar, btIncluir, btAlterar, btExcluir, btSalvar, btCancelar) {

    btnBuscar.style.display = btBuscar ? 'inline-block' : 'none';

    btnIncluir.style.display = btIncluir ? 'inline-block' : 'none';

    btnAlterar.style.display = btAlterar ? 'inline-block' : 'none';

    btnExcluir.style.display = btExcluir ? 'inline-block' : 'none';

    btnSalvar.style.display = btSalvar ? 'inline-block' : 'none';

    btnCancelar.style.display = btCancelar ? 'inline-block' : 'none';

}

  

function formatarData(dataString) {

    if (!dataString) return '';

    const data = new Date(dataString);

    return data.toLocaleDateString('pt-BR');

}

  

function converterDataParaISO(dataString) {

    if (!dataString) return null;

    return new Date(dataString).toISOString();

}

  

function converterDataParaFormatoYYYYMMDD(isoDateString) {

    if (!isoDateString || typeof isoDateString !== 'string') {

        return '';

    }

    const partes = isoDateString.split('T');

    return partes.length > 0 ? partes[0] : '';

}

  

async function funcaoEhFuncionario(pessoaId) {

    try {

        const response = await fetch(`${API_BASE_URL}/funcionario/${pessoaId}`);

        const data = await response.json();

  

        if (response.ok && data.sucesso && data.funcionario) {

            return {

                ehFuncionario: true,

                salario_funcionario: data.funcionario.salario_funcionario,

                cargo_id_cargo: data.funcionario.cargo_id_cargo,

                porcentagem_comissao_funcionario: data.funcionario.porcentagem_comissao_funcionario

            };

        }

        return { ehFuncionario: false };

    } catch (error) {

        console.error('Erro ao verificar se é funcionario:', error);

        return { ehFuncionario: false };

    }

}

  

async function funcaoEhCliente(pessoaId) {

    try {

        const response = await fetch(`${API_BASE_URL}/cliente/${pessoaId}`);

        const data = await response.json();

  

        if (response.ok && (data.sucesso ? data.cliente : data)) {

            const clienteObj = data.cliente || data;

            return {

                ehCliente: true,

                renda_cliente: clienteObj.renda_cliente,

                data_cadastro_cliente: clienteObj.data_cadastro_cliente

            };

        }

        return { ehCliente: false };

    } catch (error) {

        console.error('Erro ao verificar se é cliente:', error);

        return { ehCliente: false };

    }

}

  

async function buscarPessoa() {

    const id = searchId.value.trim();

    if (!id) {

        mostrarMensagem('Digite um CPF para buscar', 'warning');

        return;

    }

  

    bloquearCampos(false);

    searchId.focus();

    try {

        const response = await fetch(`${API_BASE_URL}/pessoa/${id}`);

        const data = await response.json();

  

        if (response.ok && data.sucesso) {

            preencherFormulario(data.pessoa);

            mostrarBotoes(true, false, true, true, false, false);

            mostrarMensagem('Pessoa encontrada!', 'success');

        } else {

            limparFormulario();

            searchId.value = id;

            mostrarBotoes(true, true, false, false, false, false);

            mostrarMensagem('Pessoa não encontrada. Você pode incluir uma nova pessoa.', 'info');

            bloquearCampos(false);

        }

    } catch (error) {

        console.error('Erro:', error);

        mostrarMensagem('Erro ao buscar pessoa', 'error');

    }

}

  

async function preencherFormulario(pessoa) {

    currentPersonId = pessoa.cpf_pessoa;

    searchId.value = pessoa.cpf_pessoa;

    document.getElementById('nome_pessoa').value = pessoa.nome_pessoa || '';

  

    if (pessoa.data_nascimento_pessoa) {

        const data = new Date(pessoa.data_nascimento_pessoa);

        const dataFormatada = converterDataParaFormatoYYYYMMDD(data.toISOString());

        document.getElementById('data_nascimento').value = dataFormatada;

    } else {

        document.getElementById('data_nascimento').value = '';

    }

    document.getElementById('endereco_pessoa').value = pessoa.endereco_pessoa || '';

    document.getElementById('senha_pessoa').value = pessoa.senha_pessoa || '';

    document.getElementById('email_pessoa').value = pessoa.email_pessoa || '';

  

    // Verifica funcionário

    const ehFunc = await funcaoEhFuncionario(currentPersonId);

    if (ehFunc.ehFuncionario) {

        document.getElementById('checkboxFuncionario').checked = true;

        document.getElementById('cargo_id_cargo').value = ehFunc.cargo_id_cargo;

        document.getElementById('salario_funcionario').value = ehFunc.salario_funcionario;

        document.getElementById('porcentagem_comissao_funcionario').value = ehFunc.porcentagem_comissao_funcionario;

    } else {

        document.getElementById('checkboxFuncionario').checked = false;

        document.getElementById('cargo_id_cargo').value = '';

        document.getElementById('salario_funcionario').value = '';

        document.getElementById('porcentagem_comissao_funcionario').value = '';

    }

  

    // Verifica cliente

    const ehCli = await funcaoEhCliente(currentPersonId);

    if (ehCli.ehCliente) {

        document.getElementById('checkboxCliente').checked = true;

        document.getElementById('renda_cliente').value = ehCli.renda_cliente;

        document.getElementById('data_cadastro_cliente').value = converterDataParaFormatoYYYYMMDD(ehCli.data_cadastro_cliente);

    } else {

        document.getElementById('checkboxCliente').checked = false;

        document.getElementById('renda_cliente').value = '';

        document.getElementById('data_cadastro_cliente').value = '';

    }

}

  

async function incluirPessoa() {

    mostrarMensagem('Digite os dados!', 'success');

    currentPersonId = searchId.value;

    limparFormulario();

    searchId.value = currentPersonId;

    bloquearCampos(true);

    mostrarBotoes(false, false, false, false, true, true);

    document.getElementById('nome_pessoa').focus();

    operacao = 'incluir';

}

  

async function alterarPessoa() {

    mostrarMensagem('Digite os dados!', 'success');

    bloquearCampos(true);

    mostrarBotoes(false, false, false, false, true, true);

    document.getElementById('nome_pessoa').focus();

    operacao = 'alterar';

}

  

async function excluirPessoa() {

    mostrarMensagem('Excluindo pessoa...', 'info');

    currentPersonId = searchId.value;

    searchId.disabled = true;

    bloquearCampos(false);

    mostrarBotoes(false, false, false, false, true, true);

    operacao = 'excluir';

}

  

async function salvarOperacao() {

    const formData = new FormData(form);

    const pessoa = {

        cpf_pessoa: searchId.value.trim(),

        nome_pessoa: formData.get('nome_pessoa'),

        data_nascimento_pessoa: converterDataParaISO(formData.get('data_nascimento')) || null,

        endereco_pessoa: formData.get('endereco_pessoa'),

        senha_pessoa: formData.get('senha_pessoa'),

        email_pessoa: formData.get('email_pessoa')

    };

  

    let funcionario = null;

    if (document.getElementById('checkboxFuncionario').checked) {

        funcionario = {

            pessoa_cpf_pessoa: pessoa.cpf_pessoa,

            salario_funcionario: document.getElementById('salario_funcionario').value,

            cargo_id_cargo: parseInt(document.getElementById('cargo_id_cargo').value, 10),

            porcentagem_comissao_funcionario: document.getElementById('porcentagem_comissao_funcionario').value

        };

    }

    const caminhoFunc = `${API_BASE_URL}/funcionario/${currentPersonId}`;

  

    let cliente = null;

    if (document.getElementById('checkboxCliente').checked) {

        cliente = {

            pessoa_cpf_pessoa: pessoa.cpf_pessoa,

            renda_cliente: document.getElementById('renda_cliente').value,

            data_cadastro_cliente: document.getElementById('data_cadastro_cliente').value || null

        };

    }

    const caminhoCliente = `${API_BASE_URL}/cliente/${currentPersonId}`;

  

    try {

        let respPessoa = null;

        switch (operacao) {

            case 'incluir':

                respPessoa = await fetch(`${API_BASE_URL}/pessoa`, {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify(pessoa)

                });

                const dataPessoaInc = await respPessoa.json();

  

                if (!dataPessoaInc.sucesso) {

                    throw new Error('Erro ao criar pessoa: ' + (dataPessoaInc.mensagem || respPessoa.status));

                }

  

                if (funcionario) {

                    await fetch(`${API_BASE_URL}/funcionario`, {

                        method: 'POST',

                        headers: { 'Content-Type': 'application/json' },

                        body: JSON.stringify(funcionario)

                    });

                }

  

                if (cliente) {

                    await fetch(`${API_BASE_URL}/cliente`, {

                        method: 'POST',

                        headers: { 'Content-Type': 'application/json' },

                        body: JSON.stringify(cliente)

                    });

                }

  

                mostrarMensagem('Pessoa incluída com sucesso!', 'success');

                limparFormulario();

                carregarPessoas();

                break;

  

            case 'alterar':

                respPessoa = await fetch(`${API_BASE_URL}/pessoa/${currentPersonId}`, {

                    method: 'PUT',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify(pessoa)

                });

                const dataPessoaAlt = await respPessoa.json();

                if (!dataPessoaAlt.sucesso) {

                    throw new Error('Erro ao alterar pessoa: ' + (dataPessoaAlt.mensagem || respPessoa.status));

                }

  

                // Trata Cliente

                if (document.getElementById('checkboxCliente').checked) {

                    const respVerifCli = await fetch(caminhoCliente);

                    if (respVerifCli.status === 404) {

                        await fetch(`${API_BASE_URL}/cliente`, {

                            method: 'POST',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(cliente)

                        });

                    } else {

                        await fetch(caminhoCliente, {

                            method: 'PUT',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(cliente)

                        });

                    }

                } else {

                    try {

                        const respCli = await fetch(caminhoCliente, { method: 'DELETE' });

                        const dataCli = await respCli.json().catch(() => ({}));

                        if (respCli.status === 409 || dataCli.sucesso === false) {

                            alert(dataCli.mensagem || 'Não foi possível remover o cliente');

                            document.getElementById('checkboxCliente').checked = true;

                        }

                    } catch (error) {

                        console.error('Erro ao excluir cliente:', error);

                    }

                }

  

                // Trata Funcionário

                if (document.getElementById('checkboxFuncionario').checked) {

                    const respVerifFunc = await fetch(caminhoFunc);

                    const dataVerifFunc = await respVerifFunc.json().catch(() => ({}));

  

                    if (respVerifFunc.status === 404 || !dataVerifFunc.sucesso) {

                        await fetch(`${API_BASE_URL}/funcionario`, {

                            method: 'POST',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(funcionario)

                        });

                    } else {

                        await fetch(caminhoFunc, {

                            method: 'PUT',

                            headers: { 'Content-Type': 'application/json' },

                            body: JSON.stringify(funcionario)

                        });

                    }

                } else {

                    const respVerifFunc = await fetch(caminhoFunc);

                    const dataVerifFunc = await respVerifFunc.json().catch(() => ({}));

                    if (respVerifFunc.status === 200 && dataVerifFunc.sucesso) {

                        await fetch(caminhoFunc, { method: 'DELETE' });

                    }

                }

  

                mostrarMensagem('Pessoa alterada com sucesso!', 'success');

                limparFormulario();

                carregarPessoas();

                break;

  

            case 'excluir':

                const respCliDel = await fetch(caminhoCliente);

                if (respCliDel.status === 200) {

                    await fetch(caminhoCliente, { method: 'DELETE' });

                }

  

                const respFuncDel = await fetch(caminhoFunc);

                const dataFuncDel = await respFuncDel.json().catch(() => ({}));

                if (respFuncDel.status === 200 && dataFuncDel.sucesso) {

                    await fetch(caminhoFunc, { method: 'DELETE' });

                }

  

                const respDelPessoa = await fetch(`${API_BASE_URL}/pessoa/${currentPersonId}`, { method: 'DELETE' });

                const dataDelPessoa = await respDelPessoa.json();

  

                if (!dataDelPessoa.sucesso) {

                    throw new Error('Erro ao excluir pessoa: ' + (dataDelPessoa.mensagem || respDelPessoa.status));

                }

  

                mostrarMensagem('Pessoa excluída com sucesso!', 'success');

                limparFormulario();

                carregarPessoas();

                break;

        }

    } catch (error) {

        console.error('Erro salvarOperacao:', error);

        mostrarMensagem(error.message || 'Erro ao processar operação', 'error');

    } finally {

        mostrarBotoes(true, false, false, false, false, false);

        bloquearCampos(false);

        document.getElementById('searchId').focus();

    }

}

  

function cancelarOperacao() {

    limparFormulario();

    mostrarBotoes(true, false, false, false, false, false);

    bloquearCampos(false);

    document.getElementById('searchId').focus();

    mostrarMensagem('Operação cancelada', 'info');

}

  

async function carregarPessoas() {

    try {

        const response = await fetch(`${API_BASE_URL}/pessoa`);

        const data = await response.json();

  

        if (response.ok && data.sucesso) {

            renderizarTabelaPessoas(data.pessoas);

        } else {

            throw new Error(data.mensagem || 'Erro ao carregar pessoas');

        }

    } catch (error) {

        console.error('Erro:', error);

        mostrarMensagem('Erro ao carregar lista de pessoas', 'error');

    }

}

  

function renderizarTabelaPessoas(pessoas) {

    pessoasTableBody.innerHTML = '';

  

    pessoas.forEach(pessoa => {

        const row = document.createElement('tr');

        row.innerHTML = `

            <td>

                <button class="btn-id" onclick="selecionarPessoa(${pessoa.cpf_pessoa})">

                    ${pessoa.cpf_pessoa}

                </button>

            </td>

            <td>${pessoa.nome_pessoa}</td>

            <td>${formatarData(pessoa.data_nascimento_pessoa)}</td>                

            <td>${pessoa.endereco_pessoa}</td>

            <td>${pessoa.senha_pessoa}</td>

            <td>${pessoa.email_pessoa}</td>

        `;

        pessoasTableBody.appendChild(row);

    });

}

  

async function selecionarPessoa(id) {

    searchId.value = id;

    await buscarPessoa();

}

  

// Busca os cargos no backend e preenche o select

async function popularCargosSelect() {

    const selectCargo = document.getElementById('cargo_id_cargo');

    selectCargo.innerHTML = '<option value="">Cargo</option>';

  

    try {

        const response = await fetch(`${API_BASE_URL}/cargo/listar`);

        const data = await response.json();

  

        if (data.sucesso && Array.isArray(data.cargos)) {

            data.cargos.forEach(cargo => {

                const option = document.createElement('option');

                option.value = cargo.id_cargo;

                option.textContent = cargo.nome_cargo;

                selectCargo.appendChild(option);

            });

        } else {

            console.error('Erro ao listar cargos:', data.mensagem);

        }

    } catch (error) {

        console.error('Falha ao popular o menu de cargos:', error);

        const optionErro = document.createElement('option');

        optionErro.textContent = 'Erro ao carregar cargos';

        optionErro.disabled = true;

        selectCargo.appendChild(optionErro);

    }

}