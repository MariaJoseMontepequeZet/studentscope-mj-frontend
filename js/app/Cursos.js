import { avisarErrorCarga, refrescarDatos } from './Datos.js';
import { api, esc, num, state } from './Estado.js';
import { poblarCursos, poblarPlanes } from './Estudiantes.js';
import {
    abrirConfirm, abrirDialogo, cerrarDialogo, limpiarErrores, mostrarErrorCampo,
    mostrarErroresServidor, ocupado, planSlug, showToast
} from './Interfaz.js';
import { esAdministrador } from './Permisos.js';
import { categoriasDe, colorCategoria, etiquetaCategoria, leerCurso, leerPrecio, revisarCurso, revisarPlan } from './ReglasCatalogo.js';

export async function mostrarCursos() {
    var sec = document.getElementById('secCursos');
    if (!sec) return;
    if (!state.cursos.length) sec.innerHTML = '<p class="cursos-count">Cargando cursos…</p>';
    try {
        var resultados = await Promise.all([api.get('/api/cursos'), api.get('/api/planes')]);
        state.cursos = resultados[0].cursos;
        state.planes = resultados[1].planes;
    } catch (error) {
        avisarErrorCarga(error);
        if (!state.cursos.length) sec.innerHTML = '<p class="cursos-count">No se pudieron cargar los cursos.</p>';
        return;
    }
    renderizarCursos();
}

/* Vuelve a leer cursos y planes después de un cambio y actualiza todo lo que los usa. */
async function recargarCatalogo(tambienEstudiantes) {
    await mostrarCursos();
    poblarCursos();
    poblarPlanes();
    if (tambienEstudiantes) await refrescarDatos();
}

function htmlPlanes(admin) {
    var filas = state.planes.map(function (p) {
        var acciones = admin
            ? '<td class="planes-tabla__acciones">' +
              '<button type="button" class="btn btn-secondary btn--sm" data-action="plan-editar" data-plan="' + esc(p.nombre) + '">Editar</button>' +
              '<button type="button" class="btn btn-danger btn--sm" data-action="plan-eliminar" data-plan="' + esc(p.nombre) + '">Borrar</button>' +
              '</td>'
            : '';
        return '<tr>' +
            '<th scope="row"><span class="plan-badge plan-badge--' + esc(planSlug(p.nombre)) + '">' + esc(p.nombre) + '</span></th>' +
            '<td>$' + num(p.precioUSD).toFixed(2) + ' USD</td>' +
            '<td>' + num(p.cursos) + '</td>' +
            '<td>' + num(p.estudiantes) + '</td>' +
            acciones +
            '</tr>';
    }).join('');

    return '<section class="planes-panel" aria-labelledby="planesTitulo">' +
        '<div class="planes-panel__cabecera">' +
        '<h3 id="planesTitulo" class="planes-panel__titulo">Planes y precios</h3>' +
        (admin ? '<button type="button" class="btn btn-secondary btn--sm" data-action="plan-nuevo">Nuevo plan</button>' : '') +
        '</div>' +
        (state.planes.length
            ? '<div class="planes-panel__tabla"><table class="planes-tabla">' +
              '<thead><tr><th scope="col">Plan</th><th scope="col">Precio al mes</th><th scope="col">Cursos</th><th scope="col">Estudiantes</th>' +
              (admin ? '<th scope="col"><span class="sr-only">Acciones</span></th>' : '') + '</tr></thead>' +
              '<tbody>' + filas + '</tbody></table></div>'
            : '<p class="cursos-count">Todavía no hay planes.' + (admin ? ' Crea el primero con «Nuevo plan».' : '') + '</p>') +
        '</section>';
}

