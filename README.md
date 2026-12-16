# Sipo Mudenda &mdash; Backend &amp; Systems Engineer Portfolio

Source code for my static engineering portfolio at [**jojoba.dev**](https://jojoba.dev), showcasing backend APIs, data pipelines, and C/C++20 systems work. Built with semantic HTML, CSS, and zero-dependency Vanilla JavaScript.

**Live Site**: [**https://jojoba.dev**](https://jojoba.dev)

---

## Features

* **Dual-Theme Design**:
  * **Dark Mode**: Catppuccin Mocha command-wall spotlight hero paired with a deep-space starfield backdrop.
  * **Light Mode**: Clean Orbital Blueprint schematic with drafting grid lines, orbital arcs, and wireframe vectors.
  * Theme preference persists via `localStorage` and respects `prefers-color-scheme`.
* **Canvas2D Orbital Defense Cursor**:
  * Zero-dependency Vanilla JS mini-game running on `#cosmos-canvas` with zone-aware activation exclusively over open space and blueprint margins (keeping `.hero`, panels, cards, forms, and links 100% standard).
  * Right-click turret anchoring with 360° aiming, left-click beam rifle to intercept incoming asteroids threatening orbiting satellites, and a bottom-right `PILOT: ON/OFF` HUD toggle persisted in `localStorage`.
  * Optimized for integrated GPUs with batched Canvas2D passes, DPR capping (`<= 1.5`), window-blur pausing, and adaptive 30fps idle / 60fps active piloting frame rates (automatically disabled on touch pointers and `prefers-reduced-motion: reduce`).
* **Track-Filtered Projects & Modals**: Filterable **Backend** and **C++ / Systems** project cards with keyboard-accessible modals detailing engineering highlights, key design decisions, stack tags, and GitHub links.
* **Professional Sections**: About Me, categorized Skills, Experience & Education timeline with downloadable PDF resume, and a Formspree-backed Contact Form.

---

## Project Structure

```text
.
├── index.html                           # Semantic markup & project modal
├── css/styles.css                       # Dual-theme tokens, layout & HUD styles
├── js/script.js                         # Theme, hero spotlight, modals & Canvas2D engine
├── live_server.py                       # Local development preview server
└── assets/
    ├── documents/Sipo_Mudenda_Resume.pdf
    ├── images/linkedin-preview.jpg      # Social preview & project thumbnails
    ├── favicon.ico / *.png              # Favicons & touch icons
    └── site.webmanifest
```

---

## Tech Stack

* **Frontend**: Semantic HTML5, CSS3 (Flexbox, Grid, CSS Custom Properties), Vanilla JavaScript (Canvas2D, Intersection Observer API, `localStorage`).
* **Hosting & Tooling**: Static deployment (Netlify), Python `http.server` / `live_server.py`, Git & GitHub.

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/JojoBaPb/portfolio-website.git
   cd portfolio-website
   ```
2. **Start a local server:**
   ```bash
   python3 -m http.server 8000
   ```
3. Open `http://localhost:8000` in your browser.

---

## Contact

Created by **Sipo "Jojo" Mudenda** &mdash; Backend &amp; Systems Engineer (Lusaka, Zambia, UTC+2).

* **Portfolio**: [jojoba.dev](https://jojoba.dev)
* **GitHub**: [@JojoBaPb](https://github.com/JojoBaPb)
