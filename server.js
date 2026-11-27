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
    fs.writeFileSync(archivoProductos, JSON.stringify(productos, null, 2));
}


app.get('/api/productos', (req, res) => {
    res.json(obtenerProductos());
});


app.post('/api/productos', (req, res) => {
    const { nombre, descripcion, precio, stock, categoria } = req.body;

    if (!nombre || precio === undefined || stock === undefined || !categoria) {
        return res.status(400).json({ mensaje: 'Completa los campos obligatorios' });
    }

    if (Number(precio) < 0 || Number(stock) < 0 ||
        !Number.isFinite(Number(precio)) ||
        !Number.isInteger(Number(stock))) {
        return res.status(400).json({ mensaje: 'Precio o stock inválido' });
    }

    const productos = obtenerProductos();

    const nuevoProducto = {
        id: Date.now().toString(),
        nombre,
        descripcion: descripcion || '',
        precio: Number(precio),
        stock: Number(stock),
        categoria
    };

    productos.push(nuevoProducto);
    guardarProductos(productos);

    res.status(201).json(nuevoProducto);
});


app.put('/api/productos/:id', (req, res) => {
    const productos = obtenerProductos();
    const indice = productos.findIndex(p => p.id === req.params.id);

    if (indice === -1) {
        return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const { nombre, descripcion, precio, stock, categoria } = req.body;

    if (!nombre || precio === undefined || stock === undefined || !categoria ||
        !Number.isFinite(Number(precio)) || Number(precio) < 0 ||
        !Number.isInteger(Number(stock)) || Number(stock) < 0) {
        return res.status(400).json({ mensaje: 'Datos del producto inválidos' });
    }

    productos[indice] = {
        id: req.params.id,
        nombre,
        descripcion: descripcion || '',
        precio: Number(precio),
        stock: Number(stock),
        categoria
    };

    guardarProductos(productos);

    res.json(productos[indice]);
});


app.delete('/api/productos/:id', (req, res) => {
    let productos = obtenerProductos();

    const existe = productos.some(p => p.id === req.params.id);

    if (!existe) {
        return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    productos = productos.filter(p => p.id !== req.params.id);
    guardarProductos(productos);

    res.json({ mensaje: 'Producto eliminado correctamente' });
});

app.listen(PORT, () => {
    console.log(`Servidor funcionando en http://localhost:${PORT}`);
});