function renderizarCursos() {
    var sec = document.getElementById('secCursos');
    if (!sec) return;
    var admin = esAdministrador();

    var categorias = categoriasDe(state.cursos);
    if (categorias.indexOf(state.filtroCategoria) === -1) state.filtroCategoria = 'todos';
    var filtro = state.filtroCategoria;
    var lista = filtro === 'todos'
        ? state.cursos
        : state.cursos.filter(function (c) { return c.categoria === filtro; });

    var tabsHTML = ['todos'].concat(categorias).map(function (k) {
        var activo = (k === filtro) ? ' cat-tab--active' : '';
        var texto = k === 'todos' ? 'Todos' : etiquetaCategoria(k);
        return '<button type="button" class="cat-tab' + activo + '" data-cat="' + esc(k) + '" aria-pressed="' + (k === filtro) + '">' +
            esc(texto) + '</button>';
    }).join('');

    var cardsHTML = lista.map(function (c) {
        var color = colorCategoria(c.categoria);
        var nivelClass = c.nivel === 'Avanzado' ? 'nivel--avanzado' : c.nivel === 'Intermedio' ? 'nivel--intermedio' : 'nivel--basico';
        var acciones = admin
            ? '<div class="curso-card__acciones">' +
              '<button type="button" class="btn btn-secondary btn--sm" data-action="curso-editar" data-id="' + num(c.id) + '">Editar</button>' +
              '<button type="button" class="btn btn-danger btn--sm" data-action="curso-eliminar" data-id="' + num(c.id) + '">Borrar</button>' +
              '</div>'
            : '';
        return '<article class="curso-card">' +
            '<div class="curso-card__top" style="--cat-color:' + color + '">' +
            '<span class="curso-cat-badge" style="background:' + color + '20;color:' + color + ';border-color:' + color + '40">' +
            esc(etiquetaCategoria(c.categoria)) + '</span>' +
            '<span class="curso-nivel ' + nivelClass + '">' + esc(c.nivel) + '</span>' +
            '</div>' +
            '<h3 class="curso-card__title">' + esc(c.nombre) + '</h3>' +
            '<p class="curso-card__desc">' + esc(c.descripcion) + '</p>' +
            '<div class="curso-card__meta">' +
            '<span>' + esc(c.instructor) + '</span>' +
            '<span>' + num(c.semanas) + ' sem</span>' +
            '<span>' + num(c.inscritos) + ' inscritos</span>' +
            '</div>' +
            '<div class="curso-card__footer">' +
            '<span class="plan-badge plan-badge--' + esc(planSlug(c.plan)) + '">' + esc(c.plan) + '</span>' +
            '<span class="curso-card__precio">$' + num(c.precioUSD).toFixed(2) + ' USD</span>' +
            '</div>' +
            acciones +
            '</article>';
    }).join('');

    var hayCursos = state.cursos.length > 0;
    sec.innerHTML =
        '<header class="page-header">' +
        '<div><h2 class="page-header__title">Catálogo de <span>Cursos</span></h2>' +
        '<p class="page-header__meta">' + state.cursos.length + ' cursos disponibles · StudentScope MJ</p></div>' +
        (admin ? '<button type="button" class="btn btn-primary" data-action="curso-nuevo">Nuevo curso</button>' : '') +
        '</header>' +
        htmlPlanes(admin) +
        (hayCursos
            ? '<div class="cat-tabs" role="group" aria-label="Filtrar por categoría">' + tabsHTML + '</div>' +
              '<p class="cursos-count">Mostrando <strong>' + lista.length + '</strong> curso' + (lista.length !== 1 ? 's' : '') + '</p>'
            : '<p class="cursos-count">Todavía no hay cursos.' + (admin ? ' Crea el primero con «Nuevo curso».' : '') + '</p>') +
        '<div class="cursos-grid">' + cardsHTML + '</div>';

    sec.querySelectorAll('.cat-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
            state.filtroCategoria = this.getAttribute('data-cat');
            renderizarCursos();
            var elegido = Array.prototype.find.call(sec.querySelectorAll('.cat-tab'), function (b) {
                return b.getAttribute('data-cat') === state.filtroCategoria;
            });
            if (elegido) elegido.focus();
        });
    });
}

/* ── Formulario de curso ─────────────────────────────────────── */

