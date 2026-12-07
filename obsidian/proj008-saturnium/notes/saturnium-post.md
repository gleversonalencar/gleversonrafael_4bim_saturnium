|| post.html
<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

  

    <title>Manage Posts</title>

  

    <link rel="stylesheet" href="post.css">

    <link rel="stylesheet" href="../menu/menu.css">

  

    <link

        rel="shortcut icon"

        href="../../references/icon-manage-post.svg"

        type="image/svg"

    >

</head>

  

<body>

  

    <div class="page-container">

  

        <!-- Top Header Navigation -->

        <header class="top-header">

            <h1 class="page-title">Manage Posts</h1>

        </header>

  

        <!-- Main Content Area -->

        <main class="main-content">

  

            <!-- Left Card: Post Data Form -->

            <section class="card form-card">

  

                <div class="card-header">

                    <span class="card-icon">📝</span>

                    <h2>Post Data</h2>

                </div>

  

                <form id="postForm" class="post-form">

  

                    <!-- Post ID Input & Search Actions -->

                    <div class="form-group">

                        <label for="inputId_post">Post ID</label>

  

                        <input

                            type="number"

                            id="inputId_post"

                            placeholder="e.g. 101"

                            class="form-control"

                        >

                    </div>

  

                    <div class="action-buttons-grid">

  

                        <button

                            type="button"

                            id="btProcure"

                            class="btn btn-outline-primary"

                        >

                            🔍 Search

                        </button>

  

                        <button

                            type="button"

                            id="btInserir"

                            class="btn btn-outline-primary"

                            style="display: none;"

                        >

                            ➕ Insert

                        </button>

  

                        <button

                            type="button"

                            id="btAlterar"

                            class="btn btn-outline-primary"

                            style="display: none;"

                        >

                            ✏️ Alter

                        </button>

  

                        <button

                            type="button"

                            id="btExcluir"

                            class="btn btn-outline-danger"

                            style="display: none;"

                        >

                            🗑️ Delete

                        </button>

  

                    </div>

  

                    <!-- Searchable Creator Username Control -->

                    <div class="form-group">

  

                        <label for="inputSearch_username">

                            Creator Username

                        </label>

  

                        <div class="searchable-select-wrapper">

  

                            <input

                                type="text"

                                id="inputSearch_username"

                                class="form-control"

                                placeholder="Type to search account..."

                                autocomplete="off"

                                disabled

                            >

  

                            <input

                                type="hidden"

                                id="selectUnique_username"

                                name="username"

                            >

  

                            <div

                                id="dropdown_username_list"

                                class="custom-dropdown-list"

                                style="display: none;"

                            ></div>

  

                        </div>

  

                    </div>

  

                    <!-- Caption Textarea -->

                    <div class="form-group">

  

                        <label for="inputContent_post">

                            Caption

                        </label>

  

                        <textarea

                            id="inputContent_post"

                            rows="3"

                            placeholder="Write the post caption..."

                            class="form-control"

                            disabled

                        ></textarea>

  

                    </div>

  

                    <!-- Status / Notice Banner -->

                    <div id="divAviso" class="info-banner">

  

                        <span class="info-icon">ℹ️</span>

  

                        <span id="txtAviso">

                            Enter ID and click Search

                        </span>

  

                    </div>

  

                    <!-- Footer Control Buttons -->

                    <div class="form-footer-buttons">

  

                        <button

                            type="button"

                            id="btCancelar"

                            class="btn btn-secondary"

                        >

                            Cancel

                        </button>

  

                        <button

                            type="button"

                            id="btSalvar"

                            class="btn btn-primary"

                            style="display: none;"

                        >

                            💾 Save

                        </button>

  

                    </div>

  

                </form>

  

            </section>

  

            <!-- Right Card: Image Upload -->

            <section class="card image-card">

  

                <div class="card-header">

  

                    <span class="card-icon">🖼️</span>

  

                    <h2>Image of Post</h2>

  

                </div>

  

                <p class="subtitle">

                    (Click image to change)

                </p>

  

                <div

                    class="dropzone"

                    id="dropzoneArea"

                >

  

                    <div class="preview-container">

  

                        <img

                            id="imgPost"

                            src="http://localhost:3001/images/silhueta.png"

                            alt="Post Preview"

                        >

  

                    </div>

  

                    <div class="dropzone-text">

  

                        <p class="primary-text">

                            Click or drag image to upload

                        </p>

  

                        <p class="secondary-text">

                            PNG up to 5MB

                        </p>

  

                    </div>

  

                    <input

                        type="file"

                        id="inputImagem"

                        accept="image/*"

                        style="display: none;"

                        disabled

                    >

  

                </div>

  

            </section>

  

        </main>

  

        <!-- Bottom Card: Post List Table -->

        <section class="card table-card">

  

            <div class="table-header">

  

                <h2>Post List</h2>

  

            </div>

  

            <div class="table-wrapper">

  

                <table class="posts-table">

  

                    <thead>

  

                        <tr>

                            <th>ID</th>

                            <th>Caption</th>

                            <th>Creator</th>

                            <th>Image Ref</th>

                            <th class="text-center">Actions</th>

                        </tr>

  

                    </thead>

  

                    <tbody id="outputSaida">

                        <!-- Populated dynamically -->

                    </tbody>

  

                </table>

  

            </div>

  

        </section>

  

    </div>

  

    <script src="post.js"></script>

    <script src="../menu/menu.js"></script>

  

