/**
 * Controlador de Rutas - Novedades Ameyalli
 * Administra las rutas públicas del catálogo y bolsa de compras, así como
 * las rutas administrativas protegidas con operaciones CRUD completas y seguras.
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const db = require('./db');
const { 
    sanitizeText, 
    validatePrice, 
    validateStock, 
    validatePhone, 
    checkLoginRateLimit, 
    recordFailedLogin, 
    resetLoginAttempts, 
    safeCompare 
} = require('./security');

// ==========================================
// CONFIGURACIÓN SEGURA DE MULTER (IMÁGENES)
// ==========================================

const uploadsDir = path.join(__dirname, '../uploads/');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        // Generar nombre pseudoaleatorio con timestamp y hash para evitar colisiones y path traversal
        const uniqueSuffix = Date.now() + '-' + crypto.randomBytes(4).toString('hex');
        cb(null, `prod-${uniqueSuffix}${ext}`);
    }
});

const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error('Tipo de archivo no permitido. Solo se aceptan imágenes JPG, PNG, WEBP o GIF.'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // Límite de 5 MB
    fileFilter: fileFilter
});

// Middleware para atrapar errores específicos de Multer (una imagen o galería múltiple)
const uploadMiddleware = (fieldName) => (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ success: false, message: 'La imagen excede el límite máximo permitido de 5 MB.' });
            }
            return res.status(400).json({ success: false, message: `Error en la subida de imagen: ${err.message}` });
        } else if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }
        next();
    });
};

const uploadProductImagesMiddleware = (req, res, next) => {
    upload.fields([
        { name: 'imagen', maxCount: 1 },
        { name: 'imagenes_extra', maxCount: 8 }
    ])(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ success: false, message: 'Una de las imágenes excede el límite máximo permitido de 5 MB.' });
            }
            if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                return res.status(400).json({ success: false, message: 'Se superó el límite de imágenes permitidas (máximo 8 adicionales).' });
            }
            return res.status(400).json({ success: false, message: `Error en la subida de imágenes: ${err.message}` });
        } else if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }
        next();
    });
};

/**
 * Sanitiza texto multilínea (como detalles/características) preservando saltos de línea limpios.
 */
function sanitizeMultilineText(str, maxLength = 1500) {
    if (typeof str !== 'string') return '';
    return str
        .split(/\r?\n|\|/)
        .map(line => sanitizeText(line, 200))
        .filter(Boolean)
        .join('\n')
        .slice(0, maxLength);
}

/**
 * Valida que una URL de imagen pertenezca a rutas permitidas.
 */
function isAllowedImageUrl(url) {
    if (typeof url !== 'string') return false;
    const clean = url.trim();
    return clean.startsWith('/uploads/') || clean.startsWith('/img/') || clean.startsWith('http://') || clean.startsWith('https://');
}

// ==========================================
// MIDDLEWARES DE AUTENTICACIÓN Y ROLES
// ==========================================

const requireAuth = (req, res, next) => {
    if (req.session && req.session.isAdmin) {
        next();
    } else {
        // Si es una petición AJAX/API, responder JSON 401 en lugar de redirigir bruscamente
        const isAjax = req.xhr || (req.headers.accept && req.headers.accept.includes('application/json')) || req.path.startsWith('/api/');
        if (isAjax) {
            return res.status(401).json({ success: false, message: 'Sesión no autorizada o expirada. Por favor inicia sesión.' });
        }
        res.redirect('/admin/login');
    }
};

// ==========================================
// RUTAS PÚBLICAS (TIENDA Y CATÁLOGO)
// ==========================================

// Página principal del catálogo
router.get('/', (req, res) => {
    const products = db.getProducts();
    const searchQuery = sanitizeText(req.query.q || '');
    
    let filtered = products;
    if (searchQuery) {
        const queryLower = searchQuery.toLowerCase();
        filtered = filtered.filter(p => 
            p.Nombre.toLowerCase().includes(queryLower) || 
            p.Descripcion.toLowerCase().includes(queryLower) ||
            p.Categoria.toLowerCase().includes(queryLower)
        );
    }

    res.render('index', { 
        products: filtered, 
        category: searchQuery ? `Búsqueda: "${searchQuery}"` : 'Todos los Productos',
        searchQuery 
    });
});

