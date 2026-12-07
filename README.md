# Novedades Ameyalli — Punto de Venta y Catálogo Web

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white)
![EJS](https://img.shields.io/badge/EJS-Templates-B4CA65)
![SheetJS](https://img.shields.io/badge/Database-Excel%20(SheetJS)-217346?logo=microsoft-excel&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue)

Aplicación web integral de **catálogo en línea, apartado de pedidos y punto de venta administrativo** desarrollada para **Novedades Ameyalli** (*Nicolás Bravo 100, El Verde, C.P. 46596, Guadalajara, Jalisco, México*).

Permite a los clientes explorar prendas por categoría, consultar fichas detalladas con galería de fotografías y generar pedidos de apartado para entrega en tienda, mientras brinda al negocio un panel administrativo con control de inventario en tiempo real, gestión de pedidos, métricas ejecutivas y cumplimiento de privacidad (**LFPDPPP / Derechos ARCO**).

---

## Características principales

### Tienda y experiencia del cliente
- **Catálogo dinámico y búsqueda:** filtrado por categorías (`Hombre`, `Mujer`, `Descuento`, entre otras) y buscador por nombre, descripción o categoría.
- **Ficha de producto con galería:** página individual (`/producto/:id`) con galería de múltiples fotografías, disponibilidad en tiempo real, especificaciones técnicas (tallas, color, material, cuidados y detalles) y productos relacionados.
- **Bolsa de compras y checkout seguro:** cálculo y verificación estricta de precios y existencias del lado del servidor antes de confirmar el pedido, con descuento atómico de inventario.

### Panel administrativo (`/admin`)
- **Indicadores ejecutivos:** resumen de pedidos totales, pendientes, completados, ingresos acumulados, productos agotados y alertas de stock bajo (`<= 3`).
- **CRUD completo de inventario:** alta, edición y eliminación de prendas con soporte para imagen principal + hasta 8 imágenes adicionales de galería (JPG, PNG, WEBP o GIF, máximo 5 MB por archivo) y limpieza automática de archivos huérfanos en `uploads/`.
- **Gestión de pedidos e inventario inteligente:** cambio de estado (`Pendiente`, `Completado`, `Cancelado`) con restauración automática de stock al cancelar un pedido y reserva automática si se reactiva.
- **Cumplimiento de Derechos ARCO:** anonimización directa de datos personales de clientes en pedidos (`POST /admin/api/orders/:id/anonymize`) conservando la integridad del registro contable.

### Seguridad, rendimiento y marco legal
- **Autenticación protegida:** comparación de contraseñas en tiempo constante (`crypto.timingSafeEqual`) y protección contra fuerza bruta por IP (*rate limiting*: máximo 5 intentos en ventana de 5 minutos).
- **Sesiones y cabeceras HTTP defensivas:** cookies `httpOnly`, `sameSite: lax`, `secure: auto` con `trust proxy`, eliminación de `X-Powered-By`, cabeceras `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`, además de compresión Gzip (`compression`).
- **Sanitización y validación:** limpieza anti-XSS en entradas de texto y validación estricta de precios, stock, teléfonos mexicanos (10 dígitos) y rutas/tipos de archivos subidos.
- **Privacidad y normativa mexicana (LFPDPPP / LFPC):** vistas dedicadas de Aviso de Privacidad Integral (con Política de Cookies y Derechos ARCO), Términos y Condiciones, y consentimiento expreso obligatorio en el checkout.

---

## Vistas del sistema

| Catálogo principal | Panel de inventario |
| :---: | :---: |
| ![Catálogo principal](evidencias/01_catalogo_principal.png) | ![Panel de inventario](evidencias/09_panel_administrador_inventario.png) |

| Gestión de pedidos | Arquitectura del sistema |
| :---: | :---: |
| ![Gestión de pedidos](evidencias/07_panel_administrador_pedidos.png) | ![Arquitectura del sistema](evidencias/11_arquitectura_sistema.png) |

---

## Stack tecnológico

| Capa | Tecnología | Uso |
| :--- | :--- | :--- |
| **Runtime & Backend** | Node.js 18+, Express 5 | Servidor HTTP, enrutamiento web y API REST |
| **Vistas** | EJS | Renderizado de plantillas en servidor |
| **Persistencia** | SheetJS (`xlsx`) | Base de datos portable en `data/database.xlsx` con migraciones automáticas |
| **Carga de archivos** | Multer 2 | Subida segura de imágenes y galerías de productos |
| **Sesiones y rendimiento** | `express-session`, `compression` | Gestión de sesiones administrativas y compresión Gzip |
| **Frontend** | HTML5, CSS3, JavaScript Vanilla | Interfaz responsiva, notificaciones toast y bolsa de compras |

---

## Estructura del proyecto

```text
PuntoVenta/
├── app.js                     # Punto de entrada: Express, middlewares de seguridad, sesiones y vistas
├── seed.js                    # Script opcional para poblar el catálogo inicial si está vacío
├── package.json               # Dependencias y scripts npm
├── src/
│   ├── db.js                  # Capa de acceso a datos Excel (Productos, Pedidos, stock atómico y ARCO)
│   ├── routes.js              # Rutas públicas, legales, autenticación y API REST administrativa
│   └── security.js            # Sanitización anti-XSS, validadores, rate limiting y timingSafeEqual
├── templates/
│   ├── index.ejs              # Catálogo principal y resultados de búsqueda/categoría
│   ├── producto.ejs           # Detalle individual de prenda con galería y especificaciones
│   ├── carrito.ejs            # Bolsa de compras y formulario de apartado
│   ├── login.ejs              # Inicio de sesión administrativo
│   ├── admin.ejs              # Panel de administración (métricas, pedidos e inventario)
│   ├── aviso-privacidad.ejs   # Aviso de Privacidad Integral (LFPDPPP / Cookies / ARCO)
│   ├── terminos-condiciones.ejs # Términos y Condiciones de uso y apartado en tienda
│   └── partials/
│       ├── header.ejs         # Encabezado y navegación global
│       └── footer.ejs         # Pie de página con datos del establecimiento y enlaces legales
├── public/
│   ├── css/style.css          # Estilos principales de la aplicación
│   └── js/cart.js             # Lógica del carrito de compras y checkout en el navegador
├── data/
│   └── database.xlsx          # Base de datos Excel (hojas: Productos y Pedidos)
├── uploads/                   # Imágenes de productos subidas desde el panel administrativo
├── docs/                      # Documentación de análisis, gestión y entregables del proyecto
└── evidencias/                # Capturas de pantalla y diagrama de arquitectura
```

---

## Instalación y ejecución local

### Requisitos previos
- [Node.js](https://nodejs.org/) **v18 o superior** (requerido por Express 5)
- `npm` incluido con Node.js

### Pasos

1. **Clonar el repositorio:**
   ```bash
   git clone git@github.com:Eduardomqz21/PuntoVenta.git
   cd PuntoVenta
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **(Opcional) Poblar catálogo de muestra** (solo inserta registros si `data/database.xlsx` no tiene productos):
   ```bash
   node seed.js
   ```

4. **Configurar variables de entorno** (recomendado para producción):
   ```bash
   export PORT=3000
   export NODE_ENV=production
   export SESSION_SECRET="cambia-esta-clave-por-una-cadena-larga-y-aleatoria"
   export ADMIN_PASSWORD="cambia-esta-contrasena-segura"
   ```

5. **Iniciar el servidor:**
   ```bash
   npm start
   ```

La aplicación quedará disponible en:
- **Tienda pública:** `http://localhost:3000`
- **Panel administrativo:** `http://localhost:3000/admin`

---

## Variables de entorno

| Variable | Requerida | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3000` | Puerto HTTP en el que escucha Express |
| `NODE_ENV` | No | `development` | Entorno de ejecución (`development` / `production`) |
| `SESSION_SECRET` | Recomendada | Clave interna de desarrollo | Secreto para firmar las cookies de sesión |
| `ADMIN_PASSWORD` | Recomendada | Contraseña de desarrollo | Contraseña de acceso al panel `/admin` |

> **Nota de seguridad:** En entornos productivos (por ejemplo, detrás de un reverse proxy como Cloudflare o Nginx), define siempre `SESSION_SECRET` y `ADMIN_PASSWORD` con valores robustos. El archivo `.env` está excluido del control de versiones en `.gitignore`.

---

## Rutas principales

### Tienda y API pública
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/` | Catálogo principal (admite búsqueda mediante `?q=`) |
| `GET` | `/categoria/:cat` | Filtrado de prendas por categoría |
| `GET` | `/producto/:id` | Detalle de producto con galería y prendas relacionadas |
| `GET` | `/carrito` | Bolsa de compras y formulario de registro de pedido |
| `POST` | `/checkout` | Validación en servidor, descuento atómico de stock y registro de pedido |
| `GET` | `/api/productos` | Listado JSON de productos y existencias en tiempo real |
| `GET` | `/api/productos/:id` | Detalle JSON de un producto específico |

### Vistas legales y privacidad
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/aviso-de-privacidad` | Aviso de Privacidad Integral, Cookies y Derechos ARCO |
| `GET` | `/terminos-y-condiciones` | Términos y Condiciones de uso y apartado en tienda |
| `GET` | `/politica-de-cookies` | Redirección a la sección de cookies del Aviso de Privacidad |

### Administración (requiere sesión iniciada)
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` / `POST` | `/admin/login` | Acceso administrativo con *rate limiting* por IP |
| `GET` | `/admin/logout` | Cierre seguro de sesión |
| `GET` | `/admin` | Dashboard administrativo (métricas, pedidos e inventario) |
| `POST` | `/admin/api/products` | Crear producto (imagen principal + hasta 8 imágenes extra) |
| `POST` | `/admin/api/products/:id/edit` | Editar producto, galería y especificaciones |
| `POST` | `/admin/api/products/:id/delete` | Eliminar producto y limpiar imágenes físicas sin uso |
| `POST` | `/admin/api/orders/:id/status` | Cambiar estado de pedido (`Pendiente`, `Completado`, `Cancelado`) |
| `POST` | `/admin/api/orders/:id/anonymize` | Anonimizar datos personales del cliente en un pedido (ARCO) |

---

## Modelo de datos (`data/database.xlsx`)

El archivo `data/database.xlsx` se inicializa y migra automáticamente al arrancar el servidor (`db.init()`), manteniendo dos hojas:

- **`Productos`:** `ID`, `Nombre`, `Descripcion`, `Precio`, `Stock`, `Categoria`, `Imagen`, `Imagenes` (JSON array), `Tallas`, `Color`, `Material`, `Cuidados`, `Detalles`, `FechaCreacion`.
- **`Pedidos`:** `ID`, `Fecha`, `Cliente`, `Telefono`, `Productos` (JSON array), `Total`, `Estado`.

---

## Documentación del proyecto

En la carpeta [`docs/`](docs/) se encuentran los entregables de ingeniería y gestión del proyecto (análisis de interesados, estudio costo-beneficio, matriz RACI, plan de proyecto, gestión de cambios y avances de implementación), y en [`evidencias/`](evidencias/) las capturas funcionales y el diagrama de arquitectura.

---

## Licencia

Este proyecto se distribuye bajo la licencia **ISC**.