</body>

</html>

|| post.js
document.addEventListener("DOMContentLoaded", () => {

    const inputId = document.getElementById("inputId_post");

    const inputImgId = document.getElementById("inputImgId");

    const inputSearchUsername = document.getElementById("inputSearch_username");

    const selectUniqueUsername = document.getElementById("selectUnique_username");

    const dropdownUsernameList = document.getElementById("dropdown_username_list");

    const inputCaption = document.getElementById("inputContent_post");

    const imgPost = document.getElementById("imgPost");

    const inputImagem = document.getElementById("inputImagem");

    const dropzoneArea = document.getElementById("dropzoneArea");

  

    const btProcure = document.getElementById("btProcure");

    const btInserir = document.getElementById("btInserir");

    const btAlterar = document.getElementById("btAlterar");

    const btExcluir = document.getElementById("btExcluir");

    const btSalvar = document.getElementById("btSalvar");

    const btCancelar = document.getElementById("btCancelar");

  

    const divAviso = document.getElementById("divAviso");

    const txtAviso = document.getElementById("txtAviso");

    const outputSaida = document.getElementById("outputSaida");

  

    const API_POSTS_URL = "http://localhost:3001/posts";

    const API_ACCOUNTS_SEARCH_URL = "http://localhost:3001/posts/accounts/search";

    const DEFAULT_IMAGE_URL = "http://localhost:3001/images/silhueta.png";

  

    let currentOperation = null;

  

    init();

  

    async function init() {

        await loadPostsList();

        resetToInitialState();

        bindEvents();

    }

  

    function bindEvents() {

        btProcure.addEventListener("click", handleSearch);

        btInserir.addEventListener("click", handlePrepareInsert);

        btAlterar.addEventListener("click", handlePrepareUpdate);

        btExcluir.addEventListener("click", handleDelete);

        btSalvar.addEventListener("click", handleSave);

        btCancelar.addEventListener("click", resetToInitialState);

  

        inputSearchUsername.addEventListener("input", handleUsernameSearchInput);

        inputSearchUsername.addEventListener("focus", () => {

            if (inputSearchUsername.value.trim().length > 0) {

                dropdownUsernameList.style.display = "block";

            }

        });

  

        document.addEventListener("click", (e) => {

            if (!e.target.closest(".searchable-select-wrapper")) {

                dropdownUsernameList.style.display = "none";

            }

        });

  

        imgPost.addEventListener("click", () => {

            if (!inputImagem.disabled) inputImagem.click();

        });

        inputImagem.addEventListener("change", handleImageSelection);

  

        if (dropzoneArea) {

            dropzoneArea.addEventListener("dragover", (e) => e.preventDefault());

            dropzoneArea.addEventListener("drop", handleDropImage);

        }

    }

  

    function setBannerMessage(message, type = "info") {

        txtAviso.textContent = message;

        divAviso.className = `info-banner ${type}`;

    }

  

    function setInputsDisabled(disabled) {

        inputSearchUsername.disabled = disabled;

        inputCaption.disabled = disabled;

        inputImagem.disabled = disabled;

        if (inputImgId) inputImgId.disabled = true; // img_id is read-only / auto-generated

    }

  

    function resetToInitialState() {

        currentOperation = null;

  

        inputId.value = "";

        inputId.disabled = false;

  

        if (inputImgId) inputImgId.value = "";

  

        inputSearchUsername.value = "";

        selectUniqueUsername.value = "";

        dropdownUsernameList.innerHTML = "";

        dropdownUsernameList.style.display = "none";

  

        inputCaption.value = "";

        inputImagem.value = "";

        imgPost.src = DEFAULT_IMAGE_URL;

  

        setInputsDisabled(true);

  

        btProcure.style.display = "inline-flex";

        btInserir.style.display = "none";

        btAlterar.style.display = "none";

        btExcluir.style.display = "none";

        btSalvar.style.display = "none";

        btCancelar.style.display = "none";

  

        setBannerMessage("Enter Post ID and click Search");

    }

  

    async function handleUsernameSearchInput(e) {

        const query = e.target.value.trim();

        selectUniqueUsername.value = "";

  

        if (query.length === 0) {

            dropdownUsernameList.innerHTML = "";

            dropdownUsernameList.style.display = "none";

            return;

        }

  

        try {

            const response = await fetch(`${API_ACCOUNTS_SEARCH_URL}?q=${encodeURIComponent(query)}`);

            if (!response.ok) throw new Error("Search failed");

  

            const accounts = await response.json();

            renderUsernameDropdown(accounts);

        } catch (error) {

            console.error(error);

        }

    }

  

    function renderUsernameDropdown(accounts) {

        dropdownUsernameList.innerHTML = "";

  

        if (accounts.length === 0) {

            const emptyItem = document.createElement("div");

            emptyItem.className = "dropdown-item-empty";

            emptyItem.textContent = "No accounts found";

            dropdownUsernameList.appendChild(emptyItem);

        } else {

            accounts.forEach(acc => {

                const item = document.createElement("div");

                item.className = "dropdown-item";

                item.textContent = `${acc.username} (${acc.name})`;

                item.addEventListener("click", () => {

                    inputSearchUsername.value = acc.username;

                    selectUniqueUsername.value = acc.username;

                    dropdownUsernameList.style.display = "none";

                });

                dropdownUsernameList.appendChild(item);

            });

        }

  

        dropdownUsernameList.style.display = "block";

    }

  

    async function loadPostsList() {

        try {

            const response = await fetch(API_POSTS_URL);

            if (!response.ok) throw new Error("Failed to fetch post list");

            const posts = await response.json();

  

            renderTable(posts);

        } catch (error) {

            console.error(error);

            outputSaida.innerHTML = `<tr><td colspan="5" class="text-center">Failed to load posts.</td></tr>`;

        }

    }

  

    function renderTable(posts) {

        if (!posts || posts.length === 0) {

            outputSaida.innerHTML = `<tr><td colspan="5" class="text-center">No posts registered yet.</td></tr>`;

            return;

        }

  

        outputSaida.innerHTML = posts.map(post => `

            <tr>

                <td>${post.id_post}</td>

                <td class="font-medium">${escapeHTML(post.title_post || '')}</td>

                <td>${escapeHTML(post.username || '')}</td>

                <td>IMG_${String(post.img_id).padStart(3, '0')}</td>

                <td class="text-center">

                    <button type="button" class="btn-icon" onclick="selectPostForEdit(${post.id_post})">✏️</button>

                    <button type="button" class="btn-icon btn-icon-danger" onclick="quickDeletePost(${post.id_post})">🗑️</button>

                </td>

            </tr>

        `).join("");

    }

  

    async function handleSearch() {

        const id = inputId.value.trim();

        if (!id) {

            setBannerMessage("Please enter a Post ID first.", "error");

            return;

        }

  

        if(isNaN(id) || id < 0)

        {

            setBannerMessage("Please insert a valid post id.", "error");

            return;

        }

  

        try {

            const response = await fetch(`${API_POSTS_URL}/${id}`);

            if (response.status === 404) {

                setInputsDisabled(false);

                inputId.disabled = true;

  

                imgPost.src = DEFAULT_IMAGE_URL;

  

                btProcure.style.display = "none";

                btInserir.style.display = "inline-flex";

                btAlterar.style.display = "none";

                btExcluir.style.display = "none";

                btCancelar.style.display = "inline-flex";

  

                setBannerMessage("Post ID not found. Click Insert to create a new post.");

                return;

            }

  

            if (!response.ok) throw new Error("Server error");

  

            const post = await response.json();

  

            if (inputImgId) inputImgId.value = post.img_id;

  

            inputSearchUsername.value = post.username || "";

            selectUniqueUsername.value = post.username || "";

            inputCaption.value = post.title_post || "";

  

            imgPost.onerror = () => {

                imgPost.src = DEFAULT_IMAGE_URL;

                imgPost.onerror = null;

            };

            imgPost.src = `http://localhost:3001/images/${post.img_id}.png?t=${Date.now()}`;

  

            inputId.disabled = true;

            setInputsDisabled(true);

  

            btProcure.style.display = "none";

            btInserir.style.display = "none";

            btAlterar.style.display = "inline-flex";

            btExcluir.style.display = "inline-flex";

            btCancelar.style.display = "inline-flex";

  

            setBannerMessage("Found post in database. You can Alter or Delete.");

  

        } catch (error) {

            console.error(error);

            setBannerMessage("Error searching for post.", "error");

        }

    }

  

    function handlePrepareInsert() {

        currentOperation = "insert";

        btInserir.style.display = "none";

        btSalvar.style.display = "inline-flex";

        setBannerMessage("Select username, fill caption, choose an image, and click Save.");

    }

  

    function handlePrepareUpdate() {

        currentOperation = "update";

        setInputsDisabled(false);

  

        btAlterar.style.display = "none";

        btExcluir.style.display = "none";

        btSalvar.style.display = "inline-flex";

  

        setBannerMessage("Modify fields and click Save.");

    }

  

    async function handleSave() {

        const id_post = inputId.value.trim();

        const username = selectUniqueUsername.value.trim() || inputSearchUsername.value.trim();

        const title_post = inputCaption.value.trim();

  

        // Ensure all 4 required fields are present on the frontend before sending

        if (!id_post || !username || !title_post) {

            setBannerMessage("Please specify a Post ID, Username, and Caption.", "error");

            return;

        }

  

        if (currentOperation === "insert" && !inputImagem.files[0]) {

            setBannerMessage("An image file is required when creating a post.", "error");

            return;

        }

  

        const formData = new FormData();

        formData.append("post_id", id_post);

        formData.append("username", username);

        formData.append("title_post", title_post);

  

        if (inputImagem.files[0]) {

            formData.append("image", inputImagem.files[0]);

        }

  

        try {

            let response;

            if (currentOperation === "insert") {

                response = await fetch(API_POSTS_URL, {

                    method: "POST",

                    body: formData

                });

            } else if (currentOperation === "update") {

                response = await fetch(`${API_POSTS_URL}/${id_post}`, {

                    method: "PUT",

                    body: formData

                });

            }

  

            if (!response.ok) {

                const errData = await response.json();

                throw new Error(errData.message || "Operation failed");

            }

  

            await loadPostsList();

            resetToInitialState();

            setBannerMessage("Post saved successfully!");

        } catch (error) {

            console.error(error);

            setBannerMessage(`Failed to save post: ${error.message}`, "error");

        }

    }

  

    async function handleDelete() {

        const id_post = inputId.value.trim();

        if (!confirm(`Are you sure you want to delete post #${id_post}?`)) return;

  

        try {

            const response = await fetch(`${API_POSTS_URL}/${id_post}`, {

                method: "DELETE"

            });

  

            if (!response.ok) throw new Error("Delete failed");

  

            await loadPostsList();

            resetToInitialState();

            setBannerMessage(`Post #${id_post} deleted successfully!`);

  

        } catch (error) {

            console.error(error);

            setBannerMessage("Failed to delete post.", "error");

        }

    }

  

    function handleImageSelection(event) {

        const file = event.target.files[0];

        if (file) {

            imgPost.src = URL.createObjectURL(file);

        }

    }

  

    function handleDropImage(event) {

        event.preventDefault();

        if (inputImagem.disabled) return;

  

        if (event.dataTransfer.files && event.dataTransfer.files[0]) {

            inputImagem.files = event.dataTransfer.files;

            handleImageSelection({ target: inputImagem });

        }

    }

  

    window.selectPostForEdit = (id) => {

        inputId.value = id;

        handleSearch();

    };

  

    window.quickDeletePost = (id) => {

        inputId.value = id;

        handleDelete();

    };

  

    function escapeHTML(str) {

        return str.replace(/[&<>'"]/g,

            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)

        );

    }

});

