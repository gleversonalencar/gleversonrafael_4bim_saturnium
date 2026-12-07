|| menu.html
<nav class="sidebar-menu">

    <div class="logo-container">

        <a href="home.html">

            <img src="../../references/linkin-panda.png" alt="LINKIN Logo" class="brand-logo" />

        </a>

    </div>

  

    <ul class="nav-list">

        <li class="nav-item">

            <a href="home.html" class="nav-link" id="nav-home">

                <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">

                    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>

                </svg>

                <span class="nav-text">Home</span>

            </a>

        </li>

        <li class="nav-item">

            <a href="../post/post.html" class="nav-link" id="nav-create">

                <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">

                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>

                    <line x1="12" y1="8" x2="12" y2="16"></line>

                    <line x1="8" y1="12" x2="16" y2="12"></line>

                </svg>

                <span class="nav-text">Manage Posts</span>

            </a>

        </li>

  

        <li class="nav-item">

            <a href="../account/account.html" class="nav-link" id="nav-create">

                <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">

                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>

                    <line x1="12" y1="8" x2="12" y2="16"></line>

                    <line x1="8" y1="12" x2="16" y2="12"></line>

                </svg>

                <span class="nav-text">Manage Users</span>

            </a>

        </li>

  

    </ul>

</nav>


|| menu.js
document.addEventListener("DOMContentLoaded", async () => {

    try {

        // Fetch and load menu.html dynamically

        const response = await fetch("../menu/menu.html");

        if (!response.ok) throw new Error("Could not load menu component.");

  

        const menuHTML = await response.text();

        // Inject menu at the beginning of body

        document.body.insertAdjacentHTML("afterbegin", menuHTML);

        document.body.classList.add("has-sidebar");

  

        // Highlight active route based on current path

        const currentPath = window.location.pathname.split("/").pop();

        const navHome = document.getElementById("nav-home");

        const navCreate = document.getElementById("nav-create");

  

        if (currentPath === "post.html") {

            if (navCreate) navCreate.classList.add("active");

        } else {

            // Default to Home for home.html or index/root

            if (navHome) navHome.classList.add("active");

        }

    } catch (error) {

        console.error("Error loading navigation menu:", error);

    }

});

|| menu.css
/* Sidebar Menu Layout */

.sidebar-menu {

    position: fixed;

    top: 0;

    left: 0;

    height: 100vh;

    width: 245px;

    border-right: 1px solid #dbdbdb;

    background-color: #ffffff;

    display: flex;

    flex-direction: column;

    padding: 24px 12px 20px 12px;

    box-sizing: border-box;

    z-index: 1000;

}

  

/* Brand Logo Styling */

.logo-container {

    padding: 12px 12px 30px 12px;

}

  

.brand-logo {

    height: 48px;

    width: auto;

    object-fit: contain;

    display: block;

}

  

/* Navigation List */

.nav-list {

    list-style: none;

    padding: 0;

    margin: 0;

    display: flex;

    flex-direction: column;

    gap: 8px;

}

  

.nav-item {

    width: 100%;

}

  

.nav-link {

    display: flex;

    align-items: center;

    padding: 12px;

    text-decoration: none;

    color: #000000;

    border-radius: 8px;

    transition: background-color 0.2s ease, font-weight 0.2s ease;

}

  

.nav-link:hover {

    background-color: #f2f2f2;

}

  

.nav-link.active {

    font-weight: 700;

}

  

.nav-icon {

    width: 24px;

    height: 24px;

    margin-right: 16px;

    flex-shrink: 0;

}

  

.nav-text {

    font-size: 16px;

    line-height: 24px;

}

  

/* Adjust page content when sidebar is present */

body.has-sidebar {

    padding-left: 245px;

}