var ERRORES_CURSO = {
    nombre: 'cuNombreError', categoria: 'cuCategoriaError', nivel: 'cuNivelError', semanas: 'cuSemanasError',
    plan: 'cuPlanError', instructor: 'cuInstructorError', descripcion: 'cuDescripcionError'
};
var IDS_ERROR_CURSO = Object.keys(ERRORES_CURSO).map(function (k) { return ERRORES_CURSO[k]; }).concat('cuError');
var cursoEditando = null;

function llenarOpcionesCurso() {
    var plan = document.getElementById('cuPlan');
    plan.replaceChildren();
    state.planes.forEach(function (p) {
        var opcion = document.createElement('option');
        opcion.value = p.nombre;
        opcion.textContent = p.nombre + ' — $' + num(p.precioUSD).toFixed(2);
        plan.appendChild(opcion);
    });
    var sugerencias = document.getElementById('listaCategorias');
    sugerencias.replaceChildren();
    categoriasDe(state.cursos).forEach(function (c) {
        var opcion = document.createElement('option');
        opcion.value = c;
        sugerencias.appendChild(opcion);
    });
}

export function abrirCurso(id) {
    if (!esAdministrador()) return;
    if (!state.planes.length) { showToast('Primero crea un plan', 'info'); return; }
    var curso = id ? state.cursos.find(function (c) { return c.id === id; }) : null;
    if (id && !curso) return;
    cursoEditando = curso ? curso.id : null;
    llenarOpcionesCurso();
    limpiarErrores(IDS_ERROR_CURSO);
    document.getElementById('cursoTitulo').textContent = curso ? 'Editar curso' : 'Nuevo curso';
    document.getElementById('cuNombre').value = curso ? curso.nombre : '';
    document.getElementById('cuCategoria').value = curso ? curso.categoria : '';
    document.getElementById('cuNivel').value = curso ? curso.nivel : 'Básico';
    document.getElementById('cuSemanas').value = curso ? curso.semanas : '';
    document.getElementById('cuPlan').value = curso ? curso.plan : state.planes[0].nombre;
    document.getElementById('cuInstructor').value = curso ? curso.instructor : '';
    document.getElementById('cuDescripcion').value = curso ? curso.descripcion : '';
    abrirDialogo(document.getElementById('cursoOverlay'), document.getElementById('cuNombre'));
}

export function cerrarCurso() {
    var overlay = document.getElementById('cursoOverlay');
    if (!overlay || !overlay.classList.contains('is-open')) return;
    cerrarDialogo(overlay);
    cursoEditando = null;
}

function valorCampo(id) { return document.getElementById(id).value.trim(); }

export async function guardarCurso(boton) {
    if (!esAdministrador()) return;
    limpiarErrores(IDS_ERROR_CURSO);
    var datos = leerCurso(valorCampo);
    var errores = revisarCurso(datos);
    Object.keys(errores).forEach(function (campo) { mostrarErrorCampo(ERRORES_CURSO[campo], errores[campo]); });
    if (Object.keys(errores).length) return;

    var editando = cursoEditando;
    ocupado(boton, true, 'Guardando…');
    try {
        if (editando) await api.patch('/api/cursos/' + editando, datos);
        else await api.post('/api/cursos', datos);
        cerrarCurso();
        showToast(editando ? 'Curso actualizado' : 'Curso creado', 'success');
        await recargarCatalogo(false);
    } catch (error) {
        mostrarErroresServidor(error, ERRORES_CURSO, 'cuError');
    } finally {
        ocupado(boton, false);
    }
}

export function eliminarCurso(id) {
    if (!esAdministrador()) return;
    var curso = state.cursos.find(function (c) { return c.id === id; });
    if (!curso) return;
    if (curso.inscritos > 0) {
        showToast('«' + curso.nombre + '» tiene ' + curso.inscritos + ' inscritos. Cámbialos de curso antes de borrarlo', 'error');
        return;
    }
    abrirConfirm(
        '¿Borrar curso?',
        'Vas a borrar <strong>' + esc(curso.nombre) + '</strong> del catálogo. Esta acción no se puede deshacer.',
        async function () {
            try {
                await api.delete('/api/cursos/' + id);
                showToast('Curso borrado', 'info');
            } catch (error) {
                showToast(error.message || 'No se pudo borrar el curso', 'error');
            }
            await recargarCatalogo(false);
        }
    );
}

