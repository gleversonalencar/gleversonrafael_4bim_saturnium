|| home.html
<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

  

    <title>Universe</title>

  

    <link rel="preconnect" href="https://fonts.googleapis.com">

    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

    <link

        href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;600;700&display=swap"

        rel="stylesheet"

    >

  

    <link rel="stylesheet" href="home.css">

    <link rel="stylesheet" href="../menu/menu.css">

  

    <link

        rel="shortcut icon"

        href="../../references/saturnium-icon.png"

        type="image/png"

    >

</head>

  

<body>

  

    <!-- Space background -->

    <div class="space-background" aria-hidden="true"></div>

  

    <main class="feed-container">

        <div id="postsFeed" class="posts-feed">

            <!-- Dynamic discoveries rendered here -->

        </div>

    </main>

  

    <script src="../menu/menu.js"></script>

    <script src="home.js"></script>

  

</body>

</html>
|| home.css
/* ==================================================

   SATURNIUM — UNIVERSE / HOME

   Follows the landing page system:

   flat deep navy, sparse stars, thin shooting stars,

   large clean white type, muted lavender-grey text,

   white pill as the single accent.

   + Prior rules kept: menu invisible, feed centered,

   universe clearly visible, accessible.

================================================== */

  

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body { min-height: 100%; }

body {

  position: relative; min-height: 100vh;

  padding-left: 0 !important;

  background: #0A1428; /* = landing navy, fallback if image fails */

  color: #FFFFFF;

  font-family: "Roboto", sans-serif; font-weight: 400;

  overflow-x: hidden; -webkit-font-smoothing: antialiased;

}

:focus-visible { outline: 2px solid #FFFFFF; outline-offset: 3px; border-radius: 999px; }

  

/* Background — NO veil / NO gradients. Landing shows the sky plain. */

.space-background {

  position: fixed; inset: 0; width: 100%; height: 100%;

  background-image: url("../../references/universe-background.png");

  background-position: center; background-repeat: no-repeat; background-size: cover;

  pointer-events: none; z-index: -2;

}

.space-background::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: none; }

  

/* Feed — centered on the WHOLE screen, like landing headline.

   Menu floats, it does not push the feed. */

.feed-container {

  width: 100%; min-height: 100vh; margin-left: 0;

  padding: 56px 24px 96px;

  display: flex; justify-content: center; align-items: flex-start;

  position: relative; z-index: 1;

}

.posts-feed { width: min(100%, 600px); margin: 0 auto; }

  

/* Post card — landing-style minimal: quiet, no glow, no glass, no blue border.

   One hairline + deep navy fill, like the landing's calm surfaces. */

.post-card {

  width: 100%; display: flex; flex-direction: column;

  margin: 0 0 32px;

  background: rgba(10, 20, 40, .78);

  border: 1px solid rgba(255,255,255,.10);

  border-radius: 18px; padding: 16px 16px 18px;

}

.post-card:hover { border-color: rgba(255,255,255,.18); }

  

.post-header { display: flex; align-items: center; min-height: 44px; padding: 0 2px 14px; }

.post-avatar {

  width: 40px; height: 40px; margin-right: 12px; border-radius: 50%;

  object-fit: cover; flex-shrink: 0; border: none; background: #16213F;

}

.post-username {

  color: #FFFFFF; font-size: 15px; line-height: 22px; font-weight: 600;

  letter-spacing: .02px; /* landing: tight, clean */

}

  

/* Image — landing-clean: large radius, no border glow, no zoom */

