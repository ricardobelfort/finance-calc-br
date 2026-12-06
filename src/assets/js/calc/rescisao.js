// src/assets/js/calc/rescisao.js
// Rescisão CLT sem justa causa e pedido de demissão.
// Regras: Lei 12.506/2011 (aviso prévio proporcional), CLT art. 487 (aviso), Lei 4.090/62 (13º, fração >= 15 dias),
// Lei 8.036/90 (multa de 40% do FGTS). Aviso e férias indenizadas não têm INSS nem IR (Receita/STJ);
// saldo de salário e 13º têm INSS e IR. INSS e IR vêm de imposto-renda.js (carregado antes por calculator-loader.js).
// shortcut: não cobre justa causa, acordo (art. 484-A), média de horas extras, dobra de férias nem o 1º adiantamento do 13º; incluir quando houver demanda.
(function () {
  const ir = window.__financeCalc["imposto-renda-mensal"];

  const round2 = (n) => Math.round(Number((n * 100).toPrecision(15))) / 100;
  const DIA = 86400000;

  // "2026-12-15" -> Date UTC (evita erro de fuso/horário de verão)
  const parseDate = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  };
  const addDays = (d, n) => new Date(d.getTime() + n * DIA);
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  // soma meses sem estourar o dia (31/01 + 1 mês = 28/02)
  function addMonths(d, n) {
    const t = d.getUTCFullYear() * 12 + d.getUTCMonth() + n;
    const y = Math.floor(t / 12), m = t % 12;
    return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), daysInMonth(y, m))));
  }
  // meses inteiros entre a e b (a <= b)
  function monthsBetween(a, b) {
    let n = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    if (addMonths(a, n) > b) n--;
    return n;
  }

  // Avos de 13º: cada mês do ano com 15 dias ou mais de trabalho conta (Lei 4.090/62, art. 1º, § 2º)
  function avos13(admissao, fim, anoInicial) {
    let total = 0;
    for (let y = anoInicial; y <= fim.getUTCFullYear(); y++) {
      for (let m = 0; m < 12; m++) {
        const ini = new Date(Date.UTC(y, m, 1)), ultimo = new Date(Date.UTC(y, m, daysInMonth(y, m)));
        const de = admissao > ini ? admissao : ini, ate = fim < ultimo ? fim : ultimo;
        if (ate >= de && (ate - de) / DIA + 1 >= 15) total++;
      }
    }
    return total;
  }

  // Avos de férias proporcionais: meses completos desde o último aniversário de admissão, fração >= 15 dias vale 1 mês
  function avosFerias(admissao, fim) {
    const anos = Math.floor(monthsBetween(admissao, fim) / 12);
    const inicio = addMonths(admissao, anos * 12);
    const meses = monthsBetween(inicio, fim);
    const resto = (fim - addMonths(inicio, meses)) / DIA + 1;
    return Math.min(meses + (resto >= 15 ? 1 : 0), 12);
  }

  // modalidade: "sem-justa-causa" | "pedido-demissao"; aviso: "indenizado" | "trabalhado" (sem justa causa) ou "cumprido" | "nao-cumprido" (pedido)
  function calcular({ modalidade, aviso, salario, admissao, saida, feriasVencidas = 0, saldoFgts = 0, dependentes = 0 }) {
    const semJustaCausa = modalidade === "sem-justa-causa";
    const anosCompletos = Math.floor(monthsBetween(admissao, saida) / 12);
    const diasAviso = Math.min(30 + 3 * anosCompletos, 90);
    const avisoIndenizado = semJustaCausa && aviso === "indenizado";
    // Aviso indenizado conta como tempo de serviço (projeção) para 13º e férias proporcionais
    const fim = avisoIndenizado ? addDays(saida, diasAviso) : saida;

    const saldoSalario = round2((salario / 30) * Math.min(saida.getUTCDate(), 30));
    const valorAviso = avisoIndenizado ? round2((salario / 30) * diasAviso) : 0;
    const descontoAviso = !semJustaCausa && aviso === "nao-cumprido" ? salario : 0; // CLT art. 487, § 2º
    const a13 = avos13(admissao, fim, saida.getUTCFullYear());
    const decimoTerceiro = round2((salario * a13) / 12);
    const aFerias = avosFerias(admissao, fim);
    const feriasProporcionais = round2(((salario * aFerias) / 12) * (4 / 3));
    const feriasVencidasValor = round2(feriasVencidas * salario * (4 / 3));

    // INSS e IR só sobre saldo de salário e 13º (cada um com seu próprio cálculo)
    const inssSaldo = ir.calcINSS(saldoSalario);
    const irSaldo = ir.calcMensal({ rendimento: saldoSalario, previdencia: inssSaldo, dependentes }).ir;
    const inss13 = ir.calcINSS(decimoTerceiro);
    const ir13 = ir.calcMensal({ rendimento: decimoTerceiro, previdencia: inss13, dependentes }).ir;

    const proventos = round2(saldoSalario + valorAviso + decimoTerceiro + feriasProporcionais + feriasVencidasValor);
    const descontos = round2(inssSaldo + irSaldo + inss13 + ir13 + descontoAviso);

    // FGTS: 8% sobre saldo de salário, 13º e aviso indenizado, e multa de 40% sobre o saldo total (só sem justa causa)
    const depositoRescisao = round2(0.08 * (saldoSalario + decimoTerceiro + valorAviso));
    const multaFgts = semJustaCausa ? round2(0.4 * (saldoFgts + depositoRescisao)) : 0;

    return {
      diasAviso, avos13: a13, avosFerias: aFerias,
      saldoSalario, valorAviso, decimoTerceiro, feriasProporcionais, feriasVencidas: feriasVencidasValor,
      inssSaldo, irSaldo, inss13, ir13, descontoAviso,
      proventos, descontos, liquido: round2(proventos - descontos),
      multaFgts, saqueFgts: semJustaCausa ? round2(saldoFgts + depositoRescisao + multaFgts) : 0,
    };
  }

  const formatBRL = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const parseNumber = (v) => {
    const s = String(v ?? "").trim();
    const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const item = (label, value, main) =>
    `<div class="result-item${main ? " result-item-main" : ""}"><span class="result-label">${label}</span><span class="result-value">${value}</span></div>`;

  function render(container) {
    const num = (id, label, ph) =>
      `<div class="calculator-group"><label for="rs_${id}">${label}</label><input id="rs_${id}" inputmode="decimal" placeholder="${ph}" /></div>`;
    const date = (id, label) =>
      `<div class="calculator-group"><label for="rs_${id}">${label}</label><input id="rs_${id}" type="date" /></div>`;
    container.innerHTML = `
      <form class="calculator" aria-label="Calculadora de rescisão" novalidate>
        <div class="calculator-grid">
          <div class="calculator-group"><label for="rs_modalidade">Tipo de rescisão</label>
            <select id="rs_modalidade"><option value="sem-justa-causa">Demissão sem justa causa</option><option value="pedido-demissao">Pedido de demissão</option></select></div>
          <div class="calculator-group"><label for="rs_aviso">Aviso prévio</label><select id="rs_aviso"></select></div>
          ${num("salario", "Salário bruto mensal (R$)", "Ex: 3.000,00")}
          ${num("dependentes", "Número de dependentes", "Ex: 0")}
          ${date("admissao", "Data de admissão")}
          ${date("saida", "Último dia de trabalho")}
          ${num("vencidas", "Períodos de férias vencidas não gozadas", "Ex: 0")}
          ${num("fgts", "Saldo do FGTS no extrato (R$)", "Ex: 20.000,00")}
        </div>
        <div class="calculator-controls">
          <button type="submit" class="btn btn-primary" id="rs_calc">Calcular</button>
          <button type="button" class="btn btn-secondary" id="rs_reset">Limpar</button>
        </div>
        <div role="status" aria-live="polite"><div class="calculator-results" id="rs_results"></div></div>
      </form>`;
    const $ = (s) => container.querySelector(s);
    const results = $("#rs_results");
    const opcoes = {
      "sem-justa-causa": [["indenizado", "Indenizado (não trabalha)"], ["trabalhado", "Trabalhado"]],
      "pedido-demissao": [["cumprido", "Vou cumprir"], ["nao-cumprido", "Não vou cumprir"]],
    };
    const syncAviso = () => {
      $("#rs_aviso").innerHTML = opcoes[$("#rs_modalidade").value].map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
    };
    syncAviso();
    let calculated = false;

    function calc() {
      const v = {
        modalidade: $("#rs_modalidade").value, aviso: $("#rs_aviso").value,
        salario: parseNumber($("#rs_salario").value), dependentes: Math.floor(parseNumber($("#rs_dependentes").value)),
        admissao: parseDate($("#rs_admissao").value), saida: parseDate($("#rs_saida").value),
        feriasVencidas: Math.min(Math.floor(parseNumber($("#rs_vencidas").value)), 2), saldoFgts: parseNumber($("#rs_fgts").value),
      };
      calculated = true;
      results.classList.add("show");
      if (!(v.salario > 0 && v.admissao && v.saida)) {
        results.innerHTML = '<div class="result-recommendation">Informe o salário, a data de admissão e o último dia de trabalho.</div>';
        return;
      }
      if (v.saida < v.admissao) {
        results.innerHTML = '<div class="result-recommendation">O último dia de trabalho não pode ser antes da admissão.</div>';
        return;
      }
      const r = calcular(v);
      const sem = v.modalidade === "sem-justa-causa";
      let html = item("Total líquido da rescisão", formatBRL(r.liquido), true);
      html += item("Saldo de salário", formatBRL(r.saldoSalario));
      if (sem && v.aviso === "indenizado") html += item(`Aviso prévio indenizado (${r.diasAviso} dias)`, formatBRL(r.valorAviso));
      html += item(`13º salário proporcional (${r.avos13}/12)`, formatBRL(r.decimoTerceiro));
      html += item(`Férias proporcionais + 1/3 (${r.avosFerias}/12)`, formatBRL(r.feriasProporcionais));
      if (r.feriasVencidas) html += item("Férias vencidas + 1/3", formatBRL(r.feriasVencidas));
      html += item("INSS (saldo de salário e 13º)", formatBRL(r.inssSaldo + r.inss13));
      html += item("Imposto de Renda (saldo de salário e 13º)", formatBRL(r.irSaldo + r.ir13));
      if (r.descontoAviso) html += item("Desconto do aviso não cumprido", formatBRL(r.descontoAviso));
      if (sem) {
        html += item("Multa de 40% do FGTS (paga pela empresa na conta do FGTS)", formatBRL(r.multaFgts));
        html += item("Saque total do FGTS liberado", formatBRL(r.saqueFgts));
      } else {
        html += '<div class="result-recommendation">No pedido de demissão não há multa de 40% nem saque do FGTS.</div>';
      }
      results.innerHTML = html;
    }

    $("form").addEventListener("submit", (e) => {
      e.preventDefault();
      results.parentElement.setAttribute("aria-live", "polite");
      calc();
    });
    container.addEventListener("input", (e) => {
      if (e.target.id === "rs_modalidade") syncAviso();
      if (!calculated) return;
      results.parentElement.setAttribute("aria-live", "off");
      calc();
    });
    $("#rs_reset").addEventListener("click", () => {
      container.querySelectorAll("input").forEach((el) => (el.value = ""));
      $("#rs_modalidade").value = "sem-justa-causa";
      syncAviso();
      calculated = false;
      results.parentElement.setAttribute("aria-live", "polite");
      results.classList.remove("show");
      results.innerHTML = "";
    });
  }

  window.__financeCalc = window.__financeCalc || {};
  window.__financeCalc["rescisao"] = { render, calcular, parseDate, avos13, avosFerias };
})();