|| post.css
/* ==========================================================

   SATURNIUM — DISCOVERY MANAGEMENT CONSOLE

  

   Visual direction:

   - deep Saturnium navy

   - spacecraft POV

   - geometric / painterly surfaces

   - restrained lavender and warm-white accents

   - no visible person

   - no generic admin-dashboard appearance

========================================================== */

  

@import url("https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;600;700&display=swap");

  
  

/* ==========================================================

   RESET

========================================================== */

  

* {

    box-sizing: border-box;

    margin: 0;

    padding: 0;

}

  

html {

    min-height: 100%;

}

  

body {

    position: relative;

  

    min-height: 100vh;

  

    padding: 0 !important;

  

    background-color: #081226;

  

    color: #FFFFFF;

  

    font-family: "Roboto", sans-serif;

    font-weight: 400;

  

    overflow-x: hidden;

  

    -webkit-font-smoothing: antialiased;

}

  
  

/* ==========================================================

   SPACECRAFT POV BACKGROUND

========================================================== */

  

body::before {

    content: "";

  

    position: fixed;

  

    inset: 0;

  

    z-index: -5;

  

    background-color: #081226;

  

    background-image:

        linear-gradient(

            180deg,

            rgba(6, 15, 33, 0.20),

            rgba(6, 15, 33, 0.72)

        ),

        url("../../references/discoveries-cockpit-background.png");

  

    background-position: center;

    background-repeat: no-repeat;

    background-size: cover;

  

    pointer-events: none;

}

  
  