// Filtrado por categoría específica
router.get('/categoria/:cat', (req, res) => {
    const cat = sanitizeText(req.params.cat);
    const allProducts = db.getProducts();
    const products = allProducts.filter(p => p.Categoria.toLowerCase() === cat.toLowerCase());
    
    res.render('index', { 
        products, 
        category: cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase(),
        searchQuery: ''
    });
});

// Página de detalle individual de una prenda con galería de fotos y especificaciones
router.get('/producto/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const product = db.getProduct(id);

    if (!product) {
        return res.status(404).render('index', {
            products: [],
            category: 'Prenda No Encontrada',
            searchQuery: ''
        });
    }

    const allProducts = db.getProducts();
    const sameCategory = allProducts.filter(
        p => p.ID !== product.ID && p.Categoria.toLowerCase() === product.Categoria.toLowerCase()
    );
    const otherProducts = allProducts.filter(
        p => p.ID !== product.ID && p.Categoria.toLowerCase() !== product.Categoria.toLowerCase()
    );
    const relatedProducts = [...sameCategory, ...otherProducts].slice(0, 4);

    res.render('producto', {
        product,
        relatedProducts,
        category: product.Categoria,
        searchQuery: ''
    });
});

// API pública para consultar productos y stock en tiempo real
router.get('/api/productos', (req, res) => {
    const products = db.getProducts();
    res.json({ success: true, products });
});

router.get('/api/productos/:id', (req, res) => {
    const product = db.getProduct(sanitizeText(req.params.id, 64));
    if (!product) {
        return res.status(404).json({ success: false, message: 'Prenda no encontrada.' });
    }
    res.json({ success: true, product });
});

// Vista de la bolsa de compras
router.get('/carrito', (req, res) => {
    res.render('carrito');
});

// ==========================================
// RUTAS LEGALES Y DE PRIVACIDAD (LFPDPPP / LFPC)
// ==========================================

// Aviso de Privacidad Integral (incluye sección de cookies y derechos ARCO)
router.get('/aviso-de-privacidad', (req, res) => {
    res.render('aviso-privacidad');
});

// Términos y Condiciones de Uso y Apartado en Tienda
router.get('/terminos-y-condiciones', (req, res) => {
    res.render('terminos-condiciones');
});

// Redirección amigable para Política de Cookies
router.get('/politica-de-cookies', (req, res) => {
    res.redirect('/aviso-de-privacidad#cookies');
});

