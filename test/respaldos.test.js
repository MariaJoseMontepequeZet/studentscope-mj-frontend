import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

describe('respaldo.sh', () => {
  const script = leer('despliegue/respaldo.sh');

  it('es bash estricto con finales de línea de Linux', () => {
    expect(script.startsWith('#!/usr/bin/env bash\n')).toBe(true);
    expect(script).toContain('set -euo pipefail');
    expect(script).not.toContain('\r');
  });

  it('escribe con permisos privados y solo da por bueno un respaldo completo', () => {
    expect(script).toContain('umask 077');
    expect(script).toContain('.incompleto');
    expect(script).toContain('gzip -t');
    expect(script).toContain('PostgreSQL database dump complete');
    expect(script.indexOf('PostgreSQL database dump complete')).toBeLessThan(
      script.indexOf('mv -- "$temporal" "$final"')
    );
  });

  it('conserva solo los últimos y permite restaurar sobre una base con datos', () => {
    expect(script).toContain('RESPALDOS_A_CONSERVAR:-7');
    expect(script).toContain('--clean --if-exists');
  });
});

describe('restaurar.sh', () => {
  const script = leer('despliegue/restaurar.sh');

  it('pide escribir RESTAURAR antes de tocar la base', () => {
    expect(script).toContain('[ "$respuesta" = "RESTAURAR" ]');
    expect(script.indexOf('RESTAURAR" ]')).toBeLessThan(script.indexOf('stop api'));
  });

  it('restaura en una sola transacción, se detiene al primer error y vuelve a iniciar la API', () => {
    expect(script).toContain('--single-transaction');
    expect(script).toContain('ON_ERROR_STOP=1');
    expect(script).toMatch(/trap '[^']*start api/);
    expect(script).not.toContain('\r');
  });
});

describe('clientes.sh respaldar', () => {
  it('usa el mismo respaldo verificado', () => {
    expect(leer('despliegue/clientes.sh')).toContain('./respaldo.sh "$DIR_RESPALDOS/$nombre"');
  });
});
