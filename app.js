const BASE_URL = 'http://localhost:3000';

// =============================================
//  HELPERS MODALES
// =============================================
const abrirModal = (id) => new bootstrap.Modal(document.getElementById(id)).show();

const cerrarModal = (id) => {
    const el = document.getElementById(id);
    bootstrap.Modal.getInstance(el)?.hide();
};

// =============================================
//  CRUD CATEGORÍAS
// =============================================

const obtenerCategorias = async () => {
    try {
        const res = await axios.get(`${BASE_URL}/categorias`);
        const categorias = res.data;

        // Renderizar lista
        const contenedor = document.getElementById('lista-categorias');
        if (categorias.length === 0) {
            contenedor.innerHTML = '<li class="list-group-item text-muted">No hay categorías cargadas.</li>';
        } else {
            contenedor.innerHTML = '';
            categorias.forEach(cat => {
                contenedor.innerHTML += `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                            <strong>${cat.nombre}</strong>
                            <small class="text-muted ms-2">${cat.descripcion}</small>
                        </div>
                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-secondary"
                                onclick="abrirEditarCategoria('${cat.id}', '${cat.nombre}', '${cat.descripcion}')">
                                ✏️ Editar
                            </button>
                            <button class="btn btn-sm btn-outline-danger"
                                onclick="eliminarCategoria('${cat.id}')">
                                🗑️ Eliminar
                            </button>
                        </div>
                    </li>`;
            });
        }

        // Sincronizar selects de productos y filtro
        actualizarSelectCategorias(categorias);

    } catch (error) {
        console.error('Error al cargar categorías:', error);
        document.getElementById('lista-categorias').innerHTML =
            '<li class="list-group-item text-danger">Error al cargar las categorías.</li>';
    }
};

const actualizarSelectCategorias = (categorias) => {
    const selProducto = document.getElementById('prod-categoria');
    const selFiltro   = document.getElementById('filtro-categoria');

    selProducto.innerHTML = '<option value="">Seleccioná una categoría</option>';
    selFiltro.innerHTML   = '<option value="">Todas las categorías</option>';

    categorias.forEach(cat => {
        selProducto.innerHTML += `<option value="${cat.id}">${cat.nombre}</option>`;
        selFiltro.innerHTML   += `<option value="${cat.id}">${cat.nombre}</option>`;
    });
};

// Botón "Nueva Categoría"
document.getElementById('btn-nueva-categoria').addEventListener('click', () => {
    document.getElementById('cat-id').value          = '';
    document.getElementById('cat-nombre').value      = '';
    document.getElementById('cat-descripcion').value = '';
    document.getElementById('titulo-modal-categoria').textContent = 'Nueva Categoría';
    abrirModal('modalCategoria');
});

// Abrir modal en modo edición
const abrirEditarCategoria = (id, nombre, descripcion) => {
    document.getElementById('cat-id').value          = id;
    document.getElementById('cat-nombre').value      = nombre;
    document.getElementById('cat-descripcion').value = descripcion;
    document.getElementById('titulo-modal-categoria').textContent = 'Editar Categoría';
    abrirModal('modalCategoria');
};

// Submit del form (crea o edita según si hay id)
document.getElementById('form-categoria').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id          = document.getElementById('cat-id').value;
    const datos = {
        nombre:      document.getElementById('cat-nombre').value,
        descripcion: document.getElementById('cat-descripcion').value
    };

    try {
        if (id) {
            // EDITAR
            await axios.patch(`${BASE_URL}/categorias/${id}`, datos);
        } else {
            // CREAR
            await axios.post(`${BASE_URL}/categorias`, datos);
        }

        e.target.reset();
        cerrarModal('modalCategoria');
        obtenerCategorias();
        obtenerProductos(); // refrescar por si cambió el nombre de categoría
    } catch (error) {
        console.error('Error al guardar categoría:', error);
    }
});

// Eliminar categoría (con advertencia si tiene productos)
const eliminarCategoria = async (id) => {
    try {
        const resProds = await axios.get(`${BASE_URL}/productos?categoriaId=${id}`);
        if (resProds.data.length > 0) {
            alert(`⚠️ Esta categoría tiene ${resProds.data.length} producto(s) asignado(s). Reasignálos antes de eliminarla.`);
            return;
        }

        if (!confirm('¿Seguro que querés eliminar esta categoría?')) return;

        await axios.delete(`${BASE_URL}/categorias/${id}`);
        obtenerCategorias();
    } catch (error) {
        console.error('Error al eliminar categoría:', error);
    }
};

// =============================================
//  CRUD PRODUCTOS
// =============================================

