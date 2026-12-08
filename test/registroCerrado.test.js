import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

describe('registro cerrado y alta de cuentas', () => {
  it('cada botón de registro y de demo se puede ocultar según el servidor', () => {
    const html = leer('index.html');

    expect(
      html.match(
        /data-action="ir-registro"[^>]*data-solo-registro|data-solo-registro>\s*¿No tienes cuenta\?/g
      )
    ).toHaveLength(2);
    expect(html.match(/data-solo-demo/g)).toHaveLength(2);
    expect(html.match(/data-solo-sin-registro hidden/g)).toHaveLength(2);
  });

  it('la interfaz lee la configuración pública antes de mostrar el registro', () => {
    const sesion = leer('js/app/Sesion.js');

    expect(sesion).toContain("api.get('/api/config')");
    expect(leer('js/App.js')).toContain("state.config.registroAbierto ? 'registro' : 'login'");
  });

  it('el administrador puede agregar cuentas desde Cuentas', () => {
    const cuentas = leer('js/Cuentas.js');

    expect(cuentas).toContain('data-action="cuenta-nueva"');
    expect(cuentas).toContain("api().post('/api/usuarios', cambios)");
  });
});
