# Electromagnetic Theory Lab

Interactive electromagnetism simulation studio for **University of Sulaimani · College of Science · Department of Physics** — 111 simulations built from four lecture chapters.

**Public website:** <https://hamaynazir.github.io/physics-simulation-studio/>

**Latest release:** [v1.1.0](https://github.com/hamaynazir/physics-simulation-studio/releases/tag/v1.1.0) — new chapter artwork and About page. [Deployment status](https://github.com/hamaynazir/physics-simulation-studio/actions/runs/52857404309).

| Chapter | Simulations | Coverage |
|---|---:|---|
| Ch 1 · Vector Analysis | 24 | §§1.1–1.9 |
| Ch 2 — Electrostatics | 38 | §§2.1–2.9 |
| Ch 3 · Electric Field in Matter | 20 | §§3.1–3.4 |
| Ch 4 · Magnetostatics | 29 | §§4.1–4.14 |

## Highlights

- Clean white interface with four professional chapter covers, a dedicated About page, and focused simulation workspace.
- Responsive desktop, tablet and phone layouts; keyboard, touch and pointer interaction; reduced-motion support.
- Stage 4 cinematic and GPU features: Blender-generated apparatus models, Cycles stills and orbit clips, 11 optional Three.js 3-D pilots, a WebGPU field lab with WebGL2/Canvas 2D fallback, Motion reel and adaptive display quality.
- Fully static runtime: no build step, no framework, no runtime CDN; all libraries are vendored and all media are stored in the site.

## Credits

- **Lecturer:** [Mr. Taha Yasin Ahmed](https://sites.google.com/univsul.edu.iq/taha-yasin/home) — University of Sulaimani, College of Science, Department of Physics.
- **Website & Simulation Developer:** [Mohammed Ghazali Fadhil Tahir](https://www.linkedin.com/in/hamaynazir/).

## Deployment

GitHub Pages is configured to publish the verified runtime archive from the [v1.1.0 release](https://github.com/hamaynazir/physics-simulation-studio/releases/tag/v1.1.0). The workflow in `.github/workflows/static.yml` downloads the ZIP, checks its SHA-256, verifies the runtime contents (295 entries, About page, 4 covers, 111 thumbnails, 5 GLB models, 4 orbit clips, 4 Cycles stills, no PDFs or tests) and deploys with GitHub Pages Actions. Prior v1.0.0 and v0.1.0-beta releases remain available as recovery points.
