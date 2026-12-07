<!DOCTYPE html>
|| produto.html
<html lang="pt-BR">

  

<head>

    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>CRUD Produto</title>

    <link rel="stylesheet" href="produto.css">

</head>

  

<body onload="inicializar()">

    <header>

        <h1>Cadastro de Produtos</h1>

        <p>Gerencie o estoque de produtos do sistema.</p>

    </header>

  

    <main class="container-master">

        <div class="conteudo-principal">

            <section class="form-esquerda">

                <h2>Dados do Produto</h2>

                <label for="inputId_produto">ID do Produto</label>

                <div class="linha-id">

                    <input type="text" name="inputId_produto" id="inputId_produto" placeholder="Ex: 1">

                    <input type="button" value="Procure" id="btProcure" onclick="procure()">

                    <input type="button" value="Inserir" id="btInserir" onclick="inserir()" style="display:none;">

                    <input type="button" value="Alterar" id="btAlterar" onclick="alterar()" style="display:none;">

                    <input type="button" value="Excluir" id="btExcluir" onclick="excluir()" style="display:none;">

                </div>

  

                <label for="inputNome_produto">Nome do Produto</label>

                <input type="text" name="inputNome_produto" id="inputNome_produto">

  

                <label for="selectId_unidade_medida">Unidade de Medida</label>

                <select name="selectId_unidade_medida" id="selectId_unidade_medida" disabled>

                    <option value="">Carregando...</option>

                </select>

  

                <label for="inputQuantidade_estoque_produto">Quantidade em Estoque</label>

                <input type="number" name="inputQuantidade_estoque_produto" id="inputQuantidade_estoque_produto">

  

                <label for="inputPreco_unitario_produto">Preço Unitário (R$)</label>

                <input type="number" step="0.01" name="inputPreco_unitario_produto" id="inputPreco_unitario_produto">

  

                <div id="divAviso">Informe o ID e clique em Procure</div>

  

                <div class="botoes-acao">

                    <input type="button" value="Salvar" id="btSalvar" onclick="salvar()" style="display:none;">

                    <input type="button" value="Cancelar" id="btCancelar" onclick="cancelarOperacao()" style="display:none;">

                </div>

            </section>

  

            <aside class="form-direita">

                <h2>Imagem do Produto</h2>

                <p class="instrucao-imagem">(Clique na imagem para alterar)</p>

                <div class="img-container">

                    <img id="imgProduto" src="http://localhost:3001/imagens/silhueta.png" alt="Imagem do Produto" onclick="acionarUpload()">

                    <input type="file" id="inputImagem" accept="image/*" style="display: none;" onchange="previewImagem()">

                </div>

            </aside>

        </div>

  

        <section class="lista-produto">

            <h3>Produtos Cadastrados</h3>

            <div id="outputSaida">Carregando...</div>

        </section>

    </main>

  

    <footer>

        <p>&copy; 2026 Sistema CRUD Produtos. Todos os direitos reservados.</p>

    </footer>

  

    <script src="./produto.js"></script>

</body>

  

</html>

|| produto.css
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

  

header p {

    font-size: 1rem;

    opacity: 0.8;

}

  

/* --- Main (Conteúdo Central) --- */

main.container-master {

    flex: 1;

    width: 100%;

    max-width: 1000px;

    margin: 2rem auto;

    padding: 0 1rem;

}

  

/* --- Agrupamento Flexível --- */

.conteudo-principal {

    display: flex;

    flex-wrap: wrap;

    gap: 2rem;

    background-color: var(--cor-branco);

    padding: 2rem;

    border-radius: 8px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

    margin-bottom: 2rem;

}

  

/* --- Section Esquerda (Formulário) --- */

.form-esquerda {

    flex: 2;

    min-width: 300px;

    display: flex;

    flex-direction: column;

}

  

.form-esquerda h2 {

    margin-bottom: 1.5rem;

    font-size: 1.4rem;

    color: var(--cor-primaria);

    border-bottom: 2px solid var(--cor-secundaria);

    padding-bottom: 0.5rem;

}

  