const obtenerProductos = async (filtroCatId = '') => {
    try {
        const url = filtroCatId
            ? `${BASE_URL}/productos?categoriaId=${filtroCatId}`
            : `${BASE_URL}/productos`;

        const [resProds, resCats] = await Promise.all([
            axios.get(url),
            axios.get(`${BASE_URL}/categorias`)
        ]);

        const productos  = resProds.data;
        const categorias = resCats.data;
        const contenedor = document.getElementById('lista-productos');

        if (productos.length === 0) {
            contenedor.innerHTML = '<p class="text-muted col-12">No hay productos para mostrar.</p>';
            return;
        }

        contenedor.innerHTML = '';
        productos.forEach(prod => {
            const cat = categorias.find(c => c.id == prod.categoriaId);
            const nombreCat = cat ? cat.nombre : 'Sin categoría';
            const stockClass = prod.stock <= 5 ? 'stock-bajo' : '';

            contenedor.innerHTML += `
                <div class="col-md-4">
                    <div class="card h-100 shadow-sm">
                        <div class="card-body">
                            <h6 class="card-title mb-1">${prod.nombre}</h6>
                            <span class="badge bg-secondary mb-2">${nombreCat}</span>
                            <p class="mb-1">💲 <strong>$${prod.precio.toLocaleString()}</strong></p>
                            <p class="mb-2 ${stockClass}">📦 Stock: ${prod.stock} unidades</p>
                            <div class="d-flex gap-2">
                                <button class="btn btn-sm btn-outline-primary w-100"
                                    onclick="abrirEditarProducto('${prod.id}', '${prod.nombre}', ${prod.precio}, ${prod.stock}, '${prod.categoriaId}')">
                                    ✏️ Editar
                                </button>
                                <button class="btn btn-sm btn-outline-danger w-100"
                                    onclick="eliminarProducto('${prod.id}')">
                                    🗑️ Eliminar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>`;
        });

        // Actualizar select de movimientos
        actualizarSelectProductos(productos);

    } catch (error) {
        console.error('Error al cargar productos:', error);
        document.getElementById('lista-productos').innerHTML =
            '<p class="text-danger col-12">Error al cargar productos.</p>';
    }
};

const actualizarSelectProductos = (productos) => {
    const sel = document.getElementById('mov-producto');
    sel.innerHTML = '<option value="">Seleccioná un producto</option>';
    productos.forEach(p => {
        sel.innerHTML += `<option value="${p.id}">${p.nombre}</option>`;
    });
};

// Botón "Nuevo Producto"
document.getElementById('btn-nuevo-producto').addEventListener('click', () => {
    document.getElementById('prod-id').value       = '';
    document.getElementById('prod-nombre').value   = '';
    document.getElementById('prod-precio').value   = '';
    document.getElementById('prod-stock').value    = '';
    document.getElementById('prod-categoria').value = '';
    document.getElementById('titulo-modal-producto').textContent = 'Nuevo Producto';
    abrirModal('modalProducto');
});

const abrirEditarProducto = (id, nombre, precio, stock, categoriaId) => {
    document.getElementById('prod-id').value        = id;
    document.getElementById('prod-nombre').value    = nombre;
    document.getElementById('prod-precio').value    = precio;
    document.getElementById('prod-stock').value     = stock;
    document.getElementById('prod-categoria').value = categoriaId;
    document.getElementById('titulo-modal-producto').textContent = 'Editar Producto';
    abrirModal('modalProducto');
};

document.getElementById('form-producto').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('prod-id').value;
    const datos = {
        nombre:      document.getElementById('prod-nombre').value,
        precio:      Number(document.getElementById('prod-precio').value),
        stock:       Number(document.getElementById('prod-stock').value),
        categoriaId: document.getElementById('prod-categoria').value
    };

    try {
        if (id) {
            await axios.patch(`${BASE_URL}/productos/${id}`, datos);
        } else {
            await axios.post(`${BASE_URL}/productos`, datos);
        }

        e.target.reset();
        cerrarModal('modalProducto');
        obtenerProductos();
    } catch (error) {
        console.error('Error al guardar producto:', error);
    }
});

// Eliminar producto y sus movimientos asociados (cascada)
const eliminarProducto = async (id) => {
    if (!confirm('¿Eliminar este producto? También se borrarán sus movimientos.')) return;

    try {
        // Eliminar movimientos asociados
        const resMov = await axios.get(`${BASE_URL}/movimientos?productoId=${id}`);
        const eliminaciones = resMov.data.map(m => axios.delete(`${BASE_URL}/movimientos/${m.id}`));
        await Promise.all(eliminaciones);

        // Eliminar el producto
        await axios.delete(`${BASE_URL}/productos/${id}`);
        obtenerProductos();
        obtenerMovimientos();
    } catch (error) {
        console.error('Error al eliminar producto:', error);
    }
};

// Filtro por categoría
document.getElementById('filtro-categoria').addEventListener('change', (e) => {
    obtenerProductos(e.target.value);
});

// =============================================
//  CRUD MOVIMIENTOS
// =============================================