/* ── Formulario de plan ──────────────────────────────────────── */

var ERRORES_PLAN = { nombre: 'plNombreError', precioUSD: 'plPrecioError' };
var IDS_ERROR_PLAN = ['plNombreError', 'plPrecioError', 'plError'];
var planEditando = null;

export function abrirPlan(nombre) {
    if (!esAdministrador()) return;
    var plan = nombre ? state.planes.find(function (p) { return p.nombre === nombre; }) : null;
    if (nombre && !plan) return;
    planEditando = plan ? plan.nombre : null;
    limpiarErrores(IDS_ERROR_PLAN);
    document.getElementById('planTitulo').textContent = plan ? 'Editar plan' : 'Nuevo plan';
    document.getElementById('plNombre').value = plan ? plan.nombre : '';
    document.getElementById('plPrecio').value = plan ? num(plan.precioUSD).toFixed(2) : '';
    var aviso = document.getElementById('plAviso');
    var enUso = plan && (plan.estudiantes > 0 || plan.cursos > 0);
    aviso.hidden = !enUso;
    aviso.textContent = enUso
        ? 'El cambio se aplica a los ' + plan.cursos + ' cursos y ' + plan.estudiantes +
          ' estudiantes de este plan, y a los ingresos de los reportes.'
        : '';
    abrirDialogo(document.getElementById('planOverlay'), document.getElementById('plNombre'));
}

export function cerrarPlan() {
    var overlay = document.getElementById('planOverlay');
    if (!overlay || !overlay.classList.contains('is-open')) return;
    cerrarDialogo(overlay);
    planEditando = null;
}

export async function guardarPlan(boton) {
    if (!esAdministrador()) return;
    limpiarErrores(IDS_ERROR_PLAN);
    var nombre = valorCampo('plNombre');
    var precio = leerPrecio(valorCampo('plPrecio'));
    var errores = revisarPlan(nombre, precio);
    Object.keys(errores).forEach(function (campo) { mostrarErrorCampo(ERRORES_PLAN[campo], errores[campo]); });
    if (Object.keys(errores).length) return;

    var editando = planEditando;
    ocupado(boton, true, 'Guardando…');
    try {
        if (editando) await api.patch('/api/planes/' + encodeURIComponent(editando), { nombre: nombre, precioUSD: precio });
        else await api.post('/api/planes', { nombre: nombre, precioUSD: precio });
        cerrarPlan();
        showToast(editando ? 'Plan actualizado' : 'Plan creado', 'success');
        /* Un plan editado cambia el monto de sus estudiantes: se recargan también el listado y los totales. */
        await recargarCatalogo(!!editando);
    } catch (error) {
        mostrarErroresServidor(error, ERRORES_PLAN, 'plError');
    } finally {
        ocupado(boton, false);
    }
}

export function eliminarPlan(nombre) {
    if (!esAdministrador()) return;
    var plan = state.planes.find(function (p) { return p.nombre === nombre; });
    if (!plan) return;
    if (plan.cursos > 0 || plan.estudiantes > 0) {
        showToast('«' + plan.nombre + '» tiene ' + plan.cursos + ' cursos y ' + plan.estudiantes +
            ' estudiantes. Cámbialos de plan antes de borrarlo', 'error');
        return;
    }
    abrirConfirm(
        '¿Borrar plan?',
        'Vas a borrar el plan <strong>' + esc(plan.nombre) + '</strong>. Esta acción no se puede deshacer.',
        async function () {
            try {
                await api.delete('/api/planes/' + encodeURIComponent(nombre));
                showToast('Plan borrado', 'info');
            } catch (error) {
                showToast(error.message || 'No se pudo borrar el plan', 'error');
            }
            await recargarCatalogo(false);
        }
    );
}