// Procesamiento de checkout con validación estricta en servidor y descuento de stock
router.post('/checkout', (req, res) => {
    try {
        const { cliente, telefono, productos_json, acepta_privacidad } = req.body;

        // 0. Validación de consentimiento expreso del Aviso de Privacidad (LFPDPPP)
        const privacyAccepted = acepta_privacidad === true || acepta_privacidad === 'true' || acepta_privacidad === 'on';
        if (!privacyAccepted) {
            return res.status(400).json({
                success: false,
                message: 'Debes leer y aceptar el Aviso de Privacidad y los Términos y Condiciones para registrar tu pedido.'
            });
        }

        // 1. Sanitización y validación del cliente
        const clienteSanitizado = sanitizeText(cliente, 100);
        if (!clienteSanitizado || clienteSanitizado.length < 3) {
            return res.status(400).json({ 
                success: false, 
                message: 'Por favor ingresa un nombre de cliente válido (mínimo 3 caracteres).' 
            });
        }

        // 2. Validación del teléfono
        const telefonoLimpio = String(telefono || '').replace(/\D/g, '');
        if (telefonoLimpio.length !== 10) {
            return res.status(400).json({ 
                success: false, 
                message: 'Por favor ingresa un número de teléfono válido de 10 dígitos.' 
            });
        }

        // 3. Validación de los productos recibidos
        let cartItems = [];
        try {
            cartItems = typeof productos_json === 'string' ? JSON.parse(productos_json) : productos_json;
        } catch (e) {
            return res.status(400).json({ success: false, message: 'Estructura de productos en el carrito no válida.' });
        }

        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({ success: false, message: 'La bolsa de compras se encuentra vacía.' });
        }

        // 4. Verificación de precios y stock oficial en la base de datos (NUNCA confiar en precios del cliente)
        const allDbProducts = db.getProducts();
        let calculatedTotal = 0;
        const validatedItemsForOrder = [];

        for (const item of cartItems) {
            const dbProduct = allDbProducts.find(p => String(p.ID) === String(item.id));
            if (!dbProduct) {
                return res.status(400).json({ 
                    success: false, 
                    message: `El producto "${sanitizeText(item.nombre)}" ya no existe en el inventario.` 
                });
            }

            const cantidad = parseInt(item.cantidad, 10);
            if (isNaN(cantidad) || cantidad <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Cantidad inválida para el producto "${dbProduct.Nombre}".` 
                });
            }

            if (dbProduct.Stock < cantidad) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Stock insuficiente para "${dbProduct.Nombre}". Disponibles: ${dbProduct.Stock}, solicitados: ${cantidad}.` 
                });
            }

            const subtotal = dbProduct.Precio * cantidad;
            calculatedTotal += subtotal;

            validatedItemsForOrder.push({
                id: dbProduct.ID,
                nombre: dbProduct.Nombre,
                precio: dbProduct.Precio,
                cantidad: cantidad,
                subtotal: subtotal
            });
        }

        // 5. Descuento atómico de stock en database.xlsx
        db.reduceProductStock(validatedItemsForOrder.map(item => ({ id: item.id, cantidad: item.cantidad })));

        // 6. Registro oficial del pedido
        const newOrder = db.addOrder({
            Cliente: clienteSanitizado,
            Telefono: telefonoLimpio,
            Productos: validatedItemsForOrder,
            Total: Math.round(calculatedTotal * 100) / 100
        });

        console.log(`[Venta] Pedido #${newOrder.ID} generado con éxito por $${newOrder.Total} MXN (Aviso de privacidad aceptado).`);

        res.json({ 
            success: true, 
            message: '¡Pedido generado con éxito! Te esperamos en Nicolás Bravo 100, El Verde, C.P. 46596, Guadalajara.',
            orderId: newOrder.ID,
            total: newOrder.Total,
            storeAddress: res.locals.storeInfo ? res.locals.storeInfo.address : 'Nicolás Bravo 100, El Verde, C.P. 46596, Guadalajara'
        });

    } catch (err) {
        console.error('[Checkout Error]', err.message);
        res.status(500).json({ success: false, message: err.message || 'Error interno al procesar el pedido.' });
    }
});

// ==========================================
// RUTAS DE ADMINISTRACIÓN Y AUTENTICACIÓN
// ==========================================

// Vista de Login
router.get('/admin/login', (req, res) => {
    if (req.session && req.session.isAdmin) {
        return res.redirect('/admin');
    }
    res.render('login', { error: null });
});

// Procesamiento de Login con Rate Limiting y protección contra ataques de temporización
router.post('/admin/login', (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress || '127.0.0.1';

    // 1. Verificar límite de tasa de intentos (fuerza bruta)
    const rateCheck = checkLoginRateLimit(clientIp);
    if (!rateCheck.allowed) {
        return res.render('login', { 
            error: `Demasiados intentos fallidos. Por favor espera ${rateCheck.waitMinutes} minuto(s) antes de intentar de nuevo.` 
        });
    }

    const { password } = req.body;
    const expectedPassword = process.env.ADMIN_PASSWORD || 'ameyalli123';

    if (password && safeCompare(password, expectedPassword)) {
        resetLoginAttempts(clientIp);
        req.session.isAdmin = true;
        req.session.adminUser = 'Administrador General';
        console.log(`[Seguridad] Acceso concedido al panel administrativo desde ${clientIp}`);
        res.redirect('/admin');
    } else {
        recordFailedLogin(clientIp);
        const attemptsLeft = rateCheck.remainingAttempts - 1;
        console.warn(`[Seguridad] Intento fallido de login desde ${clientIp}. Intentos restantes: ${attemptsLeft}`);
        res.render('login', { 
            error: `Contraseña incorrecta. Intentos restantes antes de bloqueo temporal: ${Math.max(0, attemptsLeft)}` 
        });
    }
});

// Cierre de sesión seguro
router.get('/admin/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/admin/login');
    });
});

