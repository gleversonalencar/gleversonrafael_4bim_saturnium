|| menu.html
<!DOCTYPE html>

<html lang="pt-BR">

  

<head>

    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Menu Principal - CandyShop</title>

    <link rel="stylesheet" href="menu.css">

</head>

  

<body>

    <!-- Cabeçalho Semântico -->

    <header>

        <h1>Sistema CandyShop</h1>

        <p>Selecione o módulo que deseja gerenciar</p>

    </header>

  

    <!-- Conteúdo Principal -->

    <main class="container-master">

        <div class="menu-grid">

            <a href="../produto/produto.html" class="card-menu">

                <div class="card-icon">📦</div>

                <h2>Produtos</h2>

                <p>Cadastrar, alterar, consultar e excluir produtos do estoque.</p>

            </a>

  

            <a href="../cargo/cargo.html" class="card-menu">

                <div class="card-icon">👔</div>

                <h2>Cargos</h2>

                <p>Gerenciar cargos disponíveis no sistema.</p>

            </a>

             <a href="../unidade_medida/unidade_medida.html" class="card-menu">

                <div class="card-icon">📏</div>

                <h2>Unidades de Medida</h2>

                <p>Gerenciar unidades de medida utilizadas no sistema.</p>

            </a>

  

             <a href="../pessoa/pessoa.html" class="card-menu">

                <div class="card-icon">👥</div>

                <h2>Pessoas</h2>

                <p>Gerenciar informações das pessoas cadastradas no sistema.</p>

            </a>

  

        </div>

    </main>

  

    <!-- Rodapé Semântico -->

    <footer>

        <p>&copy; 2026 Sistema CandyShop. Todos os direitos reservados.</p>

    </footer>

  

    <script src="menu.js"></script>

</body>

  

</html>|| menu.css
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

    max-width: 900px;

    margin: 3rem auto;

    padding: 0 1rem;

}

  

/* --- Grid de Opções --- */

.menu-grid {

    display: grid;

    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));

    gap: 2rem;

}

  

.card-menu {

    background-color: var(--cor-branco);

    padding: 2.5rem 1.5rem;

    border-radius: 8px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

    text-decoration: none;

    color: var(--cor-texto);

    text-align: center;

    border: 2px solid transparent;

    transition: transform 0.3s, border-color 0.3s, box-shadow 0.3s;

    display: flex;

    flex-direction: column;

    align-items: center;

}

  

.card-menu:hover {

    transform: translateY(-5px);

    border-color: var(--cor-secundaria);

    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);

}

  

.card-icon {

    font-size: 3rem;

    margin-bottom: 1rem;

}

  

.card-menu h2 {

    font-size: 1.5rem;

    color: var(--cor-primaria);

    margin-bottom: 0.5rem;

}

  

.card-menu p {

    font-size: 0.95rem;

    color: #666;

    line-height: 1.4;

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


|| menu.js

const URL_API = 'http://localhost:3001';

  

// Verifica a conexão com o servidor backend ao carregar a página

document.addEventListener('DOMContentLoaded', async () => {

    try {

        const resposta = await fetch(`${URL_API}/produto/listar`);

        if (resposta.ok) {

            console.log('Servidor backend conectado com sucesso!');

        }

    } catch (erro) {

        console.warn('Aviso: Não foi possível conectar ao servidor backend em ' + URL_API);

    }

});