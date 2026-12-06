// Testa a lógica das calculadoras contra exemplos oficiais. Rode com: npm test
import fs from 'fs';
import vm from 'vm';
import assert from 'assert/strict';

function loadCalc(file, key) {
  const window = {};
  vm.runInNewContext(fs.readFileSync(new URL(`../src/assets/js/calc/${file}`, import.meta.url), 'utf-8'), { window });
  return window.__financeCalc[key];
}

const sl = loadCalc('salario-liquido.js', 'salario-liquido');

// INSS 2026 (Portaria Interministerial MPS/MF nº 13/2026)
assert.equal(sl.calcINSS(1621), 121.58);
assert.equal(sl.calcINSS(3000), 248.6);
assert.equal(sl.calcINSS(5000), 501.51);
assert.equal(sl.calcINSS(10000), 988.09); // limitado ao teto

// Exemplos da Receita Federal para a Lei 15.270/2025 (bruto, deduções legais informadas -> IRRF)
const receita = [
  [3036.0, 257.73, 0, 0], // João: isento pela tabela
  [4000.0, 373.41, 114.76, 0], // José: reduzido a zero
  [5000.0, 509.6, 312.89, 0], // Maria: reduzido a zero
  [6000.0, 649.6, 562.63, 382.88], // Rita: redução parcial
];
for (const [bruto, deducoes, irTabela, irFinal] of receita) {
  const t = sl.calcIRTabela(bruto, deducoes);
  assert.equal(t, irTabela, `IR tabela para ${bruto}`);
  assert.equal(Math.round((t - sl.calcReducao(bruto, t)) * 100) / 100, irFinal, `IR final para ${bruto}`);
}
assert.equal(sl.calcReducao(7607.2, 1000), 0); // acima de R$ 7.350 não há redução

// Fluxo completo
const r = sl.calcular({ bruto: 5000 });
assert.deepEqual({ ...r }, { inss: 501.51, irSemReducao: 312.89, reducao: 312.89, ir: 0, liquido: 4498.49 });

console.log('✓ calculadoras: todos os testes passaram');
