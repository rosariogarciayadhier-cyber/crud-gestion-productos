
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const archivoProductos = path.join(__dirname, 'data', 'productos.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function obtenerProductos() {
    return JSON.parse(fs.readFileSync(archivoProductos, 'utf8'));
}

function guardarProductos(productos) {
    fs.writeFileSync(
        archivoProductos,
        JSON.stringify(productos, null, 2)
    );
}

// Validar los datos recibidos
function validarProducto(datos) {
    const { nombre, precio, stock, categoria } = datos;

    if (
        !nombre ||
        precio === undefined ||
        stock === undefined ||
        !categoria ||
        !Number.isFinite(Number(precio)) ||
        Number(precio) < 0 ||
        !Number.isInteger(Number(stock)) ||
        Number(stock) < 0
    ) {
        return false;
    }

    return true;
}

// Obtener todos los productos
app.get('/api/productos', (req, res) => {
    res.json(obtenerProductos());
});

// Crear un producto
app.post('/api/productos', (req, res) => {
    if (!validarProducto(req.body)) {
        return res.status(400).json({
            mensaje: 'Datos del producto inválidos'
        });
    }

    const productos = obtenerProductos();

    const nuevoProducto = {
        id: Date.now().toString(),
        nombre: req.body.nombre.trim(),
        descripcion: req.body.descripcion || '',
        precio: Number(req.body.precio),
        stock: Number(req.body.stock),
        categoria: req.body.categoria,
        disponible: req.body.disponible !== false
    };

    productos.push(nuevoProducto);
    guardarProductos(productos);

    res.status(201).json(nuevoProducto);
});

// Actualizar un producto
app.put('/api/productos/:id', (req, res) => {
    const productos = obtenerProductos();

    const indice = productos.findIndex(
        producto => String(producto.id) === String(req.params.id)
    );

    if (indice === -1) {
        return res.status(404).json({
            mensaje: 'Producto no encontrado'
        });
    }

    if (!validarProducto(req.body)) {
        return res.status(400).json({
            mensaje: 'Datos del producto inválidos'
        });
    }

    const productoAnterior = productos[indice];

    productos[indice] = {
        id: productoAnterior.id,
        nombre: req.body.nombre.trim(),
        descripcion: req.body.descripcion || '',
        precio: Number(req.body.precio),
        stock: Number(req.body.stock),
        categoria: req.body.categoria,
        disponible: req.body.disponible !== false
    };

    guardarProductos(productos);

    res.json(productos[indice]);
});

// Eliminar un producto
app.delete('/api/productos/:id', (req, res) => {
    let productos = obtenerProductos();

    const existe = productos.some(
        producto => String(producto.id) === String(req.params.id)
    );

    if (!existe) {
        return res.status(404).json({
            mensaje: 'Producto no encontrado'
        });
    }

    productos = productos.filter(
        producto => String(producto.id) !== String(req.params.id)
    );

    guardarProductos(productos);

    res.json({
        mensaje: 'Producto eliminado correctamente'
    });
});

app.listen(PORT, () => {
    console.log(`Servidor funcionando en http://localhost:${PORT}`);
});
