# Playful Hand-Drawn Portfolio

A vibrant, crimson-and-ink, physics-driven single-page portfolio inspired by Adrien Lamy's interactive sketchbook style. Built with zero build dependencies (pure HTML, CSS, ES Modules JavaScript, SVG line-boil filters, and DPR-scaled HTML5 Canvas) so you can deploy straight to **GitHub Pages** in seconds.

## Features

- **Line-Boil & Ink Aesthetic:** Full-bleed crimson (`#FA1428`), thick black & white cartoon outlines, dark maroon stippled instructional doodles (`DRAG`, `GRAB`, `PULL?`), and frame-by-frame SVG `<feTurbulence>` line-boil jitter.
- **3D-Tilted Multi-Part Cartoon Avatar:** Layers (back hair, big ears, chunky head, front curly hair, brows, blinking eyes, nose, toothy grin / surprised `"O"` mouth) shift with cursor parallax and pivot to watch the drawer open.
- **Spring Physics & Canvas Scratch Reveal:** Grab and stretch the avatar with damped spring physics, or drag across the crimson background to leave halftone dots and uncover speckled red-and-black tiles hiding your tagline.
- **Strict Drag-to-Open Pull Hand:** Clicking alone won't open the drawer—drag the right-edge pointing hand left past the threshold to snap open the dark charcoal panel (with playful wiggle feedback if tapped).
- **Dark Drawer Panel:** Bio + links (with clipboard copy `"COPIED!"` email button), animated waving line-art character, left-side `X CLOSE` picket-sign hand, and a 2-column leader-line project list (7 left, 3 right on desktop) with staggered character-swap hover animations.
- **Fullscreen Video Modal:** Clicking any `WATCH` project slides a giant cartoon hand in from the right holding a tilted horizontal smartphone frame with an HTML5 `<video>` player (and a live animated demo reel fallback when `videoUrl` is empty).

## Quick Customization

Open [`js/config.js`](./js/config.js) to edit everything in one place:

- `firstName`, `lastName`, `heroTagline`, `revealText`
- `bio.heading`, `bio.paragraphs`, `bio.links`, `bio.email`
- `projects` array (set `action` to `"VISIT"`, `"CASE"`, or `"WATCH"`; add `videoUrl` pointing to an `.mp4`/`.webm` file for real video playback)
- `physics` constants (spring stiffness, damping, drag-to-open threshold)
- `tiles` constants (tile size, brush radius, hold time, fade speed)

## Deploy to GitHub Pages

1. Create a new repository on GitHub (e.g. `username.github.io` or `portfolio`).
2. Push this folder's contents (`index.html`, `css/`, `js/`, `README.md`) to the `main` branch.
3. On GitHub, go to **Settings → Pages**.
4. Under **Source**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
5. Your portfolio will be live in about a minute!

> Tip: Because `index.html` uses ES modules (`<script type="module">`), serve it locally over HTTP when testing rather than double-clicking `file://`:
> ```bash
> python -m http.server 8000
> ```
> Then open `http://localhost:8000`.
