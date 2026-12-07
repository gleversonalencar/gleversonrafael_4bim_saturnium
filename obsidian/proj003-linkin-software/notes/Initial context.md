# DW1 Project - 2nd Term 2026 - Graded Assignment

Development of a **functional web application** based on **Client/Server architecture** and the **MVC (Model-View-Controller)** pattern, integrated with **PostgreSQL**.

- **Weight:** 60% of the term grade.

## 1. Scope and Theme

- **Theme:** Free choice, simulating a real-world context (e.g., e-commerce, real estate management).
- **Deadline:** **10/01/2026** by 11:59 PM.
- **Submission:** GitHub repository link via the [Official Form](https://forms.gle/TYXB1qsmaCk3e2nq5).

# The **candyshop** project must be used as a model for organizing the architecture

## 2. Front-End (Client) Requirements

- **Semantic Structure:** Mandatory use of **HTML5 tags** (<header>, <nav>, <main>, <section>, <footer>, <aside>).
- **Styling and Pages:** **External CSS** and at least **4 interlinked HTML pages**.
- **Required Components:** **Header** (name/logo), **Navigation Menu** (access to routes), and **Footer** (full name, class, year).
- **Image Management:** At least one **CRUD** must allow registering and displaying **images** (local upload or path/URL stored in the database).

## 3. Back-End and Database Requirements (Server)

- **Runtime Environment:** **Node.js** with separation into **Router** (endpoint mapping) and **Controllers** (business logic).
- **Relational Database:** Connection to **PostgreSQL** via environment variables in a **.env** file (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME).
- **Data Modeling:** At minimum **1 independent table**, **1 table with a 1:N relationship**, and **1 table with a 1:1 relationship**.
- **DDL File and Initial Data Load:** A .sql file with CREATE TABLE commands (primary/foreign keys) and INSERT INTO commands (minimum of **10 records per table**).

## 4. Version Control and Repository (Git/GitHub)

- **Naming Standard:** StudentName_3bim_ProjectName.
- **Collaboration:** Add the user rjhalmeman@gmail.com as a **collaborator**.
- **Required Files:** **.gitignore** (ignoring node_modules/ and .env) and **README.md** (documentation, database diagram, and execution guide).

## 5. Evaluation Criteria and Technical Review

|Criterion|Description|
|:--|:--|
|**Functionality and Requirements**|Application running without errors, with 4 pages, navigation, and **PostgreSQL** integration.|
|**Architecture and Code**|Organization into **routes/controllers**, use of **.env**, and correct modeling (**1:1** and **1:N**).|
|**Technical Defense**|Explanation of the **source code**, functions, and request/response flow.|
|**Live Modification**|Performing simple code changes or **SQL** queries requested during the defense.|