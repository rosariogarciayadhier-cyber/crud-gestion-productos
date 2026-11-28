
const API_URL = '/api/productos';

let productos = [];

const formulario = document.getElementById('formProducto');
const modal = document.getElementById('modalProducto');

async function cargarProductos() {
    try {
        const respuesta = await fetch(API_URL);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los productos');
        }

        productos = await respuesta.json();
        mostrarProductos();
        actualizarEstadisticas();

    } catch (error) {
        console.error(error);
        document.getElementById('tablaProductos').innerHTML =
            '<tr><td colspan="6" class="empty">Error al conectar con el servidor.</td></tr>';
    }
}

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caracter]);
}

function mostrarProductos() {
    const tabla = document.getElementById('tablaProductos');
    const busqueda = document.getElementById('busqueda').value.toLowerCase();
    const categoria = document.getElementById('filtroCategoria').value;
    const disponibilidad = document.getElementById('filtroDisponibilidad').value;

    const filtrados = productos.filter(producto => {
        const coincideNombre = producto.nombre.toLowerCase().includes(busqueda);
        const coincideCategoria = categoria === '' || producto.categoria === categoria;
        const disponible = producto.disponible !== false;

        const coincideDisponibilidad =
            disponibilidad === 'todos' ||
            (disponibilidad === 'disponibles' && disponible) ||
            (disponibilidad === 'no-disponibles' && !disponible);

        return coincideNombre && coincideCategoria && coincideDisponibilidad;
    });

    const orden = document.getElementById('ordenProductos').value;

    filtrados.sort((a, b) => {
        switch (orden) {
            case 'nombre-asc':
                return a.nombre.localeCompare(b.nombre);
            case 'nombre-desc':
                return b.nombre.localeCompare(a.nombre);
            case 'precio-asc':
                return Number(a.precio) - Number(b.precio);
            case 'precio-desc':
                return Number(b.precio) - Number(a.precio);
            case 'stock-asc':
                return Number(a.stock) - Number(b.stock);
            case 'stock-desc':
                return Number(b.stock) - Number(a.stock);
            default:
                return 0;
        }
    });

    if (filtrados.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="empty">No se encontraron productos.</td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = filtrados.map(producto => `
        <tr>
            <td>
                <strong>${escaparHTML(producto.nombre)}</strong>
                <br>
                <small>${escaparHTML(producto.descripcion || '')}</small>
            </td>
            <td><span class="badge">${escaparHTML(producto.categoria)}</span></td>
            <td>RD$ ${Number(producto.precio).toLocaleString('es-DO', {
                minimumFractionDigits: 2
            })}</td>
            <td>${producto.stock}</td>
            <td>
                <span class="badge">
                    ${producto.disponible !== false ? 'Disponible' : 'No disponible'}
                </span>
            </td>
            <td>
                <button class="action-btn edit-btn" data-action="editar" data-id="${escaparHTML(producto.id)}">
                    Editar
                </button>
                <button class="action-btn delete-btn" data-action="eliminar" data-id="${escaparHTML(producto.id)}">
                    Eliminar
                </button>
            </td>
        </tr>
    `).join('');
}

function actualizarEstadisticas() {
    const total = productos.length;

    const valor = productos.reduce((suma, producto) => {
        return suma + producto.precio * producto.stock;
    }, 0);

    const stockBajo = productos.filter(producto => producto.stock <= 5).length;

    document.getElementById('totalProductos').textContent = total;

    document.getElementById('valorInventario').textContent =
        'RD$ ' + valor.toLocaleString('es-DO', {
            minimumFractionDigits: 2
        });

    document.getElementById('stockBajo').textContent = stockBajo;
}

function abrirFormulario(producto = null) {
    formulario.reset();
    document.getElementById('productoId').value = '';

    if (producto) {
        document.getElementById('tituloModal').textContent = 'Editar producto';

        document.getElementById('productoId').value = producto.id;
        document.getElementById('nombre').value = producto.nombre;
        document.getElementById('descripcion').value = producto.descripcion || '';
        document.getElementById('categoria').value = producto.categoria;
        document.getElementById('precio').value = producto.precio;
        document.getElementById('stock').value = producto.stock;
        document.getElementById('disponible').value =
            String(producto.disponible !== false);

    } else {
        document.getElementById('tituloModal').textContent = 'Nuevo producto';
        document.getElementById('disponible').value = 'true';
    }

    modal.style.display = 'flex';
}

function cerrarFormulario() {
    modal.style.display = 'none';
}

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const id = document.getElementById('productoId').value;

    const producto = {
        nombre: document.getElementById('nombre').value.trim(),
        descripcion: document.getElementById('descripcion').value.trim(),
        categoria: document.getElementById('categoria').value,
        precio: Number(document.getElementById('precio').value),
        stock: Number(document.getElementById('stock').value),
        disponible: document.getElementById('disponible').value === 'true'
    };

    try {
        const respuesta = await fetch(
            id ? `${API_URL}/${encodeURIComponent(id)}` : API_URL,
            {
                method: id ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(producto)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo guardar el producto');
        }

        alert(id ? 'Producto actualizado correctamente' : 'Producto registrado correctamente');

        cerrarFormulario();
        await cargarProductos();

    } catch (error) {
        alert(error.message);
    }
});

async function eliminarProducto(id) {
    const confirmar = confirm('¿Estás seguro de eliminar este producto?');

    if (!confirmar) return;

    try {
        const respuesta = await fetch(
            `${API_URL}/${encodeURIComponent(id)}`,
            { method: 'DELETE' }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo eliminar el producto');
        }

        alert('Producto eliminado correctamente');
        await cargarProductos();

    } catch (error) {
        alert(error.message);
    }
}

document.getElementById('tablaProductos').addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-action]');

    if (!boton) return;

    const id = boton.dataset.id;
    const producto = productos.find(p => p.id === id);

    if (!producto) return;

    if (boton.dataset.action === 'editar') {
        abrirFormulario(producto);
    }

    if (boton.dataset.action === 'eliminar') {
        eliminarProducto(id);
    }
});

document.getElementById('busqueda').addEventListener('input', mostrarProductos);
document.getElementById('filtroCategoria').addEventListener('change', mostrarProductos);
document.getElementById('ordenProductos').addEventListener('change', mostrarProductos);
document.getElementById('filtroDisponibilidad').addEventListener('change', mostrarProductos);

cargarProductos();

