'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const test = require('node:test');

function ejecutarConEtapasSimuladas(t, codigoNormal, codigoPruebaFallo = 0) {
  const directorio = mkdtempSync(join(tmpdir(), 'comprobar-nexblo-'));
  t.after(() => rmSync(directorio, { recursive: true, force: true }));

  const comando = join(directorio, 'comprobar-nexblo.sh');
  copyFileSync(join(__dirname, '..', 'comprobar-nexblo.sh'), comando);
  writeFileSync(join(directorio, 'verificar-nexblo.sh'), `echo normal >> etapas\nexit ${codigoNormal}\n`);
  writeFileSync(join(directorio, 'probar-fallo-nexblo.sh'), `echo fallo >> etapas\nexit ${codigoPruebaFallo}\n`);

  const resultado = spawnSync('bash', [comando], { cwd: directorio, encoding: 'utf8' });

  assert.ifError(resultado.error);
  return { resultado, etapas: readFileSync(join(directorio, 'etapas'), 'utf8') };
}

test('si falla la verificación normal, se conserva su código y se omite la prueba de fallo', (t) => {
  const { resultado, etapas } = ejecutarConEtapasSimuladas(t, 23);

  assert.equal(resultado.status, 23, resultado.stderr);
  assert.equal(etapas, 'normal\n');
});

test('si pasa la verificación normal, se ejecuta después la prueba de fallo y el comando termina con 0', (t) => {
  const { resultado, etapas } = ejecutarConEtapasSimuladas(t, 0);

  assert.equal(resultado.status, 0, resultado.stderr);
  assert.equal(etapas, 'normal\nfallo\n');
});

test('si solo falla la segunda etapa, el comando conserva su código de error', (t) => {
  const { resultado, etapas } = ejecutarConEtapasSimuladas(t, 0, 37);

  assert.equal(resultado.status, 37, resultado.stderr);
  assert.equal(etapas, 'normal\nfallo\n');
});
