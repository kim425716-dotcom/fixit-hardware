# Fixit Hardware, Plumbing & Irrigation Equipment

Static multi-page website built with Vite, vanilla HTML, CSS, and JavaScript.

## Pages

- `index.html` — home page
- `stock.html` — product categories, pipes, and fittings
- `irrigation.html` — drip/sprinkler irrigation, dam liners, and shade nets
- `services.html` — sizing, supply, delivery, and installation support
- `about.html` — company overview and standards
- `contact.html` — contact details and WhatsApp quote builder

## Structure

- `src/style.css` — design tokens, layout, components, and responsive styles
- `src/main.js` — sticky header, mobile navigation, scroll reveals, and WhatsApp quote form
- `public/images/` — static site images
- `worker/index.js` — Cloudflare/Freebuff Sites `ASSETS` worker entrypoint

## Run locally

```sh
bun install
bun run dev
```

## Build and preview

```sh
bun run build
bun run preview
```

The production build outputs to `dist/`.