// Dashboard Administrativo principal
router.get('/admin', requireAuth, (req, res) => {
    const products = db.getProducts();
    const orders = db.getOrders();

    // Cálculo de estadísticas ejecutivas para el administrador
    const totalPedidos = orders.length;
    const pedidosPendientes = orders.filter(o => o.Estado === 'Pendiente').length;
    const pedidosCompletados = orders.filter(o => o.Estado === 'Completado').length;
    const ingresosTotales = orders
        .filter(o => o.Estado === 'Completado')
        .reduce((sum, o) => sum + (parseFloat(o.Total) || 0), 0);
    const productosAgotados = products.filter(p => p.Stock <= 0).length;
    const productosStockBajo = products.filter(p => p.Stock > 0 && p.Stock <= 3).length;

    const stats = {
        totalPedidos,
        pedidosPendientes,
        pedidosCompletados,
        ingresosTotales,
        totalProductos: products.length,
        productosAgotados,
        productosStockBajo
    };

    res.render('admin', {
        products,
        orders,
        stats,
        error: null,
        adminUser: req.session.adminUser || 'Administrador'
    });
});

// ==========================================
// API REST ADMINISTRATIVA (OPERACIONES CRUD CON TOASTS)
// ==========================================

// CREAR PRODUCTO (POST /admin/api/products)
router.post('/admin/api/products', requireAuth, uploadProductImagesMiddleware, (req, res) => {
    try {
        const { nombre, descripcion, precio, stock, categoria, imagen_url, tallas, color, material, cuidados, detalles } = req.body;

        // Validaciones
        const cleanNombre = sanitizeText(nombre, 100);
        if (!cleanNombre || cleanNombre.length < 3) {
            return res.status(400).json({ success: false, message: 'El nombre del producto debe tener al menos 3 caracteres.' });
        }

        const validPrice = validatePrice(precio);
        if (validPrice === null) {
            return res.status(400).json({ success: false, message: 'El precio debe ser un número positivo válido.' });
        }

        const validStock = validateStock(stock);
        if (validStock === null) {
            return res.status(400).json({ success: false, message: 'El stock debe ser un número entero no negativo (0 o mayor).' });
        }

        const cleanCategoria = sanitizeText(categoria, 50) || 'Hombre';
        const cleanDesc = sanitizeText(descripcion, 1500);
        const cleanTallas = sanitizeText(tallas, 120);
        const cleanColor = sanitizeText(color, 100);
        const cleanMaterial = sanitizeText(material, 180);
        const cleanCuidados = sanitizeText(cuidados, 300);
        const cleanDetalles = sanitizeMultilineText(detalles, 1500);

        // Determinar imagen principal y galería adicional
        const mainFile = req.files && req.files.imagen && req.files.imagen[0];
        const extraFiles = (req.files && req.files.imagenes_extra) ? req.files.imagenes_extra : [];

        let imagenPath = '';
        if (mainFile) {
            imagenPath = '/uploads/' + mainFile.filename;
        } else if (imagen_url && typeof imagen_url === 'string' && isAllowedImageUrl(imagen_url)) {
            imagenPath = imagen_url.trim();
        }

        const gallery = [];
        if (imagenPath) gallery.push(imagenPath);
        extraFiles.forEach(file => {
            const p = '/uploads/' + file.filename;
            if (!gallery.includes(p)) gallery.push(p);
        });
        if (!imagenPath && gallery.length > 0) {
            imagenPath = gallery[0];
        }

        const newProd = db.addProduct({
            Nombre: cleanNombre,
            Descripcion: cleanDesc,
            Precio: validPrice,
            Stock: validStock,
            Categoria: cleanCategoria,
            Imagen: imagenPath,
            Imagenes: gallery,
            Tallas: cleanTallas,
            Color: cleanColor,
            Material: cleanMaterial,
            Cuidados: cleanCuidados,
            Detalles: cleanDetalles
        });

        console.log(`[Admin] Producto creado: "${newProd.Nombre}" con ID ${newProd.ID} (${newProd.Imagenes.length} foto(s))`);

        res.status(201).json({ 
            success: true, 
            message: `Producto "${newProd.Nombre}" agregado correctamente al inventario.`,
            product: newProd 
        });

    } catch (err) {
        console.error('[Admin Error]', err);
        res.status(500).json({ success: false, message: 'Error interno al registrar el producto.' });
    }
});

