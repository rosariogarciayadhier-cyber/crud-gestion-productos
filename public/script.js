
const API_URL = '/api/productos';

let productos = [];

const tablaProductos = document.getElementById('tablaProductos');
const formProducto = document.getElementById('formProducto');
const modalProducto = document.getElementById('modalProducto');

const btnNuevoProducto = document.getElementById('btnNuevoProducto');
const btnCerrarModal = document.getElementById('btnCerrarModal');
const btnCancelarModal = document.getElementById('btnCancelarModal');

const busqueda = document.getElementById('busqueda');
const filtroCategoria = document.getElementById('filtroCategoria');
const ordenProductos = document.getElementById('ordenProductos');
const filtroDisponibilidad = document.getElementById('filtroDisponibilidad');

const formatoMoneda = new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP'
});

// Normalizar texto para facilitar las búsquedas.
function normalizarTexto(texto = '') {
    return String(texto)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

// Escapar caracteres HTML para evitar inyección de código.
function escaparHTML(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Convertir valores a números seguros.
function toNumeroSeguro(valor, porDefecto = 0) {
    const numero = Number(valor);

    return Number.isFinite(numero) ? numero : porDefecto;
}

// Determinar disponibilidad del producto.
function estaDisponible(producto) {
    return producto.disponible !== false &&
           toNumeroSeguro(producto.stock) > 0;
}

// Obtener mensajes de error del servidor.
async function obtenerMensajeError(respuesta, mensajePorDefecto) {
    try {
        const data = await respuesta.json();

        return data.mensaje ||
               data.message ||
               mensajePorDefecto;

    } catch {
        return mensajePorDefecto;
    }
}

// Cargar productos desde la API.
async function cargarProductos() {
    try {
        const respuesta = await fetch(API_URL);

        if (!respuesta.ok) {
            const mensaje = await obtenerMensajeError(
                respuesta,
                'Error al cargar productos'
            );

            throw new Error(mensaje);
        }

        const datos = await respuesta.json();

        productos = Array.isArray(datos) ? datos : [];

        mostrarProductos();
        actualizarEstadisticas();

    } catch (error) {
        console.error('Error:', error);

        tablaProductos.innerHTML = `
            <tr>
                <td colspan="6">
                    Error al cargar los productos:
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// Actualizar estadísticas del inventario.
function actualizarEstadisticas() {

    const total = productos.length;

    const valorTotal = productos.reduce((suma, producto) => {
        const precio = toNumeroSeguro(producto.precio);
        const stock = toNumeroSeguro(producto.stock);

        return suma + (precio * stock);
    }, 0);

    const pocoStock = productos.filter(producto => {
        const stock = toNumeroSeguro(producto.stock);

        return stock > 0 && stock <= 5;
    }).length;

    const disponibles = productos.filter(
        producto => estaDisponible(producto)
    ).length;

    const agotados = productos.filter(
        producto => toNumeroSeguro(producto.stock) === 0
    ).length;

    document.getElementById('totalProductos').textContent = total;

    document.getElementById('valorInventario').textContent =
        formatoMoneda.format(valorTotal);

    document.getElementById('stockBajo').textContent = pocoStock;

    document.getElementById('productosDisponibles').textContent =
        disponibles;

    document.getElementById('productosAgotados').textContent =
        agotados;
}

// Aplicar búsqueda, filtros y ordenamiento.
function obtenerProductosFiltrados() {

    let resultado = [...productos];

    const texto = normalizarTexto(busqueda.value);
    const categoria = filtroCategoria.value;
    const disponibilidad = filtroDisponibilidad.value;
    const orden = ordenProductos.value;

    // Búsqueda por nombre, descripción o categoría.
    if (texto) {
        resultado = resultado.filter(producto =>
            normalizarTexto(producto.nombre).includes(texto) ||
            normalizarTexto(producto.descripcion).includes(texto) ||
            normalizarTexto(producto.categoria).includes(texto)
        );
    }

    // Filtro por categoría.
    if (categoria) {
        resultado = resultado.filter(
            producto => producto.categoria === categoria
        );
    }

    // Filtro por disponibilidad.
    if (disponibilidad === 'disponibles') {
        resultado = resultado.filter(
            producto => estaDisponible(producto)
        );
    }

    if (disponibilidad === 'no-disponibles') {
        resultado = resultado.filter(
            producto => !estaDisponible(producto)
        );
    }

    // Ordenamiento.
    switch (orden) {

        case 'nombre-asc':
            resultado.sort((a, b) =>
                String(a.nombre || '').localeCompare(
                    String(b.nombre || ''),
                    'es',
                    { sensitivity: 'base' }
                )
            );
            break;

        case 'nombre-desc':
            resultado.sort((a, b) =>
                String(b.nombre || '').localeCompare(
                    String(a.nombre || ''),
                    'es',
                    { sensitivity: 'base' }
                )
            );
            break;

        case 'precio-asc':
            resultado.sort((a, b) =>
                toNumeroSeguro(a.precio) - toNumeroSeguro(b.precio)
            );
            break;

        case 'precio-desc':
            resultado.sort((a, b) =>
                toNumeroSeguro(b.precio) - toNumeroSeguro(a.precio)
            );
            break;

        case 'stock-asc':
            resultado.sort((a, b) =>
                toNumeroSeguro(a.stock) - toNumeroSeguro(b.stock)
            );
            break;

        case 'stock-desc':
            resultado.sort((a, b) =>
                toNumeroSeguro(b.stock) - toNumeroSeguro(a.stock)
            );
            break;
    }

    return resultado;
}

// Mostrar productos en la tabla.
function mostrarProductos() {

    const resultado = obtenerProductosFiltrados();

    if (resultado.length === 0) {
        tablaProductos.innerHTML = `
            <tr>
                <td colspan="6">No se encontraron productos.</td>
            </tr>
        `;
        return;
    }

    tablaProductos.innerHTML = resultado.map(producto => {

        const disponible = estaDisponible(producto);
        const precio = toNumeroSeguro(producto.precio);
        const stock = toNumeroSeguro(producto.stock);

        const idSeguro = escaparHTML(producto.id);

        return `
            <tr>
                <td>
                    <strong>${escaparHTML(producto.nombre)}</strong>
                    <br>
                    <small>
                        ${escaparHTML(producto.descripcion || '')}
                    </small>
                </td>

                <td>${escaparHTML(producto.categoria || '')}</td>

                <td>${formatoMoneda.format(precio)}</td>

                <td>${stock}</td>

                <td>
                    <span class="${disponible ? 'badge-success' : 'badge-danger'}">
                        ${disponible ? 'Disponible' : 'No disponible'}
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="btn-edit"
                        data-action="edit"
                        data-id="${idSeguro}"
                    >
                        Editar
                    </button>

                    <button
                        type="button"
                        class="btn-delete"
                        data-action="delete"
                        data-id="${idSeguro}"
                    >
                        Eliminar
                    </button>
                </td>
            </tr>
        `;

    }).join('');
}


function abrirFormulario() {

    formProducto.reset();

    document.getElementById('productoId').value = '';

    document.getElementById('tituloModal').textContent =
        'Nuevo producto';

    document.getElementById('disponible').value = 'true';

    modalProducto.classList.add('active');
    modalProducto.setAttribute('aria-hidden', 'false');
}


function cerrarFormulario() {

    modalProducto.classList.remove('active');

    modalProducto.setAttribute('aria-hidden', 'true');
}


function editarProducto(id) {

    const producto = productos.find(
        item => String(item.id) === String(id)
    );

    if (!producto) {
        alert('Producto no encontrado.');
        return;
    }

    document.getElementById('productoId').value = producto.id ?? '';

    document.getElementById('nombre').value =
        producto.nombre ?? '';

    document.getElementById('descripcion').value =
        producto.descripcion ?? '';

    document.getElementById('categoria').value =
        producto.categoria ?? '';

    document.getElementById('precio').value =
        toNumeroSeguro(producto.precio);

    document.getElementById('stock').value =
        toNumeroSeguro(producto.stock);

    // Conservar la disponibilidad original.
    document.getElementById('disponible').value =
        String(producto.disponible !== false);

    document.getElementById('tituloModal').textContent =
        'Editar producto';

    modalProducto.classList.add('active');

    modalProducto.setAttribute('aria-hidden', 'false');
}

// Crear o actualizar producto.
formProducto.addEventListener('submit', async event => {

    event.preventDefault();

    const id = document.getElementById('productoId').value.trim();

    const nombre = document.getElementById('nombre').value.trim();

    const descripcion =
        document.getElementById('descripcion').value.trim();

    const categoria =
        document.getElementById('categoria').value;

    const precio =
        toNumeroSeguro(document.getElementById('precio').value);

    const stock = Math.max(
        0,
        Math.trunc(
            toNumeroSeguro(document.getElementById('stock').value)
        )
    );

    const disponible =
        document.getElementById('disponible').value === 'true';

    if (!nombre) {
        alert('El nombre del producto es obligatorio.');
        return;
    }

    if (precio < 0 || stock < 0) {
        alert('El precio y el stock no pueden ser negativos.');
        return;
    }

    const payload = {
        nombre,
        descripcion,
        categoria,
        precio,
        stock,
        disponible
    };

    try {

        const url = id
            ? `${API_URL}/${encodeURIComponent(id)}`
            : API_URL;

        const metodo = id ? 'PUT' : 'POST';

        const respuesta = await fetch(url, {
            method: metodo,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!respuesta.ok) {

            const mensaje = await obtenerMensajeError(
                respuesta,
                'No se pudo guardar el producto'
            );

            throw new Error(mensaje);
        }

        cerrarFormulario();

        await cargarProductos();

        alert(
            id
                ? 'Producto actualizado correctamente.'
                : 'Producto creado correctamente.'
        );

    } catch (error) {

        console.error('Error:', error);

        alert(error.message);
    }
});

// Eliminar producto.
async function eliminarProducto(id) {

    if (!id) return;

    if (!confirm('¿Deseas eliminar este producto?')) {
        return;
    }

    try {

        const respuesta = await fetch(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: 'DELETE'
            }
        );

        if (!respuesta.ok) {

            const mensaje = await obtenerMensajeError(
                respuesta,
                'No se pudo eliminar el producto'
            );

            throw new Error(mensaje);
        }

        await cargarProductos();

        alert('Producto eliminado correctamente.');

    } catch (error) {

        console.error('Error:', error);

        alert(error.message);
    }
}

tablaProductos.addEventListener('click', event => {

    const boton = event.target.closest('button[data-action]');

    if (!boton) return;

    const accion = boton.dataset.action;
    const id = boton.dataset.id;

    if (accion === 'edit') {
        editarProducto(id);
    }

    if (accion === 'delete') {
        eliminarProducto(id);
    }
});


btnNuevoProducto.addEventListener('click', abrirFormulario);

btnCerrarModal.addEventListener('click', cerrarFormulario);

btnCancelarModal.addEventListener('click', cerrarFormulario);


modalProducto.addEventListener('click', event => {

    if (event.target === modalProducto) {
        cerrarFormulario();
    }
});


busqueda.addEventListener('input', mostrarProductos);

filtroCategoria.addEventListener('change', mostrarProductos);

ordenProductos.addEventListener('change', mostrarProductos);

filtroDisponibilidad.addEventListener('change', mostrarProductos);
// Limpiar todos los filtros
const btnLimpiarFiltros = document.getElementById('limpiarFiltros');

if (btnLimpiarFiltros) {
    btnLimpiarFiltros.addEventListener('click', () => {
        busqueda.value =  '';
        filtroCategoria.value = '';
        ordenProductos.value = '';
        filtroDisponibilidad.value = 'todos';

        mostrarProductos();
    });
}

cargarProductos();

