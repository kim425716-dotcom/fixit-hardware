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

## Deploy to a cPanel Subdomain

All asset paths use `./` (`base: './'` in `vite.config.js`), and `public/.htaccess` is copied into `dist/.htaccess` automatically.

1. Build the production bundle:
   ```sh
   npm run build
   ```
2. **Option A — cPanel File Manager (ZIP upload):**
   - Upload `fixit-hardware-cpanel.zip` into your subdomain's Document Root (for example `/public_html/fixit` or `/fixit.yourdomain.com`) in cPanel File Manager and click **Extract**.
   - Ensure **Show Hidden Files (dotfiles)** is enabled in File Manager Settings if you want to verify `.htaccess`.
3. **Option B — Direct FTP upload:**
   ```powershell
   .\deploy-cpanel.ps1 -FtpHost "yourdomain.com" -RemoteDir "/public_html/fixit"
   ```
