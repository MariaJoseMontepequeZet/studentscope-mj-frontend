/* Reglas del catálogo sin dependencias del navegador: se pueden probar por separado. */

/* Nombres bonitos para las categorías de ejemplo. Una categoría nueva se muestra tal como se escribió. */
var ETIQUETAS_CATEGORIA = {
    'web': 'Desarrollo Web',
    'data': 'Data & IA',
    'devops': 'DevOps & Cloud',
    'mobile': 'Mobile',
    'design': 'Diseño',
    'seguridad': 'Seguridad',
    'marketing': 'Marketing'
};

var COLORES_CATEGORIA = {
    'web': '#2A3E9E', 'data': '#7A5A00', 'devops': '#5B4BB7',
    'mobile': '#9A4A14', 'design': '#A02463', 'seguridad': '#B23018',
    'marketing': '#0A6D5F'
};

/* Para categorías nuevas: colores con contraste suficiente sobre fondo claro. */
var COLORES_EXTRA = ['#2A3E9E', '#7A5A00', '#5B4BB7', '#9A4A14', '#A02463', '#B23018', '#0A6D5F', '#3D5A12'];

export function etiquetaCategoria(categoria) {
    if (ETIQUETAS_CATEGORIA[categoria]) return ETIQUETAS_CATEGORIA[categoria];
    var texto = String(categoria || '');
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function colorCategoria(categoria) {
    if (COLORES_CATEGORIA[categoria]) return COLORES_CATEGORIA[categoria];
    var texto = String(categoria || '');
    var suma = 0;
    for (var i = 0; i < texto.length; i++) suma = (suma + texto.charCodeAt(i)) % 997;
    return COLORES_EXTRA[suma % COLORES_EXTRA.length];
}

/* Categorías presentes en el catálogo, en orden alfabético de su nombre visible. */
export function categoriasDe(cursos) {
    var vistas = {};
    cursos.forEach(function (c) { vistas[c.categoria] = true; });
    return Object.keys(vistas).sort(function (a, b) {
        return etiquetaCategoria(a).localeCompare(etiquetaCategoria(b), 'es');
    });
}

export function leerCurso(valor) {
    var semanas = valor('cuSemanas');
    return {
        nombre: valor('cuNombre'),
        categoria: valor('cuCategoria').toLowerCase(),
        nivel: valor('cuNivel'),
        semanas: /^\d+$/.test(semanas) ? Number(semanas) : null,
        plan: valor('cuPlan'),
        instructor: valor('cuInstructor'),
        descripcion: valor('cuDescripcion')
    };
}

/* Mismas reglas que el servidor, para avisar antes de enviar. */
export function revisarCurso(datos) {
    var errores = {};
    if (!datos.nombre) errores.nombre = 'Escribe el nombre del curso';
    else if (datos.nombre.length > 120) errores.nombre = 'Máximo 120 caracteres';
    if (!datos.categoria) errores.categoria = 'Escribe una categoría';
    else if (datos.categoria.length > 20) errores.categoria = 'Máximo 20 caracteres';
    if (['Básico', 'Intermedio', 'Avanzado'].indexOf(datos.nivel) === -1) errores.nivel = 'Elige un nivel';
    if (!Number.isInteger(datos.semanas) || datos.semanas < 1 || datos.semanas > 520) errores.semanas = 'Entre 1 y 520 semanas';
    if (!datos.plan) errores.plan = 'Elige un plan';
    if (!datos.instructor) errores.instructor = 'Escribe quién lo imparte';
    else if (datos.instructor.length > 100) errores.instructor = 'Máximo 100 caracteres';
    if (!datos.descripcion) errores.descripcion = 'Escribe una descripción corta';
    else if (datos.descripcion.length > 500) errores.descripcion = 'Máximo 500 caracteres';
    return errores;
}

/* Acepta "25", "25.5", "25,50". Devuelve NaN si no es un precio válido. */
export function leerPrecio(texto) {
    var limpio = String(texto || '').trim().replace(',', '.');
    return /^\d+(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN;
}

export function revisarPlan(nombre, precio) {
    var errores = {};
    if (!nombre) errores.nombre = 'Escribe el nombre del plan';
    else if (nombre.length > 20) errores.nombre = 'Máximo 20 caracteres';
    if (!(precio > 0) || precio > 999999.99) errores.precioUSD = 'Escribe un precio mayor que 0, con hasta dos decimales';
    return errores;
}