// EDITAR PRODUCTO (POST /admin/api/products/:id/edit)
router.post('/admin/api/products/:id/edit', requireAuth, uploadProductImagesMiddleware, (req, res) => {
    try {
        const { id } = req.params;
        const {
            nombre, descripcion, precio, stock, categoria, imagen_url,
            tallas, color, material, cuidados, detalles, imagenes_existentes
        } = req.body;

        const existing = db.getProduct(id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'El producto a editar no existe.' });
        }

        const cleanNombre = sanitizeText(nombre, 100);
        if (!cleanNombre || cleanNombre.length < 3) {
            return res.status(400).json({ success: false, message: 'El nombre del producto debe tener al menos 3 caracteres.' });
        }

        const validPrice = validatePrice(precio);
        if (validPrice === null) {
            return res.status(400).json({ success: false, message: 'El precio debe ser un número positivo válido.' });
        }

        const validStock = validateStock(stock);
        if (validStock === null) {
            return res.status(400).json({ success: false, message: 'El stock debe ser un número entero no negativo (0 o mayor).' });
        }

        const cleanCategoria = sanitizeText(categoria, 50) || existing.Categoria;
        const cleanDesc = sanitizeText(descripcion, 1500);
        const cleanTallas = tallas !== undefined ? sanitizeText(tallas, 120) : existing.Tallas;
        const cleanColor = color !== undefined ? sanitizeText(color, 100) : existing.Color;
        const cleanMaterial = material !== undefined ? sanitizeText(material, 180) : existing.Material;
        const cleanCuidados = cuidados !== undefined ? sanitizeText(cuidados, 300) : existing.Cuidados;
        const cleanDetalles = detalles !== undefined ? sanitizeMultilineText(detalles, 1500) : existing.Detalles;

        const mainFile = req.files && req.files.imagen && req.files.imagen[0];
        const extraFiles = (req.files && req.files.imagenes_extra) ? req.files.imagenes_extra : [];

        // Galería existente que el administrador decidió conservar
        let keptGallery = Array.isArray(existing.Imagenes) ? [...existing.Imagenes] : (existing.Imagen ? [existing.Imagen] : []);
        if (imagenes_existentes !== undefined) {
            try {
                const parsed = typeof imagenes_existentes === 'string' ? JSON.parse(imagenes_existentes) : imagenes_existentes;
                if (Array.isArray(parsed)) {
                    keptGallery = parsed.filter(isAllowedImageUrl).map(s => s.trim());
                }
            } catch (e) {
                console.warn('[Admin] No se pudo parsear imagenes_existentes:', e.message);
            }
        }

        let imagenPath = keptGallery[0] || existing.Imagen || '';
        if (mainFile) {
            imagenPath = '/uploads/' + mainFile.filename;
            // Reemplazar o anteponer la nueva imagen principal
            keptGallery = [imagenPath, ...keptGallery.filter(img => img !== existing.Imagen && img !== imagenPath)];
        } else if (imagen_url !== undefined && typeof imagen_url === 'string' && imagen_url.trim() !== '') {
            const cleanUrl = imagen_url.trim();
            if (isAllowedImageUrl(cleanUrl)) {
                imagenPath = cleanUrl;
                keptGallery = [imagenPath, ...keptGallery.filter(img => img !== imagenPath)];
            }
        }

        // Agregar nuevas fotografías adicionales a la galería
        extraFiles.forEach(file => {
            const newPath = '/uploads/' + file.filename;
            if (!keptGallery.includes(newPath)) {
                keptGallery.push(newPath);
            }
        });

        if (!imagenPath && keptGallery.length > 0) {
            imagenPath = keptGallery[0];
        }

        // Eliminar físicamente archivos de galería quitados por el admin (si nadie más los usa)
        const oldImages = Array.isArray(existing.Imagenes) ? existing.Imagenes : (existing.Imagen ? [existing.Imagen] : []);
        const removedImages = oldImages.filter(img => !keptGallery.includes(img));
        if (removedImages.length > 0) {
            const otherProducts = db.getProducts().filter(p => String(p.ID) !== String(id));
            const usedByOthers = new Set();
            otherProducts.forEach(p => {
                if (p.Imagen) usedByOthers.add(p.Imagen);
                (p.Imagenes || []).forEach(img => usedByOthers.add(img));
            });
            removedImages.forEach(imgUrl => {
                if (imgUrl.startsWith('/uploads/') && !usedByOthers.has(imgUrl)) {
                    try {
                        const oldPath = path.join(__dirname, '..', imgUrl);
                        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
                    } catch (e) {
                        console.warn('[Admin] No se pudo borrar imagen previa:', e.message);
                    }
                }
            });
        }

        const updated = db.updateProduct(id, {
            Nombre: cleanNombre,
            Descripcion: cleanDesc,
            Precio: validPrice,
            Stock: validStock,
            Categoria: cleanCategoria,
            Imagen: imagenPath,
            Imagenes: keptGallery,
            Tallas: cleanTallas,
            Color: cleanColor,
            Material: cleanMaterial,
            Cuidados: cleanCuidados,
            Detalles: cleanDetalles
        });

        console.log(`[Admin] Producto actualizado: "${updated.Nombre}" (Stock: ${updated.Stock}, Fotos: ${updated.Imagenes.length})`);

        res.json({ 
            success: true, 
            message: `Producto "${updated.Nombre}" actualizado exitosamente.`,
            product: updated 
        });

    } catch (err) {
        console.error('[Admin Edit Error]', err);
        res.status(500).json({ success: false, message: 'Error interno al actualizar el producto.' });
    }
});