.form-esquerda label {

    font-weight: bold;

    margin-top: 1rem;

    margin-bottom: 0.3rem;

    font-size: 0.95rem;

}

  

.form-esquerda input[type="text"],

.form-esquerda input[type="number"] {

    width: 100%;

    padding: 0.6rem;

    border: 1px solid var(--cor-borda);

    border-radius: 4px;

    font-size: 1rem;

    transition: border-color 0.3s;

}

  

.form-esquerda input:focus {

    outline: none;

    border-color: var(--cor-secundaria);

}

  

.linha-id {

    display: flex;

    gap: 0.5rem;

    align-items: center;

    flex-wrap: wrap;

}

  

.linha-id input[type="text"] {

    width: 150px;

}

  

/* --- Botões --- */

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

  

input[type="button"]:hover {

    background-color: var(--cor-secundaria-hover);

}

  

.botoes-acao {

    margin-top: 1.5rem;

    display: flex;

    gap: 1rem;

}

  

/* --- Aviso --- */

#divAviso {

    margin-top: 1.5rem;

    padding: 1rem;

    background-color: #fce4e4;

    color: var(--cor-aviso);

    border-left: 5px solid var(--cor-aviso);

    border-radius: 4px;

    font-weight: bold;

    font-size: 0.9rem;

}

  

/* --- Aside Direita --- */

.form-direita {

    flex: 1;

    min-width: 250px;

    display: flex;

    flex-direction: column;

    align-items: center;

}

  

.form-direita h2 {

    margin-bottom: 0.5rem;

    font-size: 1.4rem;

    color: var(--cor-primaria);

}

  

.instrucao-imagem {

    font-size: 0.85rem;

    color: #666;

    margin-bottom: 1rem;

}

  

.img-container {

    width: 100%;

    display: flex;

    justify-content: center;

}

  

.img-container img {

    max-width: 100%;

    height: 350px;

    object-fit: cover;

    border: 3px dashed var(--cor-borda);

    border-radius: 8px;

    padding: 5px;

    cursor: pointer;

    transition: border-color 0.3s, transform 0.3s;

    background-color: #eee;

}

  

.img-container img:hover {

    border-color: var(--cor-secundaria);

    transform: scale(1.02);

}

  

/* --- Section Listagem --- */

.lista-produto {

    background-color: var(--cor-branco);

    padding: 2rem;

    border-radius: 8px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

}

  

.lista-produto h3 {

    margin-bottom: 1rem;

    color: var(--cor-primaria);

    border-bottom: 2px solid var(--cor-secundaria);

    padding-bottom: 0.5rem;

}

  

#outputSaida {

    font-family: monospace;

    font-size: 1rem;

    line-height: 1.6;

    color: #555;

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

    .conteudo-principal {

        flex-direction: column;

    }

    .form-direita {

        order: -1;

        margin-bottom: 1.5rem;

    }

  

    .linha-id input[type="text"] {

        flex: 1;

        width: auto;

    }

}


|| produto.js
const URL_API = 'http://localhost:3001';

const SILHUETA_URL = `${URL_API}/imagens/silhueta.png`;

  

let oQueEstaFazendo = '';

let produto = null;

bloquearAtributos(true);

  

async function inicializar() {

    await carregarUnidadesMedida();

    await listar();

}

  

async function carregarUnidadesMedida() {

    const select = document.getElementById("selectId_unidade_medida");

    try {

        const resposta = await fetch(`${URL_API}/unidade_medida/listar`);

        const data = await resposta.json();

        if (data.sucesso) {

            select.innerHTML = '<option value="">-- Selecione uma Unidade --</option>';

            data.unidades.forEach(um => {

                select.innerHTML += `<option value="${um.id_unidade_medida}">${um.id_unidade_medida} - ${um.nome_unidade_medida}</option>`;

            });

        }

    } catch (erro) {

        select.innerHTML = '<option value="">Erro ao carregar unidades</option>';

    }

}

  