/* ==========================================================

   LOWER COCKPIT DARKENING

========================================================== */

  

body::after {

    content: "";

  

    position: fixed;

  

    left: 0;

    right: 0;

    bottom: 0;

  

    height: 19vh;

  

    z-index: -3;

  

    background:

        linear-gradient(

            180deg,

            rgba(8, 18, 38, 0),

            rgba(8, 18, 38, 0.92) 72%

        );

  

    pointer-events: none;

}

  
  

/* ==========================================================

   MAIN PAGE FRAME

========================================================== */

  

.page-container {

    width: min(1180px, calc(100% - 48px));

  

    margin: 0 auto;

  

    padding: 70px 0 110px;

  

    display: flex;

    flex-direction: column;

  

    gap: 22px;

  

    position: relative;

  

    z-index: 1;

}

  
  

/* ==========================================================

   TOP HEADER

========================================================== */

  

.top-header {

    display: flex;

  

    align-items: flex-end;

  

    min-height: 68px;

  

    padding: 0 8px 8px;

  

    border-bottom: 1px solid rgba(255, 255, 255, 0.10);

  

    position: relative;

}

  

.top-header::before {

    content: "";

  

    width: 9px;

    height: 30px;

  

    margin-right: 14px;

  

    border-left: 3px solid #B8A9D9;

    border-bottom: 3px solid #B8A9D9;

  

    opacity: 0.9;

}

  

.page-title {

    color: #FFFFFF;

  

    font-size: clamp(28px, 3vw, 42px);

  

    line-height: 1;

  

    font-weight: 500;

  

    letter-spacing: -0.8px;

}

  
  

