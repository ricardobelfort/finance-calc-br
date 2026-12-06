// src/assets/js/calc/ferias-13.js
// Férias (CLT art. 129-145) e 13º salário (Leis 4.090/1962 e 4.749/1965), com INSS e IR de 2026.
// Usa o formulário, o INSS e o IR de imposto-renda.js (carregado antes por calculator-loader.js).
// shortcut: não considera faltas (CLT art. 130), média de horas extras/comissões, férias fracionadas nem adiantamento de férias; incluir quando houver demanda.
(function () {
  const ir = window.__financeCalc["imposto-renda-mensal"];
  const { item, formatBRL } = ir;
  const round2 = (n) => Math.round(Number((n * 100).toPrecision(15))) / 100;

  // Férias de 30 dias; venda de até 10 dias (abono pecuniário, CLT art. 143). 1/3 constitucional sobre os dias gozados e sobre os vendidos.
  // Abono pecuniário e seu terço: sem INSS (Receita) e sem IR (PGFN). Férias gozadas + 1/3: com INSS e IR.
  function calcFerias({ salario, diasVendidos = 0, dependentes = 0 }) {
    const vendidos = Math.min(Math.max(Math.floor(diasVendidos), 0), 10);
    const gozados = 30 - vendidos;
    const ferias = round2((salario / 30) * gozados);
    const tercoFerias = round2(ferias / 3);
    const abono = round2((salario / 30) * vendidos);
    const tercoAbono = round2(abono / 3);
    const tributavel = round2(ferias + tercoFerias);
    const inss = ir.calcINSS(tributavel);
    const irrf = ir.calcMensal({ rendimento: tributavel, previdencia: inss, dependentes }).ir;
    const bruto = round2(tributavel + abono + tercoAbono);
    return { gozados, vendidos, ferias, tercoFerias, abono, tercoAbono, bruto, inss, ir: irrf, liquido: round2(bruto - inss - irrf) };
  }

  // 13º: 1ª parcela de 50% sem descontos (até 30/11); INSS e IR saem na 2ª parcela (até 20/12), sobre o valor total.
  function calc13({ salario, meses = 12, dependentes = 0 }) {
    const avos = Math.min(Math.max(Math.floor(meses) || 12, 1), 12);
    const total = round2((salario * avos) / 12);
    const primeira = round2(total / 2);
    const inss = ir.calcINSS(total);
    const irrf = ir.calcMensal({ rendimento: total, previdencia: inss, dependentes }).ir;
    return { avos, total, primeira, inss, ir: irrf, segunda: round2(total - primeira - inss - irrf), liquido: round2(total - inss - irrf) };
  }

  function renderFerias(container) {
    ir.mount(container, {
      prefix: "fe",
      titulo: "Calculadora de férias",
      campos: [
        ["rendimento", "Salário bruto mensal (R$)", "Ex: 3.000,00"],
        ["vendidos", "Dias de férias vendidos (0 a 10)", "Ex: 10"],
        ["dependentes", "Número de dependentes", "Ex: 0"],
      ],
      show(v) {
        const r = calcFerias({ salario: v.rendimento, diasVendidos: v.vendidos, dependentes: v.dependentes });
        let html =
          item("Valor líquido das férias", formatBRL(r.liquido), true) +
          item(`Férias (${r.gozados} dias)`, formatBRL(r.ferias)) +
          item("1/3 constitucional", formatBRL(r.tercoFerias));
        if (r.vendidos) html += item(`Abono pecuniário (${r.vendidos} dias) + 1/3`, formatBRL(r.abono + r.tercoAbono));
        return html + item("INSS", formatBRL(r.inss)) + item("Imposto de Renda", formatBRL(r.ir));
      },
    });
  }

  function render13(container) {
    ir.mount(container, {
      prefix: "dt",
      titulo: "Calculadora de 13º salário",
      campos: [
        ["rendimento", "Salário bruto mensal (R$)", "Ex: 4.000,00"],
        ["meses", "Meses trabalhados no ano (1 a 12)", "Ex: 12"],
        ["dependentes", "Número de dependentes", "Ex: 0"],
      ],
      show(v) {
        const r = calc13({ salario: v.rendimento, meses: v.meses, dependentes: v.dependentes });
        return (
          item("13º líquido no ano", formatBRL(r.liquido), true) +
          item("13º bruto (" + r.avos + "/12)", formatBRL(r.total)) +
          item("1ª parcela (até 30/11, sem descontos)", formatBRL(r.primeira)) +
          item("INSS", formatBRL(r.inss)) +
          item("Imposto de Renda", formatBRL(r.ir)) +
          item("2ª parcela (até 20/12, já com descontos)", formatBRL(r.segunda))
        );
      },
    });
  }

  window.__financeCalc = window.__financeCalc || {};
  const api = { calcFerias, calc13 };
  window.__financeCalc["ferias"] = { render: renderFerias, ...api };
  window.__financeCalc["decimo-terceiro"] = { render: render13, ...api };
})();
