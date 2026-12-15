<p align="center">
  <img src="./docs/banner.svg" alt="Novedades Ameyalli — Punto de Venta y Catálogo Web" width="100%" />
</p>

<p align="center">
  <a href="./README.md">English</a> &nbsp;·&nbsp; <strong>Español</strong>
</p>

<p align="center">
  <a href="https://novedadesameyalli.lalolab.dev" target="_blank">
    <img src="https://img.shields.io/badge/En_Vivo-novedadesameyalli.lalolab.dev-D4E6DC?style=flat-square&labelColor=23272D&logo=cloudflare&logoColor=FAF8F5" alt="En vivo: novedadesameyalli.lalolab.dev" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-18%2B-D5E6F3?style=flat-square&labelColor=23272D&logo=nodedotjs&logoColor=FAF8F5" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/Express-5.2-EFECE6?style=flat-square&labelColor=23272D&logo=express&logoColor=FAF8F5" alt="Express 5.2" />
  <img src="https://img.shields.io/badge/Base_de_Datos-Excel_(SheetJS)-F4E9CA?style=flat-square&labelColor=23272D" alt="SheetJS" />
  <img src="https://img.shields.io/badge/Licencia-ISC-DCDCF4?style=flat-square&labelColor=23272D" alt="Licencia ISC" />
</p>

<p align="center">
  <strong>Novedades Ameyalli</strong> (<code>PuntoVenta</code>) es una aplicación web integral de <strong>catálogo en línea, apartado de pedidos y punto de venta administrativo</strong> en producción en <a href="https://novedadesameyalli.lalolab.dev" target="_blank">novedadesameyalli.lalolab.dev</a>.
</p>

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Características principales

### Tienda y experiencia del cliente
- **Catálogo dinámico y búsqueda:** filtrado por categorías (`Hombre`, `Mujer`, `Descuento`, entre otras) y buscador en tiempo real por nombre, descripción o categoría.
- **Ficha de producto con galería:** página individual (`/producto/:id`) con galería de múltiples fotos, disponibilidad en tiempo real, especificaciones técnicas (tallas, color, material, cuidados) y artículos relacionados.
- **Bolsa de compras y checkout seguro:** cálculo y verificación estricta de precios y existencias en el servidor antes de confirmar el apartado, con descuento atómico de inventario.

### Panel administrativo (`/admin`)
- **Indicadores ejecutivos:** resumen de pedidos totales, pendientes, completados, ingresos acumulados, productos agotados y alertas de stock bajo (`<= 3`).
- **CRUD completo de inventario:** alta, edición y eliminación de prendas con imagen principal + hasta 8 fotos adicionales (JPG, PNG, WEBP o GIF, máximo 5 MB) y limpieza automática de archivos huérfanos en `uploads/`.
- **Gestión inteligente de pedidos:** cambio de estado (`Pendiente`, `Completado`, `Cancelado`) con restauración automática de stock al cancelar y reserva automática al reactivar.
- **Cumplimiento de Derechos ARCO:** anonimización directa de datos personales de clientes (`POST /admin/api/orders/:id/anonymize`) conservando la integridad del registro contable.

### Seguridad y marco legal
- **Autenticación protegida:** comparación en tiempo constante (`crypto.timingSafeEqual`) y *rate limiting* por IP (máximo 5 intentos cada 5 minutos).
- **Sesiones y cabeceras defensivas:** cookies `httpOnly`, `sameSite: lax`, `secure: auto` con `trust proxy`, `X-Powered-By` deshabilitado, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y compresión Gzip.
- **Validación y normativa mexicana (LFPDPPP / LFPC):** sanitización anti-XSS, validación estricta de precios, stock, teléfonos mexicanos (10 dígitos) y rutas de archivos, más vistas de Aviso de Privacidad, Cookies y Términos.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Vistas del sistema

| Catálogo principal | Panel de inventario |
| :---: | :---: |
| ![Catálogo principal](evidencias/01_catalogo_principal.png) | ![Panel de inventario](evidencias/09_panel_administrador_inventario.png) |

| Gestión de pedidos | Arquitectura del sistema |
| :---: | :---: |
| ![Gestión de pedidos](evidencias/07_panel_administrador_pedidos.png) | ![Arquitectura del sistema](evidencias/11_arquitectura_sistema.png) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Stack tecnológico