/* ==========================================================

   MAIN MANAGEMENT AREA

========================================================== */

  

.main-content {

    display: grid;

  

    grid-template-columns:

        minmax(0, 1.08fr)

        minmax(0, 0.92fr);

  

    gap: 22px;

  

    align-items: stretch;

}

  
  

/* ==========================================================

   CARD SYSTEM

========================================================== */

  

.card {

    position: relative;

  

    background:

        linear-gradient(

            145deg,

            rgba(19, 34, 65, 0.90),

            rgba(8, 19, 40, 0.88)

        );

  

    border: 1px solid rgba(194, 187, 219, 0.16);

  

    border-radius: 18px;

  

    box-shadow:

        0 20px 55px rgba(0, 0, 0, 0.20);

  

    overflow: visible;

}

  

.card::before {

    content: "";

  

    position: absolute;

  

    top: -1px;

    left: 24px;

  

    width: 42px;

    height: 3px;

  

    background: #9E8EC7;

  

    opacity: 0.85;

  

    border-radius: 0 0 3px 3px;

}

  
  

/* ==========================================================

   POST DATA CARD

  

   Explicit internal breathing room.

========================================================== */

  

.form-card {

    padding: 25px 27px 27px;

}

  
  

/* ==========================================================

   IMAGE CARD

  

   Same visual breathing room as the Post Data card.

========================================================== */

  

.image-card {

    min-height: 100%;

  

    padding: 25px 27px 27px;

}

  
  

/* ==========================================================

   CARD HEADER

========================================================== */

  

.card-header {

    min-height: 52px;

  

    display: flex;

    align-items: center;

  

    gap: 12px;

  

    margin-bottom: 22px;

  

    padding-bottom: 14px;

  

    border-bottom: 1px solid rgba(255, 255, 255, 0.08);

}

  

.card-header h2 {

    color: #FFFFFF;

  

    font-size: 17px;

  

    line-height: 22px;

  

    font-weight: 500;

  

    letter-spacing: 0.1px;

}

  
  

/* ==========================================================

   CARD ICONS

========================================================== */

  

.card-icon {

    width: 31px;

    height: 31px;

  

    position: relative;

  

    flex-shrink: 0;

  

    display: flex;

    align-items: center;

    justify-content: center;

  

    color: transparent;

  

    font-size: 0;

  

    border: 1px solid rgba(201, 191, 227, 0.32);

  

    border-radius: 9px;

  

    background: rgba(255, 255, 255, 0.035);

}

  
  

/* Form icon */

  

.form-card .card-icon::before {

    content: "";

  

    width: 12px;

    height: 15px;

  

    border: 1px solid #C9C0DE;

  

    border-radius: 2px;

  

    box-shadow:

        inset 0 4px 0 rgba(201, 192, 222, 0.12);

}

  
  

/* Image icon */

  

.image-card .card-icon::before {

    content: "";

  

    width: 16px;

    height: 13px;

  

    border: 1px solid #C9C0DE;

  

    border-radius: 3px;

}

  

.image-card .card-icon::after {

    content: "";

  

    position: absolute;

  

    width: 4px;

    height: 4px;

  

    border-radius: 50%;

  

    background: #C9C0DE;

  

    top: 8px;

    right: 7px;

}

  
  

/* ==========================================================

   FORM

========================================================== */

  

.post-form {

    display: flex;

  

    flex-direction: column;

}

  

.form-group {

    display: flex;

  

    flex-direction: column;

  

    gap: 7px;

  

    margin-bottom: 18px;

}

  

.form-group label {

    color: #BFC7DA;

  

    font-size: 12px;

  

    line-height: 16px;

  

    font-weight: 500;

  

    letter-spacing: 0.55px;

  

    text-transform: uppercase;

}

  
  

/* ==========================================================

   INPUTS

========================================================== */

  

.form-control {

    width: 100%;

  

    min-height: 46px;

  

    padding: 11px 14px;

  

    color: #F4F2F8;

  

    background: rgba(4, 13, 29, 0.68);

  

    border: 1px solid rgba(190, 187, 211, 0.18);

  

    border-radius: 10px;

  

    outline: none;

  

    font-family: "Roboto", sans-serif;

  

    font-size: 14px;

  

    font-weight: 400;

  

    transition:

        border-color 0.2s ease,

        background-color 0.2s ease,

        box-shadow 0.2s ease;

}

  

.form-control::placeholder {

    color: rgba(197, 204, 220, 0.38);

}

  

.form-control:hover {

    border-color: rgba(190, 187, 211, 0.30);

}

  

.form-control:focus {

    border-color: rgba(178, 164, 212, 0.72);

  

    background: rgba(8, 18, 38, 0.86);

  

    box-shadow:

        0 0 0 3px rgba(139, 121, 181, 0.10);

}

  

.form-control:disabled {

    color: rgba(213, 218, 230, 0.40);

  

    background: rgba(4, 12, 27, 0.44);

  

    border-color: rgba(190, 187, 211, 0.10);

  

    cursor: not-allowed;

}

  