// ELIMINAR PRODUCTO (POST /admin/api/products/:id/delete)
router.post('/admin/api/products/:id/delete', requireAuth, (req, res) => {
    try {
        const { id } = req.params;
        const product = db.getProduct(id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
        }

        const deleted = db.deleteProduct(id);
        if (!deleted) {
            return res.status(500).json({ success: false, message: 'No se pudo eliminar el producto.' });
        }

        console.log(`[Admin] Producto eliminado: "${product.Nombre}" (ID: ${id})`);

        res.json({ 
            success: true, 
            message: `El producto "${product.Nombre}" fue eliminado del catálogo correctamente.` 
        });

    } catch (err) {
        console.error('[Admin Delete Error]', err);
        res.status(500).json({ success: false, message: 'Error interno al eliminar el producto.' });
    }
});

// ACTUALIZAR ESTADO DE PEDIDO (POST /admin/api/orders/:id/status)
router.post('/admin/api/orders/:id/status', requireAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        const allowedStatus = ['Pendiente', 'Completado', 'Cancelado'];
        if (!allowedStatus.includes(estado)) {
            return res.status(400).json({ success: false, message: 'Estado de pedido no válido.' });
        }

        const updatedOrder = db.updateOrderStatus(id, estado);
        if (!updatedOrder) {
            return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });
        }

        console.log(`[Admin] Pedido #${id} actualizado a estado "${estado}"`);

        res.json({ 
            success: true, 
            message: `Pedido #${id} actualizado a estado "${estado}".`,
            order: updatedOrder 
        });

    } catch (err) {
        console.error('[Admin Order Error]', err);
        res.status(500).json({ success: false, message: 'Error interno al actualizar el pedido.' });
    }
});

// ANONIMIZAR DATOS PERSONALES DE UN PEDIDO (SOLICITUD ARCO - CANCELACIÓN)
router.post('/admin/api/orders/:id/anonymize', requireAuth, (req, res) => {
    try {
        const { id } = req.params;
        const anonymized = db.anonymizeOrderCustomer(id);
        if (!anonymized) {
            return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });
        }

        console.log(`[Privacidad/ARCO] Datos personales anonimizados para el pedido #${id}`);

        res.json({
            success: true,
            message: `Datos personales del pedido #${id} eliminados/anonimizados conforme a solicitud ARCO.`,
            order: anonymized
        });
    } catch (err) {
        console.error('[Admin ARCO Error]', err);
        res.status(500).json({ success: false, message: 'Error interno al anonimizar los datos del pedido.' });
    }
});

// Soporte retrocompatible para formularios estándar tradicionales
router.post('/admin/add-product', requireAuth, uploadMiddleware('imagen'), (req, res) => {
    const { nombre, descripcion, precio, stock, categoria } = req.body;
    db.addProduct({
        Nombre: sanitizeText(nombre, 100),
        Descripcion: sanitizeText(descripcion, 500),
        Precio: validatePrice(precio) || 0,
        Stock: validateStock(stock) || 0,
        Categoria: sanitizeText(categoria, 50) || 'Hombre',
        Imagen: req.file ? '/uploads/' + req.file.filename : ''
    });
    res.redirect('/admin?toast=created');
});

router.post('/admin/delete-product/:id', requireAuth, (req, res) => {
    db.deleteProduct(req.params.id);
    res.redirect('/admin?toast=deleted');
});

router.post('/admin/update-order/:id', requireAuth, (req, res) => {
    const { estado } = req.body;
    db.updateOrderStatus(req.params.id, estado || 'Completado');
    res.redirect('/admin?toast=order_updated');
});

module.exports = router;
