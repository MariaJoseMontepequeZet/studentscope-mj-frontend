export const esc = window.StudentScope.escaparHTML;

export const num = window.StudentScope.aNumero;

export const ico = window.StudentScope.icono;

export const api = window.StudentScope.api;

/* Precio del plan según la API; undefined si el plan no existe. */
export function precioDePlan(nombre) {
    var plan = state.planes.find(function (p) { return p.nombre === nombre; });
    return plan ? plan.precioUSD : undefined;
}

/* { nombre: precio } para el validador. */
export function mapaDePlanes() {
    var mapa = {};
    state.planes.forEach(function (p) { mapa[p.nombre] = p.precioUSD; });
    return mapa;
}

export var state = {
    estudiantes: [],
    cielo: [],
    cieloOcultos: [],
    cieloElegido: null,
    total: 0,
    paginas: 0,
    resumen: null,
    cursos: [],
    planes: [],
    peticion: 0,
    temporizadorBusqueda: null,
    editandoId: null,
    graficoPlan: null,
    graficoProgreso: null,
    confirmCb: null,
    vistaActual: 'landing',
    paginaActual: 1,
    itemsPorPagina: 12,
    filtroCategoria: 'todos',
    usuario: null,
    config: { registroAbierto: true, demoHabilitada: true },
    avatarElegido: null,
    avatarOpciones: []
};