| Capa | Tecnología | Uso |
| :--- | :--- | :--- |
| **Runtime y Backend** | Node.js 18+, Express 5 | Servidor HTTP, enrutamiento web y API REST |
| **Vistas** | EJS | Renderizado de plantillas en servidor |
| **Persistencia** | SheetJS (`xlsx`) | Base de datos portable en `data/database.xlsx` con migraciones automáticas |
| **Archivos y Documentos** | Multer 2, `docx` | Carga de galerías de productos y generación dinámica de DOCX |
| **Sesiones y Rendimiento** | `express-session`, `compression` | Gestión de sesiones administrativas y compresión Gzip |
| **Frontend** | HTML5, CSS3, JavaScript Vanilla | Interfaz responsiva, notificaciones toast y bolsa de compras |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Instalación y ejecución local

```bash
git clone https://github.com/Eduardomqz21/PuntoVenta.git
cd PuntoVenta
npm install
node seed.js    # Opcional: puebla el catálogo inicial si data/database.xlsx está vacío
npm start       # Tienda: http://localhost:3000 | Admin: http://localhost:3000/admin
```

### Variables de entorno

| Variable | Requerida | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3000` | Puerto HTTP en el que escucha Express |
| `NODE_ENV` | No | `development` | Entorno de ejecución (`development` / `production`) |
| `SESSION_SECRET` | Recomendada | Clave de desarrollo | Secreto para firmar cookies de sesión |
| `ADMIN_PASSWORD` | Recomendada | Clave de desarrollo | Contraseña de acceso al panel `/admin` |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Rutas principales

### Tienda y API pública
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/` | Catálogo principal (admite búsqueda con `?q=`) |
| `GET` | `/categoria/:cat` | Filtrado de prendas por categoría |
| `GET` | `/producto/:id` | Detalle de prenda con galería y artículos relacionados |
| `GET` | `/carrito` | Bolsa de compras y formulario de apartado |
| `POST` | `/checkout` | Validación en servidor, descuento atómico de stock y registro |
| `GET` | `/api/productos` | Listado JSON de productos y existencias en tiempo real |
| `GET` | `/api/productos/:id` | Detalle JSON de un producto |

### Administración (requiere sesión iniciada)
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` / `POST` | `/admin/login` | Acceso administrativo con *rate limiting* por IP |
| `GET` | `/admin/logout` | Cierre seguro de sesión |
| `GET` | `/admin` | Dashboard administrativo (métricas, pedidos e inventario) |
| `POST` | `/admin/api/products` | Crear producto (imagen principal + hasta 8 fotos extra) |
| `POST` | `/admin/api/products/:id/edit` | Editar producto, galería y especificaciones |
| `POST` | `/admin/api/products/:id/delete` | Eliminar producto y limpiar imágenes sin uso |
| `POST` | `/admin/api/orders/:id/status` | Cambiar estado (`Pendiente`, `Completado`, `Cancelado`) |
| `POST` | `/admin/api/orders/:id/anonymize` | Anonimizar datos personales del cliente (Derechos ARCO) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Estructura del proyecto y documentación

```text
PuntoVenta/
├── app.js              # Punto de entrada Express, seguridad, sesiones y vistas
├── seed.js             # Script opcional para poblar el catálogo inicial
├── package.json        # Dependencias y metadatos
├── src/
│   ├── db.js           # Capa de acceso Excel (Productos, Pedidos, stock atómico y ARCO)
│   ├── routes.js       # Rutas públicas, legales, autenticación y API administrativa
│   └── security.js     # Sanitización anti-XSS, validadores, rate limiting y timingSafeEqual
├── templates/          # Vistas EJS y parciales (tienda, admin y vistas legales)
├── public/             # CSS y lógica JS del carrito
├── data/               # Persistencia en Excel (database.xlsx)
├── uploads/            # Imágenes subidas desde el panel administrativo
├── docs/               # Entregables de ingeniería del proyecto y banners SVG
└── evidencias/         # Capturas funcionales y diagrama de arquitectura
```

## Licencia

Distribuido bajo la **Licencia ISC** (consulta `package.json`).

---

<p align="center">
  <sub>Desarrollado y operado por <strong>Eduardo Parra Márquez</strong> (<a href="https://github.com/Eduardomqz21">@Eduardomqz21</a>) · <a href="https://novedadesameyalli.lalolab.dev">novedadesameyalli.lalolab.dev</a> · <a href="https://www.lalolab.dev">www.lalolab.dev</a> · <a href="mailto:edy21_@outlook.com">edy21_@outlook.com</a></sub>
</p>
