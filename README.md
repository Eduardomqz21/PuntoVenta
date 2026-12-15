<p align="center">
  <img src="./docs/banner.svg" alt="Novedades Ameyalli — Online Catalog &amp; Administrative POS" width="100%" />
</p>

<p align="center">
  <strong>English</strong> &nbsp;·&nbsp; <a href="./README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://novedadesameyalli.lalolab.dev" target="_blank">
    <img src="https://img.shields.io/badge/Live_Store-novedadesameyalli.lalolab.dev-D4E6DC?style=flat-square&labelColor=23272D&logo=cloudflare&logoColor=FAF8F5" alt="Live: novedadesameyalli.lalolab.dev" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-18%2B-D5E6F3?style=flat-square&labelColor=23272D&logo=nodedotjs&logoColor=FAF8F5" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/Express-5.2-EFECE6?style=flat-square&labelColor=23272D&logo=express&logoColor=FAF8F5" alt="Express 5.2" />
  <img src="https://img.shields.io/badge/Database-Excel_(SheetJS)-F4E9CA?style=flat-square&labelColor=23272D" alt="SheetJS" />
  <img src="https://img.shields.io/badge/License-ISC-DCDCF4?style=flat-square&labelColor=23272D" alt="ISC License" />
</p>

<p align="center">
  <strong>Novedades Ameyalli</strong> (<code>PuntoVenta</code>) is a full-stack <strong>online retail catalog, order reservation workflow, and administrative POS</strong> running in production at <a href="https://novedadesameyalli.lalolab.dev" target="_blank">novedadesameyalli.lalolab.dev</a>.
</p>

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Key Features

### Storefront & Customer Experience
- **Dynamic Catalog & Search:** Category filtering (`Hombre`, `Mujer`, `Descuento`, and custom categories) plus real-time search by product name, description, or category.
- **Product Detail & Multi-Photo Gallery:** Individual `/producto/:id` pages with photo galleries, real-time stock status, garment specifications (sizes, color, material, care), and related items.
- **Shopping Bag & Server-Validated Checkout:** Strict server-side price and stock verification prior to order confirmation, with atomic inventory deduction.

### Administrative Dashboard (`/admin`)
- **Executive Metrics:** Live totals for orders (pending, completed), accumulated revenue, out-of-stock products, and low-stock alerts (`<= 3`).
- **Full Inventory CRUD:** Create, update, and remove garments with a primary photo plus up to 8 gallery images (JPG, PNG, WEBP, GIF; max 5 MB each) and automatic cleanup of orphaned files in `uploads/`.
- **Smart Order & Stock Lifecycle:** Status transitions (`Pendiente`, `Completado`, `Cancelado`) with automatic stock restoration upon cancellation and re-reservation when reactivated.
- **ARCO Privacy Compliance:** One-click customer data anonymization on completed orders (`POST /admin/api/orders/:id/anonymize`) while preserving accounting totals.

### Security & Legal Compliance
- **Hardened Admin Auth:** Constant-time password comparison (`crypto.timingSafeEqual`) paired with IP-based rate limiting (max 5 attempts per 5-minute window).
- **Defensive Sessions & Headers:** `httpOnly`, `sameSite: lax`, `secure: auto` cookies with `trust proxy`, `X-Powered-By` disabled, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and Gzip compression.
- **Validation & Privacy Notice:** Anti-XSS sanitization, strict validation for prices, stock, 10-digit Mexican phone numbers, and uploaded file paths, plus dedicated **LFPDPPP / LFPC** Privacy Notice, Cookies, and Terms views.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## System Screenshots

| Main Catalog | Inventory Dashboard |
| :---: | :---: |
| ![Main Catalog](evidencias/01_catalogo_principal.png) | ![Inventory Dashboard](evidencias/09_panel_administrador_inventario.png) |

