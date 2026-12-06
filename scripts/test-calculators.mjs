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
for (const [t, n] of [['5.000', 5000], ['72.000', 72000], ['1.234.567', 1234567], ['R$ 5.000,50', 5000.5], ['5000.50', 5000.5], ['6000,5', 6000.5], ['abc', 0]]) assert.equal(ir.parseNumber(t), n, `parseNumber(${t})`);
assert.equal(ir.calcAnual({ rendimento: 40000, dependentes: 1, educacao: 7000 }).deducao, 2275.08 + 7000); // limite de instrução é por pessoa (titular + dependentes)
const a72 = ir.calcAnual({ rendimento: 72000, retido: 3000 });
assert.deepEqual([a72.irTabela, a72.reducao, a72.ir, a72.saldo], [4935.34, 1548.33, 3387.01, 387.01]); // redução parcial
const a100 = ir.calcAnual({ rendimento: 100000 });
assert.deepEqual([a100.deducao, a100.reducao, a100.ir], [17640, 0, 11744.34]); // simplificado travado no teto, sem redução
assert.equal(ir.calcAnual({ rendimento: 72000, previdencia: 8000, saude: 9000 }).modelo, 'completo'); // 17.000 > 14.400
assert.equal(ir.calcAnual({ rendimento: 72000, educacao: 10000, saude: 14000 }).deducao, 17561.5); // instrução limitada a R$ 3.561,50

// Rescisão: contas conferidas à mão. R$ 3.000, admissão 10/03/2023, saída 15/12/2026, FGTS R$ 20.000
const rwin = {};
const rctx = vm.createContext({ window: rwin });
for (const f of ['imposto-renda.js', 'rescisao.js']) vm.runInContext(fs.readFileSync(new URL(`../src/assets/js/calc/${f}`, import.meta.url), 'utf-8'), rctx);
const rs = rwin.__financeCalc['rescisao'];
const d = rs.parseDate;
const base = { salario: 3000, admissao: d('2023-03-10'), saida: d('2026-12-15'), saldoFgts: 20000 };

// Sem justa causa, aviso indenizado: 3 anos completos = 39 dias (Lei 12.506), projeta até 23/01/2027 -> 13/12 avos de 13º e 10/12 de férias
const sj = rs.calcular({ ...base, modalidade: 'sem-justa-causa', aviso: 'indenizado' });
assert.deepEqual(
  { ...sj },
  {
    diasAviso: 39, avos13: 13, avosFerias: 10,
    saldoSalario: 1500, valorAviso: 3900, decimoTerceiro: 3250, feriasProporcionais: 3333.33, feriasVencidas: 0,
    inssSaldo: 112.5, irSaldo: 0, inss13: 278.6, ir13: 0, descontoAviso: 0,
    proventos: 11983.33, descontos: 391.1, liquido: 11592.23,
    multaFgts: 8276.8, saqueFgts: 28968.8,
  },
);

// Pedido de demissão sem cumprir o aviso: sem projeção (12/12 de 13º, 9/12 de férias), sem multa, desconta 1 salário
const pd = rs.calcular({ ...base, modalidade: 'pedido-demissao', aviso: 'nao-cumprido' });
assert.deepEqual([pd.avos13, pd.avosFerias, pd.descontoAviso, pd.multaFgts, pd.saqueFgts], [12, 9, 3000, 0, 0]);
assert.equal(pd.feriasProporcionais, 3000);

// Aviso proporcional: teto de 90 dias; fração de 15 dias conta como mês inteiro
assert.equal(rs.calcular({ ...base, admissao: d('2000-01-01'), modalidade: 'sem-justa-causa', aviso: 'indenizado' }).diasAviso, 90);
assert.equal(rs.avosFerias(d('2025-01-01'), d('2025-03-15')), 3);
assert.equal(rs.avosFerias(d('2025-01-01'), d('2025-03-14')), 2);

// Férias e 13º: contas conferidas à mão
const fwin = {};
const fctx = vm.createContext({ window: fwin });
for (const f of ['imposto-renda.js', 'ferias-13.js']) vm.runInContext(fs.readFileSync(new URL(`../src/assets/js/calc/${f}`, import.meta.url), 'utf-8'), fctx);
const fe = fwin.__financeCalc['ferias'];
// R$ 3.000 vendendo 10 dias: gozo de 20 dias = 2.000 + 1/3 (666,67); abono 1.000 + 1/3 (333,33); INSS só sobre 2.666,67
assert.deepEqual({ ...fe.calcFerias({ salario: 3000, diasVendidos: 10 }) }, {
  gozados: 20, vendidos: 10, ferias: 2000, tercoFerias: 666.67, abono: 1000, tercoAbono: 333.33,
  bruto: 4000, inss: 215.68, ir: 0, liquido: 3784.32,
});
const f8 = fe.calcFerias({ salario: 8000 }); // sem venda, INSS no teto e IR de 27,5% sem redução
assert.deepEqual([f8.bruto, f8.inss, f8.ir, f8.liquido], [10666.67, 988.09, 1752.88, 7925.7]);
assert.equal(fe.calcFerias({ salario: 3000, diasVendidos: 99 }).vendidos, 10); // máximo de 1/3 do período
// 13º: R$ 5.000 o ano todo dá o mesmo líquido do salário de R$ 5.000 (isento de IR); 2ª parcela desconta a 1ª
assert.deepEqual({ ...fe.calc13({ salario: 5000 }) }, { avos: 12, total: 5000, primeira: 2500, inss: 501.51, ir: 0, segunda: 1998.49, liquido: 4498.49 });
const d6 = fe.calc13({ salario: 6000, meses: 6 });
assert.deepEqual([d6.total, d6.primeira, d6.inss, d6.ir, d6.segunda], [3000, 1500, 248.6, 0, 1251.4]);

console.log('✓ calculadoras: todos os testes passaram');