function carregarImagem(id) {

    const img = document.getElementById('imgProduto');

    if (!id) {

        img.src = SILHUETA_URL;

        return;

    }

    img.src = `${URL_API}/imagens/${id}.png?t=${new Date().getTime()}`;

    img.onerror = () => { img.src = SILHUETA_URL; };

}

  

function acionarUpload() {

    if (oQueEstaFazendo !== 'inserindo' && oQueEstaFazendo !== 'alterando') {

        mostrarAviso("Clique em Inserir ou Alterar primeiro para poder escolher uma imagem.");

        return;

    }

    document.getElementById('inputImagem').click();

}

  

function previewImagem() {

    const inputFiles = document.getElementById('inputImagem').files;

    if (inputFiles.length > 0) {

        const url = URL.createObjectURL(inputFiles[0]);

        document.getElementById('imgProduto').src = url;

        mostrarAviso("Imagem escolhida! Clique em Salvar para concluir.");

    }

}

  

async function uploadImagemParaServidor(id) {

    const inputFiles = document.getElementById('inputImagem').files;

    if (inputFiles.length === 0) return;

  

    const formData = new FormData();

    formData.append('imagem', inputFiles[0]);

  

    try {

        await fetch(`${URL_API}/produto/upload/${id}`, {

            method: 'POST',

            body: formData

        });

    } catch (erro) {

        console.error("Erro ao enviar imagem:", erro);

    }

}

  

async function procurePorChavePrimaria(chave) {

    try {

        const resposta = await fetch(`${URL_API}/produto/${chave}`);

        const data = await resposta.json();

        return data.sucesso ? data.produto : null;

    } catch (erro) {

        return null;

    }

}

  

async function procure() {

    const id_produto = document.getElementById("inputId_produto").value;

    if (isNaN(id_produto) || !Number.isInteger(Number(id_produto)) || id_produto === "") {

        mostrarAviso("Precisa ser um número inteiro");

        return;

    }

  

    produto = await procurePorChavePrimaria(id_produto);

    oQueEstaFazendo = '';

    if (produto) {

        mostrarDadosProduto(produto);

        carregarImagem(id_produto);

        visibilidadeDosBotoes('inline', 'none', 'inline', 'inline', 'none');

        mostrarAviso("Achou no banco, pode alterar ou excluir");

    } else {

        limparAtributos();

        carregarImagem(null);

        visibilidadeDosBotoes('inline', 'inline', 'none', 'none', 'none');

        mostrarAviso("Não achou no banco, pode inserir");

    }

}

  

function inserir() {

    bloquearAtributos(false);

    visibilidadeDosBotoes('none', 'none', 'none', 'none', 'inline');

    oQueEstaFazendo = 'inserindo';

    mostrarAviso("INSERINDO - Digite os atributos, escolha a imagem e clique em salvar");

}

  

function alterar() {

    bloquearAtributos(false);

    visibilidadeDosBotoes('none', 'none', 'none', 'none', 'inline');

    oQueEstaFazendo = 'alterando';

    mostrarAviso("ALTERANDO - Digite os atributos, mude a imagem (opcional) e clique em salvar");

}

  

function excluir() {

    bloquearAtributos(true);

    visibilidadeDosBotoes('none', 'none', 'none', 'none', 'inline');

    oQueEstaFazendo = 'excluindo';

    mostrarAviso("EXCLUINDO - Clique em salvar para confirmar a exclusão");

}

  

