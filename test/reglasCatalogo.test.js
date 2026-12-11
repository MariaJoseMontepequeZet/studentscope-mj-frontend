import { describe, expect, it } from 'vitest';
import {
  categoriasDe,
  colorCategoria,
  etiquetaCategoria,
  leerCurso,
  leerPrecio,
  revisarCurso,
  revisarPlan
} from '../js/app/ReglasCatalogo.js';

const cursoValido = {
  nombre: 'Inglés conversacional',
  categoria: 'idiomas',
  nivel: 'Básico',
  semanas: 12,
  plan: 'Mensual',
  instructor: 'Laura Gómez',
  descripcion: 'Practica inglés hablando desde la primera clase.'
};

describe('categorías del catálogo', () => {
  it('muestra con su nombre bonito las categorías de ejemplo y con mayúscula las nuevas', () => {
    expect(etiquetaCategoria('web')).toBe('Desarrollo Web');
    expect(etiquetaCategoria('idiomas')).toBe('Idiomas');
  });

  it('salen de los cursos, sin repetirse y en orden alfabético', () => {
    const cursos = [
      { categoria: 'web' },
      { categoria: 'idiomas' },
      { categoria: 'web' },
      { categoria: 'data' }
    ];
    expect(categoriasDe(cursos)).toEqual(['data', 'web', 'idiomas']);
  });

  it('da siempre el mismo color a una categoría nueva', () => {
    expect(colorCategoria('idiomas')).toMatch(/^#[0-9A-F]{6}$/i);
    expect(colorCategoria('idiomas')).toBe(colorCategoria('idiomas'));
  });
});

describe('formulario de curso', () => {
  it('lee los campos y pasa la categoría a minúsculas', () => {
    const valores = { ...cursoValido, categoria: 'Idiomas', semanas: '12' };
    const valor = (id) =>
      String(valores[id.replace(/^cu/, '').replace(/^./, (c) => c.toLowerCase())]);
    expect(leerCurso(valor)).toEqual(cursoValido);
  });

  it('acepta un curso completo', () => {
    expect(revisarCurso(cursoValido)).toEqual({});
  });

  it('marca cada campo que falta o se pasa de largo', () => {
    const errores = revisarCurso({
      nombre: '',
      categoria: 'x'.repeat(21),
      nivel: 'Experto',
      semanas: null,
      plan: '',
      instructor: '',
      descripcion: 'x'.repeat(501)
    });
    expect(Object.keys(errores).sort()).toEqual(
      ['categoria', 'descripcion', 'instructor', 'nivel', 'nombre', 'plan', 'semanas'].sort()
    );
  });

  it('no acepta cero semanas ni más de diez años', () => {
    expect(revisarCurso({ ...cursoValido, semanas: 0 }).semanas).toBeDefined();
    expect(revisarCurso({ ...cursoValido, semanas: 521 }).semanas).toBeDefined();
  });
});

describe('formulario de plan', () => {
  it('lee precios con punto o con coma y hasta dos decimales', () => {
    expect(leerPrecio('25')).toBe(25);
    expect(leerPrecio('25,5')).toBe(25.5);
    expect(leerPrecio(' 49.99 ')).toBe(49.99);
    expect(leerPrecio('49.999')).toBeNaN();
    expect(leerPrecio('-3')).toBeNaN();
    expect(leerPrecio('abc')).toBeNaN();
  });

  it('pide nombre y un precio mayor que cero', () => {
    expect(revisarPlan('Mensual', 49)).toEqual({});
    expect(Object.keys(revisarPlan('', 0)).sort()).toEqual(['nombre', 'precioUSD']);
    expect(revisarPlan('x'.repeat(21), 10).nombre).toBeDefined();
    expect(revisarPlan('Caro', 1000000).precioUSD).toBeDefined();
  });
});