textarea.form-control {

    min-height: 96px;

  

    resize: vertical;

}

  
  

/* ==========================================================

   SEARCHABLE ACCOUNT DROPDOWN

========================================================== */

  

.searchable-select-wrapper {

    position: relative;

  

    width: 100%;

}

  

.custom-dropdown-list {

    position: absolute;

  

    top: calc(100% + 7px);

  

    left: 0;

    right: 0;

  

    max-height: 190px;

  

    overflow-y: auto;

  

    padding: 5px;

  

    background: #0B1830;

  

    border: 1px solid rgba(190, 187, 211, 0.22);

  

    border-radius: 11px;

  

    box-shadow:

        0 18px 35px rgba(0, 0, 0, 0.35);

  

    z-index: 100;

}

  

.dropdown-item {

    padding: 10px 11px;

  

    color: #DDE3F1;

  

    border-radius: 7px;

  

    font-size: 13px;

  

    cursor: pointer;

  

    transition:

        background-color 0.15s ease,

        color 0.15s ease;

}

  

.dropdown-item:hover {

    color: #FFFFFF;

  

    background: rgba(151, 136, 191, 0.15);

}

  

.dropdown-item-empty {

    padding: 11px;

  

    color: #8993A8;

  

    text-align: center;

  

    font-size: 13px;

  

    font-style: italic;

}

  
  

/* ==========================================================

   ACTION BUTTONS

========================================================== */

  

.action-buttons-grid {

    display: flex;

  

    flex-wrap: wrap;

  

    gap: 8px;

  

    margin-bottom: 20px;

}

  

.btn {

    min-height: 40px;

  

    padding: 9px 15px;

  

    display: inline-flex;

    align-items: center;

    justify-content: center;

  

    gap: 6px;

  

    border-radius: 9px;

  

    font-family: "Roboto", sans-serif;

  

    font-size: 13px;

  

    font-weight: 500;

  

    letter-spacing: 0.1px;

  

    cursor: pointer;

  

    transition:

        background-color 0.18s ease,

        border-color 0.18s ease,

        color 0.18s ease,

        transform 0.18s ease;

  

    outline: none;

}

  

.btn:hover {

    transform: translateY(-1px);

}

  

.btn:active {

    transform: translateY(0);

}

  
  

/* Search / Insert / Alter */

  

.btn-outline-primary {

    color: #DAD2EC;

  

    background: rgba(154, 138, 194, 0.06);

  

    border: 1px solid rgba(166, 149, 205, 0.35);

}

  

.btn-outline-primary:hover {

    color: #FFFFFF;

  

    background: rgba(154, 138, 194, 0.15);

  

    border-color: rgba(181, 165, 216, 0.62);

}

  
  

/* Delete */

  

.btn-outline-danger {

    color: #E0B6B6;

  

    background: rgba(163, 78, 78, 0.05);

  

    border: 1px solid rgba(184, 101, 101, 0.34);

}

  

.btn-outline-danger:hover {

    color: #F1CCCC;

  

    background: rgba(163, 78, 78, 0.14);

  

    border-color: rgba(205, 121, 121, 0.60);

}

  
  

/* Save */

  

.btn-primary {

    flex: 1;

  

    color: #10182B;

  

    background: #E6E0EE;

  

    border: 1px solid #E6E0EE;

}

  

.btn-primary:hover {

    background: #FFFFFF;

  

    border-color: #FFFFFF;

}

  
  

/* Cancel */

  

.btn-secondary {

    flex: 1;

  

    color: #CBD2E1;

  

    background: rgba(255, 255, 255, 0.035);

  

    border: 1px solid rgba(190, 187, 211, 0.20);

}

  

.btn-secondary:hover {

    color: #FFFFFF;

  

    background: rgba(255, 255, 255, 0.08);

  

    border-color: rgba(190, 187, 211, 0.34);

}

  
  

/* ==========================================================

   STATUS PANEL

========================================================== */

  

.info-banner {

    min-height: 46px;

  

    display: flex;

    align-items: center;

  

    gap: 10px;

  

    margin-top: 3px;

    margin-bottom: 18px;

  

    padding: 10px 13px;

  

    color: #C8C0DA;

  

    background: rgba(139, 121, 181, 0.075);

  

    border: 1px solid rgba(161, 145, 197, 0.18);

  

    border-radius: 10px;

  

    font-size: 13px;

  

    line-height: 19px;

}

  

.info-icon {

    width: 20px;

    height: 20px;

  

    display: flex;

    align-items: center;

    justify-content: center;

  

    flex-shrink: 0;

  

    color: #B7A7D1;

  

    border: 1px solid rgba(183, 167, 209, 0.45);

  

    border-radius: 50%;

  

    font-size: 11px;

}

  

.info-banner.error {

    color: #E0B7B7;

  

    background: rgba(163, 78, 78, 0.09);

  

    border-color: rgba(184, 101, 101, 0.24);

}

  

.info-banner.error .info-icon {

    color: #D59C9C;

  

    border-color: rgba(213, 156, 156, 0.45);

}

  
  