async function salvar() {

    let id_produto = document.getElementById("inputId_produto").value;

    const nome_produto = document.getElementById("inputNome_produto").value;

    const id_unidade_medida = document.getElementById("selectId_unidade_medida").value || null;

    const quantidade_estoque_produto = parseInt(document.getElementById("inputQuantidade_estoque_produto").value) || 0;

    const preco_unitario_produto = parseFloat(document.getElementById("inputPreco_unitario_produto").value) || 0.0;

  

    const dadosProduto = { id_produto, nome_produto, id_unidade_medida, quantidade_estoque_produto, preco_unitario_produto };

  

    try {

        if (oQueEstaFazendo === 'inserindo') {

            await fetch(`${URL_API}/produto`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dadosProduto) });

            await uploadImagemParaServidor(id_produto);

            mostrarAviso("Inserido no Banco de Dados com sucesso!");

        } else if (oQueEstaFazendo === 'alterando') {

            await fetch(`${URL_API}/produto/${id_produto}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dadosProduto) });

            await uploadImagemParaServidor(id_produto);

            mostrarAviso("Alterado no Banco de Dados com sucesso!");

        } else if (oQueEstaFazendo === 'excluindo') {

            await fetch(`${URL_API}/produto/${id_produto}`, { method: 'DELETE' });

            carregarImagem(null);

            mostrarAviso("Excluído do Banco de Dados!");

        }

  

        visibilidadeDosBotoes('inline', 'none', 'none', 'none', 'none');

        limparAtributos();

        document.getElementById("inputId_produto").value = "";

        listar();

    } catch (erro) {

        mostrarAviso("Erro ao efetuar operação no servidor.");

    }

}

  

async function listar() {

    try {

        const resposta = await fetch(`${URL_API}/produto/listar`);

        const data = await resposta.json();

        if (data.sucesso) {

            let texto = "";

            for (let linha of data.produtos) {

                const um = linha.id_unidade_medida ? ` [${linha.id_unidade_medida}]` : '';

                texto += `${linha.id_produto} - ${linha.nome_produto}${um} - Estoque: ${linha.quantidade_estoque_produto} - Preço: R$ ${parseFloat(linha.preco_unitario_produto).toFixed(2)}<br>`;

            }

            document.getElementById("outputSaida").innerHTML = texto || "Nenhum produto cadastrado.";

        }

    } catch (erro) {

        document.getElementById("outputSaida").innerHTML = "Servidor offline.";

    }

}

  

function cancelarOperacao() {

    limparAtributos();

    carregarImagem(null);

    bloquearAtributos(true);

    visibilidadeDosBotoes('inline', 'none', 'none', 'none', 'none');

    mostrarAviso("Cancelou a operação");

}

  

function mostrarAviso(mensagem) {

    document.getElementById("divAviso").innerHTML = mensagem;

}

  

function mostrarDadosProduto(p) {

    document.getElementById("inputId_produto").value = p.id_produto;

    document.getElementById("inputNome_produto").value = p.nome_produto;

    document.getElementById("selectId_unidade_medida").value = p.id_unidade_medida || "";

    document.getElementById("inputQuantidade_estoque_produto").value = p.quantidade_estoque_produto;

    document.getElementById("inputPreco_unitario_produto").value = p.preco_unitario_produto;

    bloquearAtributos(true);

}

  

function limparAtributos() {

    produto = null;

    oQueEstaFazendo = '';

    document.getElementById("inputNome_produto").value = "";

    document.getElementById("selectId_unidade_medida").value = "";

    document.getElementById("inputQuantidade_estoque_produto").value = "";

    document.getElementById("inputPreco_unitario_produto").value = "";

    document.getElementById("inputImagem").value = "";

    bloquearAtributos(true);

}

  

function bloquearAtributos(soLeitura) {

    document.getElementById("inputId_produto").readOnly = !soLeitura;

    document.getElementById("inputNome_produto").readOnly = soLeitura;

    document.getElementById("selectId_unidade_medida").disabled = soLeitura;

    document.getElementById("inputQuantidade_estoque_produto").readOnly = soLeitura;

    document.getElementById("inputPreco_unitario_produto").readOnly = soLeitura;

}

  

function visibilidadeDosBotoes(btP, btI, btA, btE, btS) {

    document.getElementById("btProcure").style.display = btP;

    document.getElementById("btInserir").style.display = btI;

    document.getElementById("btAlterar").style.display = btA;

    document.getElementById("btExcluir").style.display = btE;

    document.getElementById("btSalvar").style.display = btS;

    document.getElementById("btCancelar").style.display = btS;

}