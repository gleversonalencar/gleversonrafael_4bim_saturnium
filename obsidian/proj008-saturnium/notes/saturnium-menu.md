|| menu.html
<nav class="sidebar-menu">

  

    <div class="logo-container">

  

        <a

            href="../linkin/linkin.html"

            class="brand-link"

            aria-label="Saturnium"

        >

            <div

                class="brand-logo"

                aria-hidden="true"

            ></div>

        </a>

  

    </div>

  

    <ul class="nav-list">

  

        <li class="nav-item">

  

            <a

                href="../home/home.html"

                class="nav-link"

                id="nav-home"

            >

  

                <div class="nav-icon-container">

                    <div

                        class="nav-icon-img icon-universe"

                        aria-hidden="true"

                    ></div>

                </div>

  

                <span class="nav-text">

                    Universe

                </span>

  

            </a>

  

        </li>

  

        <li class="nav-item">

  

            <a

                href="../post/post.html"

                class="nav-link"

                id="nav-posts"

            >

  

                <div class="nav-icon-container">

                    <div

                        class="nav-icon-img icon-discoveries"

                        aria-hidden="true"

                    ></div>

                </div>

  

                <span class="nav-text">

                    Discoveries

                </span>

  

            </a>

  

        </li>

  

        <li class="nav-item">

  

            <a

                href="../account/account.html"

                class="nav-link"

                id="nav-accounts"

            >

  

                <div class="nav-icon-container">

                    <div

                        class="nav-icon-img icon-planets"

                        aria-hidden="true"

                    ></div>

                </div>

  

                <span class="nav-text">

                    Planets

                </span>

  

            </a>

  

        </li>

  

    </ul>

  

</nav>


|| menu.js
document.addEventListener("DOMContentLoaded", async () => {

  

    try {

  

        const response = await fetch("../menu/menu.html");

  

        if (!response.ok) {

            throw new Error("Could not load menu component.");

        }

  

        const menuHTML = await response.text();

  

        document.body.insertAdjacentHTML(

            "afterbegin",

            menuHTML

        );

  

        document.body.classList.add("has-sidebar");

  

        const currentPath =

            window.location.pathname

                .split("/")

                .pop();

  

        const navHome =

            document.getElementById("nav-home");

  

        const navPosts =

            document.getElementById("nav-posts");

  

        const navAccounts =

            document.getElementById("nav-accounts");

  

        if (currentPath === "post.html") {

  

            if (navPosts) {

                navPosts.classList.add("active");

            }

  

        } else if (currentPath === "account.html") {

  

            if (navAccounts) {

                navAccounts.classList.add("active");

            }

  

        } else {

  

            if (navHome) {

                navHome.classList.add("active");

            }

        }

  

    } catch (error) {

  

        console.error(

            "Error loading navigation menu:",

            error

        );

    }

});


|| menu.css
/* ==================================================

   SATURNIUM — MENU

   Landing system + corrections:

   - Sidebar background INVISIBLE

   - Every nav item has the SAME outline pill

   - Brand fills its whole box

   - Nav list vertically centered

   - Feed stays centered (no sidebar offset)

================================================== */

  

* { box-sizing: border-box; }

  

/* Sidebar — INVISIBLE */

.sidebar-menu {

  position: fixed; top: 0; left: 0;

  width: 238px; height: 100vh;

  padding: 28px 20px;

  background: transparent; background-color: transparent;

  backdrop-filter: none; -webkit-backdrop-filter: none;

  box-shadow: none; border: none;

  display: flex; flex-direction: column;

  z-index: 1000;

  pointer-events: none;

}

.sidebar-menu a { pointer-events: auto; }

:focus-visible { outline: 2px solid #FFFFFF; outline-offset: 3px; border-radius: 999px; }

  

/* Brand — FILLS THE WHOLE BOX */

.logo-container { width: 100%; padding: 0; margin-bottom: 0; flex-shrink: 0; }

.brand-link { display: block; width: 100%; height: 48px; text-decoration: none; }

.brand-logo {

  width: 100%; height: 100%; display: block;

  background-image: url("../../references/saturnium-brand.png");

  background-repeat: no-repeat;

  background-position: center;

  background-size: 100% /* fill the whole box, no gaps */

}

  

/* Nav — VERTICALLY CENTERED in the remaining sidebar height */

.nav-list {

  list-style: none;

  width: 100%;

  padding: 0;

  margin: 0;

  display: flex;

  flex-direction: column;

  gap: 14px;

  flex: 0.7; /* take all space between brand and bottom */

  justify-content: center; /* vertical centering */

  align-items: stretch;

}

.nav-item { width: 100%; }

  

/* Every section: IDENTICAL outline pill — same size, same border, same padding.

   Only the active one gets a faint fill + bolder text to show where you are. */

.nav-link {

  position: relative;

  width: 100%; min-height: 52px;

  display: flex; align-items: center;

  padding: 12px 18px;

  color: rgba(255,255,255,.88);

  text-decoration: none;

  border-radius: 999px;

  background: transparent;

  transition: background-color .18s ease, color .18s ease;

}

.nav-link:hover { color: #FFFFFF; background: rgba(255,255,255,.08); }

.nav-link.active { color: #FFFFFF; background: rgba(255,255,255,.14)}

.nav-link.active::before { content: none; }

  

.nav-icon-container { width: 26px; height: 26px; margin-right: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: none; border: none; }

.nav-icon-img { width: 22px; height: 22px; display: block; background-repeat: no-repeat; background-position: center; background-size: contain; opacity: .95; }

.icon-universe { background-image: url("../../references/icon-universe.png"); }

.icon-discoveries { background-image: url("../../references/icon-discoveries.png"); }

.icon-planets { background-image: url("../../references/icon-planets.png"); }

  

.nav-text { font-family: "Roboto", sans-serif; font-size: 16px; line-height: 22px; font-weight: 500; letter-spacing: .02px; color: inherit; }

.nav-link.active .nav-text { font-weight: 700; }

  

/* No sidebar offset — this was breaking centering */

body.has-sidebar { padding-left: 0 !important; }

  

@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; } }

@media (max-width: 900px) {

  .sidebar-menu { width: 214px; padding-left: 16px; padding-right: 16px; }

  .brand-link, .brand-logo { height: 44px; }

}

@media (max-width: 700px) {

  .sidebar-menu { position: relative; width: 100%; height: auto; padding: 16px 16px 12px; background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none; border: none; pointer-events: none; }

  .logo-container { padding: 0; } .brand-link, .brand-logo { height: 42px; }

  .nav-list { flex-direction: row; gap: 10px; flex: none; justify-content: center; }

  .nav-link { justify-content: center; min-height: 46px; padding: 10px 14px; }

  .nav-icon-container { margin-right: 0; } .nav-text { display: none; }

}