/* ==========================================================

   FORM FOOTER

========================================================== */

  

.form-footer-buttons {

    display: flex;

  

    gap: 9px;

  

    width: 100%;

}

  
  

/* ==========================================================

   IMAGE / DISCOVERY PREVIEW

========================================================== */

  

.subtitle {

    margin-top: -12px;

  

    margin-bottom: 18px;

  

    color: #8F99AF;

  

    font-size: 12px;

  

    line-height: 18px;

}

  

.dropzone {

    min-height: 370px;

  

    padding: 22px;

  

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

  

    text-align: center;

  

    background:

        linear-gradient(

            145deg,

            rgba(7, 17, 36, 0.66),

            rgba(14, 26, 50, 0.44)

        );

  

    border: 1px dashed rgba(186, 176, 208, 0.28);

  

    border-radius: 14px;

  

    cursor: pointer;

  

    transition:

        border-color 0.2s ease,

        background-color 0.2s ease;

}

  

.dropzone:hover {

    background:

        linear-gradient(

            145deg,

            rgba(17, 29, 54, 0.78),

            rgba(19, 32, 59, 0.58)

        );

  

    border-color: rgba(186, 176, 208, 0.50);

}

  
  

/* ==========================================================

   IMAGE PREVIEW

========================================================== */

  

.preview-container {

    width: min(250px, 75%);

  

    aspect-ratio: 4 / 3;

  

    margin-bottom: 22px;

  

    overflow: hidden;

  

    display: flex;

    align-items: center;

    justify-content: center;

  

    background: #071126;

  

    border: 1px solid rgba(190, 184, 209, 0.18);

  

    border-radius: 11px;

  

    box-shadow:

        0 14px 32px rgba(0, 0, 0, 0.28);

}

  

.preview-container img {

    width: 100%;

    height: 100%;

  

    display: block;

  

    object-fit: cover;

}

  
  

/* ==========================================================

   DROPZONE TEXT

========================================================== */

  

.dropzone-text {

    text-align: center;

}

  

.dropzone-text .primary-text {

    color: #DDE1EC;

  

    font-size: 13px;

  

    line-height: 19px;

  

    font-weight: 500;

}

  

.dropzone-text .secondary-text {

    margin-top: 5px;

  

    color: #7F899D;

  

    font-size: 11px;

  

    line-height: 16px;

}

  
  

/* ==========================================================

   POST LIST / DISCOVERY REGISTRY

========================================================== */

  

.table-card {

    padding: 22px 24px 25px;

}

  

.table-header {

    display: flex;

    align-items: center;

    justify-content: space-between;

  

    margin-bottom: 15px;

}

  

.table-header h2 {

    color: #FFFFFF;

  

    font-size: 17px;

  

    line-height: 22px;

  

    font-weight: 500;

}

  
  

/* ==========================================================

   TABLE

========================================================== */

  

.table-wrapper {

    width: 100%;

  

    overflow-x: auto;

  

    border: 1px solid rgba(190, 187, 211, 0.12);

  

    border-radius: 11px;

  

    background: rgba(3, 12, 27, 0.35);

}

  

.posts-table {

    width: 100%;

  

    border-collapse: collapse;

  

    text-align: left;

  

    font-size: 13px;

}

  

.posts-table th {

    padding: 12px 13px;

  

    color: #8993A8;

  

    background: rgba(255, 255, 255, 0.025);

  

    border-bottom: 1px solid rgba(190, 187, 211, 0.12);

  

    font-size: 11px;

  

    line-height: 16px;

  

    font-weight: 500;

  

    letter-spacing: 0.55px;

  

    text-transform: uppercase;

  

    white-space: nowrap;

}

  

.posts-table td {

    padding: 13px;

  

    color: #CDD4E2;

  

    border-bottom: 1px solid rgba(190, 187, 211, 0.08);

  

    vertical-align: middle;

}

  

.posts-table tbody tr {

    transition:

        background-color 0.16s ease;

}

  

.posts-table tbody tr:hover {

    background: rgba(151, 136, 191, 0.055);

}

  

.posts-table tr:last-child td {

    border-bottom: none;

}

  

.font-medium {

    color: #F0EDF5;

  

    font-weight: 500;

}

  

.text-center {

    text-align: center;

}

  
  

/* ==========================================================

   TABLE ACTIONS

========================================================== */

  

.btn-icon {

    width: 32px;

    height: 30px;

  

    padding: 0;

  

    margin: 0 2px;

  

    color: #C9C0DD;

  

    background: rgba(255, 255, 255, 0.035);

  

    border: 1px solid rgba(190, 187, 211, 0.16);

  

    border-radius: 7px;

  

    cursor: pointer;

  

    font-size: 13px;

  

    transition:

        color 0.18s ease,

        background-color 0.18s ease,

        border-color 0.18s ease;

}

  

.btn-icon:hover {

    color: #FFFFFF;

  

    background: rgba(151, 136, 191, 0.12);

  

    border-color: rgba(190, 177, 215, 0.35);

}

  

.btn-icon-danger {

    color: #D0A3A3;

}

  