| Order Management | System Architecture |
| :---: | :---: |
| ![Order Management](evidencias/07_panel_administrador_pedidos.png) | ![System Architecture](evidencias/11_arquitectura_sistema.png) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Runtime & Backend** | Node.js 18+, Express 5 | HTTP server, web routing & REST API |
| **Templates** | EJS | Server-side view rendering |
| **Persistence** | SheetJS (`xlsx`) | Portable Excel workbook (`data/database.xlsx`) with auto-migrations |
| **File Uploads & Docs** | Multer 2, `docx` | Multi-image uploads & dynamic DOCX generation |
| **Sessions & Speed** | `express-session`, `compression` | Admin session management & Gzip compression |
| **Frontend** | HTML5, CSS3, Vanilla JS | Responsive storefront, toast notifications & bag state |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Local Installation

```bash
git clone https://github.com/Eduardomqz21/PuntoVenta.git
cd PuntoVenta
npm install
node seed.js    # Optional: populates sample items only if data/database.xlsx is empty
npm start       # Storefront: http://localhost:3000 | Admin: http://localhost:3000/admin
```

### Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3000` | Express HTTP listening port |
| `NODE_ENV` | No | `development` | Execution mode (`development` / `production`) |
| `SESSION_SECRET` | Recommended | Dev fallback | Secret used to sign session cookies |
| `ADMIN_PASSWORD` | Recommended | Dev fallback | Password for `/admin` access |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Main Routes

### Storefront & Public API
| Method | Route | Description |
| :---: | :--- | :--- |
| `GET` | `/` | Main catalog (supports search via `?q=`) |
| `GET` | `/categoria/:cat` | Filter items by category |
| `GET` | `/producto/:id` | Garment detail with photo gallery & related items |
| `GET` | `/carrito` | Shopping bag & reservation checkout form |
| `POST` | `/checkout` | Server-side validation, atomic stock deduction & order creation |
| `GET` | `/api/productos` | Real-time JSON product & stock list |
| `GET` | `/api/productos/:id` | Single product JSON payload |

### Admin API (Session Protected)
| Method | Route | Description |
| :---: | :--- | :--- |
| `GET` / `POST` | `/admin/login` | Rate-limited admin sign-in |
| `GET` | `/admin/logout` | Secure session termination |
| `GET` | `/admin` | Executive dashboard, orders & inventory |
| `POST` | `/admin/api/products` | Create product (main image + up to 8 gallery photos) |
| `POST` | `/admin/api/products/:id/edit` | Update product, gallery & specs |
| `POST` | `/admin/api/products/:id/delete` | Delete product & clean unused image files |
| `POST` | `/admin/api/orders/:id/status` | Update order state (`Pendiente`, `Completado`, `Cancelado`) |
| `POST` | `/admin/api/orders/:id/anonymize` | Anonymize customer personal info (ARCO compliance) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Project Structure & Documentation

```text
PuntoVenta/
├── app.js              # Express entry point, security middlewares, sessions & views
├── seed.js             # Optional catalog seeder
├── package.json        # Dependencies and metadata
├── src/
│   ├── db.js           # SheetJS data layer (Productos, Pedidos, atomic stock & ARCO)
│   ├── routes.js       # Storefront, legal, auth & admin REST routes
│   └── security.js     # XSS sanitization, validators, rate limiting & timingSafeEqual
├── templates/          # EJS pages & partials (header, footer, legal & admin views)
├── public/             # CSS & cart JS
├── data/               # Portable Excel persistence (database.xlsx)
├── uploads/            # Uploaded product media
├── docs/               # Engineering & project management deliverables + SVG banners
└── evidencias/         # Functional screenshots & architecture diagram
```

## License

Distributed under the **ISC License** (see `package.json`).

---

<p align="center">
  <sub>Built and operated by <strong>Eduardo Parra Márquez</strong> (<a href="https://github.com/Eduardomqz21">@Eduardomqz21</a>) · <a href="https://novedadesameyalli.lalolab.dev">novedadesameyalli.lalolab.dev</a> · <a href="https://www.lalolab.dev">www.lalolab.dev</a> · <a href="mailto:edy21_@outlook.com">edy21_@outlook.com</a></sub>
</p>
