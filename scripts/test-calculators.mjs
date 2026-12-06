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

// Imposto de Renda mensal: exemplos da Receita (rendimento, previdência -> IRRF final); Vera usa o simplificado
const ir = loadCalc('imposto-renda.js', 'imposto-renda-mensal');
for (const [rendimento, previdencia, esperado] of [[3036, 257.73, 0], [4000, 373.41, 0], [5000, 509.6, 0], [6000, 649.6, 382.88], [7607.2, 0, 1016.27]]) {
  assert.equal(ir.calcMensal({ rendimento, previdencia }).ir, esperado, `IR mensal para ${rendimento}`);
}

// Imposto de Renda anual (exercício 2027), contas conferidas à mão com a tabela e a redução da Lei 15.270/2025
assert.deepEqual({ ...ir.calcAnual({ rendimento: 60000 }) }, { modelo: 'simplificado', deducao: 12000, base: 48000, irTabela: 2694.15, reducao: 2694.15, ir: 0, saldo: 0 }); // limite de isenção
const a72 = ir.calcAnual({ rendimento: 72000, retido: 3000 });
assert.deepEqual([a72.irTabela, a72.reducao, a72.ir, a72.saldo], [4935.34, 1548.33, 3387.01, 387.01]); // redução parcial
const a100 = ir.calcAnual({ rendimento: 100000 });
assert.deepEqual([a100.deducao, a100.reducao, a100.ir], [17640, 0, 11744.34]); // simplificado travado no teto, sem redução
assert.equal(ir.calcAnual({ rendimento: 72000, previdencia: 8000, saude: 9000 }).modelo, 'completo'); // 17.000 > 14.400
assert.equal(ir.calcAnual({ rendimento: 72000, educacao: 10000, saude: 14000 }).deducao, 17561.5); // instrução limitada a R$ 3.561,50

console.log('✓ calculadoras: todos os testes passaram');
