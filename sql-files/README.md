# Banco de dados Saturnium — snapshot de 07/12/2026

Estes arquivos foram extraídos do banco PostgreSQL conectado ao projeto. Aplicam-se em ordem a um banco de dados PostgreSQL novo e vazio, usando o mesmo usuário configurado como `DB_USER` em `backend/.env` para que esse usuário seja dono dos objetos.

1. `00_schema.sql` — schemas, sequências e tabelas.
2. `01_data.sql` — todos os registros atuais e estados das sequências.
3. `02_constraints.sql` — chaves, restrições e índices.

Depois, instale as dependências (`npm install`) e inicie o projeto (`npm start`) na raiz do repositório. O arquivo `backend/.env` ainda precisa apontar para esse banco; ele não é incluído nos SQLs.

O snapshot contém 24 tabelas, 143 linhas, 10 sequências, 79 restrições e 44 índices. A tabela de contribuição contém o registro simulado que já estava no banco; não há integração de pagamento real nem transações de pagamento no snapshot.

Os arquivos são para uma base vazia. Não os execute sobre uma base já preenchida.