const obtenerMovimientos = async () => {
    try {
        const [resMov, resProds] = await Promise.all([
            axios.get(`${BASE_URL}/movimientos`),
            axios.get(`${BASE_URL}/productos`)
        ]);

        const movimientos = resMov.data;
        const productos   = resProds.data;
        const tbody = document.getElementById('lista-movimientos');

        if (movimientos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay movimientos registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        movimientos.forEach(mov => {
            const prod = productos.find(p => p.id == mov.productoId);
            const nombreProd = prod ? prod.nombre : 'Producto eliminado';
            const badgeClass = mov.tipo === 'entrada' ? 'badge-entrada' : 'badge-salida';

            tbody.innerHTML += `
                <tr>
                    <td>${mov.fecha}</td>
                    <td>${nombreProd}</td>
                    <td><span class="badge ${badgeClass}">${mov.tipo}</span></td>
                    <td>${mov.cantidad}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-secondary me-1"
                            onclick="abrirEditarMovimiento('${mov.id}', '${mov.productoId}', '${mov.tipo}', ${mov.cantidad}, '${mov.fecha}')">
                            ✏️
                        </button>
                        <button class="btn btn-sm btn-outline-danger"
                            onclick="eliminarMovimiento('${mov.id}', '${mov.productoId}', '${mov.tipo}', ${mov.cantidad})">
                            🗑️
                        </button>
                    </td>
                </tr>`;
        });
    } catch (error) {
        console.error('Error al cargar movimientos:', error);
    }
};

// Botón "Registrar Movimiento"
document.getElementById('btn-nuevo-movimiento').addEventListener('click', () => {
    document.getElementById('mov-id').value       = '';
    document.getElementById('mov-producto').value = '';
    document.getElementById('mov-tipo').value     = 'entrada';
    document.getElementById('mov-cantidad').value = '';
    document.getElementById('mov-fecha').value    = new Date().toISOString().split('T')[0];
    document.getElementById('titulo-modal-movimiento').textContent = 'Registrar Movimiento';
    abrirModal('modalMovimiento');
});

const abrirEditarMovimiento = (id, productoId, tipo, cantidad, fecha) => {
    document.getElementById('mov-id').value       = id;
    document.getElementById('mov-producto').value = productoId;
    document.getElementById('mov-tipo').value     = tipo;
    document.getElementById('mov-cantidad').value = cantidad;
    document.getElementById('mov-fecha').value    = fecha;
    document.getElementById('titulo-modal-movimiento').textContent = 'Editar Movimiento';
    abrirModal('modalMovimiento');
};

document.getElementById('form-movimiento').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id         = document.getElementById('mov-id').value;
    const productoId = document.getElementById('mov-producto').value;
    const tipo       = document.getElementById('mov-tipo').value;
    const cantidad   = Number(document.getElementById('mov-cantidad').value);
    const fecha      = document.getElementById('mov-fecha').value;

    try {
        const resProd = await axios.get(`${BASE_URL}/productos/${productoId}`);
        const producto = resProd.data;

        if (id) {
            // EDITAR: revertir el efecto del movimiento anterior y aplicar el nuevo
            const resMovAnterior = await axios.get(`${BASE_URL}/movimientos/${id}`);
            const movAnterior = resMovAnterior.data;

            // Revertir stock del movimiento viejo
            let stockRevertido = producto.stock;
            if (movAnterior.productoId == productoId) {
                stockRevertido = movAnterior.tipo === 'entrada'
                    ? producto.stock - movAnterior.cantidad
                    : producto.stock + movAnterior.cantidad;
            }

            // Aplicar el nuevo movimiento
            const nuevoStock = tipo === 'entrada'
                ? stockRevertido + cantidad
                : stockRevertido - cantidad;

            if (nuevoStock < 0) {
                alert('⚠️ Stock insuficiente para registrar esa salida.');
                return;
            }

            await axios.patch(`${BASE_URL}/movimientos/${id}`, { productoId, tipo, cantidad, fecha });
            await axios.patch(`${BASE_URL}/productos/${productoId}`, { stock: nuevoStock });

        } else {
            // CREAR
            const nuevoStock = tipo === 'entrada'
                ? producto.stock + cantidad
                : producto.stock - cantidad;

            if (nuevoStock < 0) {
                alert('⚠️ Stock insuficiente para registrar esa salida.');
                return;
            }

            await axios.post(`${BASE_URL}/movimientos`, { productoId, tipo, cantidad, fecha });
            await axios.patch(`${BASE_URL}/productos/${productoId}`, { stock: nuevoStock });
        }

        e.target.reset();
        cerrarModal('modalMovimiento');
        obtenerMovimientos();
        obtenerProductos();

    } catch (error) {
        console.error('Error al guardar movimiento:', error);
    }
});

// Eliminar movimiento y revertir stock
const eliminarMovimiento = async (id, productoId, tipo, cantidad) => {
    if (!confirm('¿Eliminar este movimiento? El stock del producto se va a ajustar.')) return;

    try {
        const resProd = await axios.get(`${BASE_URL}/productos/${productoId}`);
        const producto = resProd.data;

        // Revertir: si era entrada, restamos; si era salida, sumamos
        const stockRevertido = tipo === 'entrada'
            ? producto.stock - cantidad
            : producto.stock + cantidad;

        await axios.delete(`${BASE_URL}/movimientos/${id}`);
        await axios.patch(`${BASE_URL}/productos/${productoId}`, { stock: stockRevertido });

        obtenerMovimientos();
        obtenerProductos();
    } catch (error) {
        console.error('Error al eliminar movimiento:', error);
    }
};

// =============================================
//  INICIO DE LA APP
// =============================================
obtenerCategorias();
obtenerProductos();
obtenerMovimientos();