.btn-icon-danger:hover {

    color: #E7BDBD;

  

    background: rgba(163, 78, 78, 0.12);

  

    border-color: rgba(184, 101, 101, 0.38);

}

  
  

/* ==========================================================

   FOCUS

========================================================== */

  

:focus-visible {

    outline: 2px solid rgba(225, 220, 238, 0.85);

  

    outline-offset: 3px;

}

  
  

/* ==========================================================

   SCROLLBAR

========================================================== */

  

::-webkit-scrollbar {

    width: 8px;

    height: 8px;

}

  

::-webkit-scrollbar-track {

    background: #071126;

}

  

::-webkit-scrollbar-thumb {

    background: rgba(174, 165, 198, 0.35);

  

    border-radius: 999px;

}

  

::-webkit-scrollbar-thumb:hover {

    background: rgba(174, 165, 198, 0.52);

}

  
  

/* ==========================================================

   1366 × 768 / SMALL DESKTOP

==========================================================

  

   The menu occupies approximately 238px on the left.

   At 1920px there is enough room for the centered console.

  

   At smaller desktop widths, the console is intentionally

   shifted into the available area instead of sitting beneath

   the floating menu.

========================================================== */

  

@media (max-width: 1450px) and (min-width: 901px) {

  

    .page-container {

        width: calc(100% - 270px);

  

        max-width: 1180px;

  

        margin-left: 270px;

        margin-right: 24px;

  

        padding-top: 46px;

        padding-bottom: 80px;

  

        gap: 18px;

    }

  

    .top-header {

        min-height: 58px;

  

        padding-bottom: 7px;

    }

  

    .top-header::before {

        width: 8px;

        height: 27px;

  

        margin-right: 12px;

    }

  

    .page-title {

        font-size: 34px;

    }

  

    .main-content {

        gap: 16px;

    }

  

    .form-card,

    .image-card {

        padding: 20px 21px 22px;

    }

  

    .card-header {

        min-height: 45px;

  

        margin-bottom: 17px;

  

        padding-bottom: 11px;

    }

  

    .card-header h2 {

        font-size: 16px;

    }

  

    .card-icon {

        width: 29px;

        height: 29px;

    }

  

    .form-group {

        margin-bottom: 14px;

  

        gap: 6px;

    }

  

    .form-control {

        min-height: 42px;

  

        padding: 9px 12px;

  

        font-size: 13px;

    }

  

    textarea.form-control {

        min-height: 78px;

    }

  

    .action-buttons-grid {

        gap: 6px;

  

        margin-bottom: 14px;

    }

  

    .btn {

        min-height: 36px;

  

        padding: 7px 11px;

  

        font-size: 12px;

    }

  

    .info-banner {

        min-height: 40px;

  

        margin-bottom: 13px;

  

        padding: 8px 10px;

  

        font-size: 12px;

    }

  

    .dropzone {

        min-height: 300px;

  

        padding: 17px;

    }

  

    .preview-container {

        width: min(205px, 72%);

  

        margin-bottom: 15px;

    }

  

    .dropzone-text .primary-text {

        font-size: 12px;

    }

  

    .dropzone-text .secondary-text {

        font-size: 10px;

    }

  

    .table-card {

        padding: 18px 20px 21px;

    }

}

  
  

/* ==========================================================

   MEDIUM / TABLET

========================================================== */

  

@media (max-width: 900px) {

  

    .page-container {

        width: min(920px, calc(100% - 40px));

  

        margin: 0 auto;

  

        padding-top: 55px;

    }

  

    .main-content {

        grid-template-columns: 1fr;

    }

  

    .image-card {

        min-height: auto;

    }

  

    .dropzone {

        min-height: 310px;

    }

}

  
  

/* ==========================================================

   MOBILE

========================================================== */

  

@media (max-width: 700px) {

  

    .page-container {

        width: calc(100% - 28px);

  

        padding:

            28px 0 70px;

  

        gap: 16px;

    }

  

    .top-header {

        min-height: 54px;

  

        padding-left: 4px;

    }

  

    .top-header::before {

        width: 7px;

        height: 24px;

  

        margin-right: 10px;

    }

  

    .page-title {

        font-size: 27px;

    }

  

    .card {

        border-radius: 14px;

    }

  

    .form-card,

    .image-card {

        padding: 18px 18px 20px;

    }

  

    .card-header {

        margin-bottom: 18px;

    }

  

    .card-header h2 {

        font-size: 16px;

    }

  

    .form-group {

        margin-bottom: 15px;

    }

  

    .action-buttons-grid {

        gap: 7px;

    }

  

    .btn {

        min-height: 39px;

  

        padding: 8px 12px;

  

        font-size: 12px;

    }

  

    .dropzone {

        min-height: 270px;

  

        padding: 18px;

    }

  

    .preview-container {

        width: min(220px, 82%);

    }

  

    .table-card {

        padding: 18px;

    }

  

    .posts-table {

        min-width: 680px;

    }

}

  
  

/* ==========================================================

   REDUCED MOTION

========================================================== */

  

@media (prefers-reduced-motion: reduce) {

  

    *,

    *::before,

    *::after {

        transition: none !important;

    }

}