.post-image-container { width: 100%; overflow: hidden; border-radius: 14px; background: #0A1428; border: none; }

.post-image { width: 100%; height: auto; max-height: 580px; display: block; object-fit: cover; }

  

/* Caption — landing subtitle colour: muted lavender-grey */

.post-caption-container { margin-top: 14px; padding: 0 3px; color: #C9CFE8; font-size: 15px; line-height: 23px; word-break: break-word; }

.post-caption-username { margin-right: 6px; color: #FFFFFF; font-weight: 600; }

.post-caption-text { color: #C9CFE8; font-weight: 400; }

  

.feed-message {

  width: 100%; margin-top: 40px; padding: 28px 22px; text-align: center;

  color: #C9CFE8; font-size: 16px; line-height: 24px;

  background: rgba(10,20,40,.78); border: 1px solid rgba(255,255,255,.10); border-radius: 999px;

}

@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; } }

@media (max-width: 1100px) { .feed-container { padding-left: 24px; padding-right: 24px; } .posts-feed { width: min(100%, 580px); } }

@media (max-width: 900px) { .feed-container { padding: 48px 24px 80px; } .posts-feed { width: min(100%, 570px); } }

@media (max-width: 700px) {

  .feed-container { padding: 24px 16px 64px; } .posts-feed { width: 100%; }

  .post-card { margin-bottom: 24px; padding: 12px 12px 14px; border-radius: 16px; }

  .post-header { padding-bottom: 12px; } .post-avatar { width: 38px; height: 38px; }

  .post-image-container { border-radius: 12px; }

  .post-caption-container { font-size: 15px; line-height: 23px; }

}

  

/* --- Centering guarantee (must win over any sidebar offset) --- */

body.has-sidebar { padding-left: 0 !important; }

.feed-container {

  width: 100% !important;

  margin-left: auto !important;

  margin-right: auto !important;

  margin-inline: auto !important;

  padding-left: 24px !important;

  padding-right: 24px !important;

  justify-content: center !important;

}

.posts-feed { margin-left: auto !important; margin-right: auto !important; }


|| home.js
document.addEventListener("DOMContentLoaded", () => {

  

    const API_POSTS_URL = "http://localhost:3001/posts";

    const DEFAULT_AVATAR_URL =

        "http://localhost:3001/images/default-avatar.jpg";

  

    const postsFeed = document.getElementById("postsFeed");

  

    init();

  

    async function init() {

        await fetchAndRenderPosts();

    }

  

    async function fetchAndRenderPosts() {

        try {

            const response = await fetch(API_POSTS_URL);

  

            if (!response.ok) {

                throw new Error("Failed to load posts");

            }

  

            const posts = await response.json();

  

            renderPosts(posts);

  

        } catch (error) {

  

            console.error(error);

  

            if (postsFeed) {

                postsFeed.innerHTML = `

                    <p class="feed-message">

                        Failed to load feed. Please try again later.

                    </p>

                `;

            }

        }

    }

  

    function renderPosts(posts) {

  

        if (!postsFeed) {

            return;

        }

  

        if (!posts || posts.length === 0) {

  

            postsFeed.innerHTML = `

                <p class="feed-message">

                    No posts available right now.

                </p>

            `;

  

            return;

        }

  

        let feedHTML = "";

  

        for (const post of posts) {

  

            const username = escapeHTML(

                post.username || "anonymous"

            );

  

            const caption = escapeHTML(

                post.title_post || ""

            );

  

            const imageUrl =

                `http://localhost:3001/images/${post.img_id}.png`;

  

            feedHTML += `

                <article class="post-card">

  

                    <header class="post-header">

  

                        <img

                            src="${DEFAULT_AVATAR_URL}"

                            alt="${username}'s avatar"

                            class="post-avatar"

                        >

  

                        <span class="post-username">

                            ${username}

                        </span>

  

                    </header>

  

                    <div class="post-image-container">

  

                        <img

                            src="${imageUrl}"

                            alt="Post image"

                            class="post-image"

                            onerror="

                                this.onerror = null;

                                this.src = '${DEFAULT_AVATAR_URL}';

                            "

                        >

  

                    </div>

  

                    <div class="post-caption-container">

  

                        <span class="post-caption-username">

                            ${username}

                        </span>

  

                        <span class="post-caption-text">

                            ${caption}

                        </span>

  

                    </div>

  

                </article>

            `;

        }

  

        postsFeed.innerHTML = feedHTML;

    }

  

    function escapeHTML(str) {

  

        return String(str).replace(

            /[&<>'"]/g,

            tag => ({

                "&": "&amp;",

                "<": "&lt;",

                ">": "&gt;",

                "'": "&#39;",

                '"': "&quot;"

            }[tag] || tag)

        );

    }

});