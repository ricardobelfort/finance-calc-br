// src/assets/js/calc/imposto-renda.js
// IRPF 2026: tabela mensal (Lei 15.191/2025) e anual do exercício 2027 (ano-calendário 2026),
// ambas com a redução da Lei 15.270/2025 (arts. 3º-A e 11-A da Lei 9.250/1995).
// Fonte: https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026
(function () {
  const MENSAL = {
    faixas: [
      // [até, alíquota, parcela a deduzir]
      [2428.8, 0, 0],
      [2826.65, 0.075, 182.16],
      [3751.05, 0.15, 394.16],
      [4664.68, 0.225, 675.49],
      [Infinity, 0.275, 908.73],
    ],
    dependente: 189.59,
    simplificado: 607.2,
    reducao: { ate: 5000, max: 312.89, fim: 7350, a: 978.62, b: 0.133145 },
  };
  const ANUAL = {
    faixas: [
      [29145.6, 0, 0],
      [33919.8, 0.075, 2185.92],
      [45012.6, 0.15, 4729.91],
      [55976.16, 0.225, 8105.85],
      [Infinity, 0.275, 10904.66],
    ],
    dependente: 2275.08,
    educacao: 3561.5,
    simplificadoPct: 0.2,
    simplificadoMax: 17640,
    reducao: { ate: 60000, max: 2694.15, fim: 88200, a: 8429.73, b: 0.095575 },
  };

  // INSS 2026 (Portaria Interministerial MPS/MF nº 13/2026), usado também pela calculadora de rescisão
  const INSS_TETO = 8475.55;
  const INSS_FAIXAS = [
    // [até, alíquota, parcela a deduzir]
    [1621.0, 0.075, 0],
    [2902.84, 0.09, 24.32],
    [4354.27, 0.12, 111.4],
    [INSS_TETO, 0.14, 198.49],
  ];

  // toPrecision corrige o erro de ponto flutuante antes de arredondar
  const round2 = (n) => Math.round(Number((n * 100).toPrecision(15))) / 100;

  function calcINSS(bruto) {
    const base = Math.min(Math.max(bruto, 0), INSS_TETO);
    const [, aliquota, parcela] = INSS_FAIXAS.find(([ate]) => base <= ate);
    return round2(base * aliquota - parcela);
  }

  function imposto(tabela, base) {
    const [, aliquota, parcela] = tabela.faixas.find(([ate]) => base <= ate);
    return Math.max(round2(Math.max(base, 0) * aliquota - parcela), 0);
  }

  // Redução da Lei 15.270/2025: calculada sobre o rendimento bruto e limitada ao imposto da tabela
  function reducao(tabela, rendimento, irTabela) {
    const r = tabela.reducao;
    let valor = 0;
    if (rendimento <= r.ate) valor = r.max;
    else if (rendimento < r.fim) valor = round2(r.a - r.b * rendimento);
    return Math.min(Math.max(valor, 0), irTabela);
  }

  // Mensal (fonte pagadora): usa o desconto simplificado se for maior que as deduções legais
  function calcMensal({ rendimento, previdencia = 0, dependentes = 0, pensao = 0 }) {
    const legais = previdencia + dependentes * MENSAL.dependente + pensao;
    const deducao = Math.max(legais, MENSAL.simplificado);
    const base = Math.max(rendimento - deducao, 0);
    const irTabela = imposto(MENSAL, base);
    const red = reducao(MENSAL, rendimento, irTabela);
    return { base, irTabela, reducao: red, ir: round2(irTabela - red) };
  }

  // Anual (declaração): escolhe o modelo (completo ou simplificado) que gera menos imposto
  function calcAnual({ rendimento, previdencia = 0, dependentes = 0, saude = 0, educacao = 0, pensao = 0, retido = 0 }) {
    const legais =
      previdencia + dependentes * ANUAL.dependente + saude + Math.min(educacao, ANUAL.educacao * (1 + dependentes)) + pensao;
    const simplificado = Math.min(rendimento * ANUAL.simplificadoPct, ANUAL.simplificadoMax);
    const modelo = simplificado > legais ? "simplificado" : "completo";
    const deducao = Math.max(simplificado, legais);
    const base = Math.max(rendimento - deducao, 0);
    const irTabela = imposto(ANUAL, base);
    const red = reducao(ANUAL, rendimento, irTabela);
    const ir = round2(irTabela - red);
    return { modelo, deducao: round2(deducao), base, irTabela, reducao: red, ir, saldo: round2(ir - retido) };
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function parseNumber(v) {
    // aceita "5.000,50", "5000.50", "5.000", "1.234.567" e "R$ 5.000"; ponto só é milhar se vier em grupos de 3 dígitos
    let s = String(v ?? "").replace(/R\$|\s/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  // Monta o formulário a partir da lista de campos e liga os botões; `show(valores)` devolve o HTML do resultado
  function mount(container, { prefix, titulo, campos, show }) {
    const field = ([id, label, ph]) => `
      <div class="calculator-group">
        <label for="${prefix}_${id}">${label}</label>
        <input id="${prefix}_${id}" inputmode="${id === "dependentes" ? "numeric" : "decimal"}" placeholder="${ph}" autocomplete="off"${id === "rendimento" ? " required" : ""} />
      </div>`;
    // <form> permite calcular com Enter; role="status" avisa leitores de tela quando o resultado aparece
    container.innerHTML = `
      <form class="calculator" aria-label="${titulo}" novalidate>
        <div class="calculator-grid">${campos.map(field).join("")}</div>
        <div class="calculator-controls">
          <button type="submit" class="btn btn-primary" id="${prefix}_calc">Calcular</button>
          <button type="button" class="btn btn-secondary" id="${prefix}_reset">Limpar</button>
        </div>
        <div role="status" aria-live="polite"><div class="calculator-results" id="${prefix}_results"></div></div>
      </form>`;
    const $ = (s) => container.querySelector(s);
    const results = $(`#${prefix}_results`);
    let calculated = false;

    function calc() {
      const rend = $(`#${prefix}_rendimento`);
      const v = {};
      campos.forEach(([id]) => (v[id] = parseNumber($(`#${prefix}_${id}`).value)));
      v.dependentes = Math.floor(v.dependentes || 0);
      calculated = true;
      results.classList.add("show");
      const ok = v.rendimento > 0;
      rend.setAttribute("aria-invalid", ok ? "false" : "true");
      if (ok) rend.removeAttribute("aria-describedby");
      else rend.setAttribute("aria-describedby", `${prefix}_erro`);
      results.innerHTML = ok ? show(v) : `<div class="result-recommendation" id="${prefix}_erro">Informe o rendimento para calcular.</div>`;
      return ok;
    }

    $("form").addEventListener("submit", (e) => {
      e.preventDefault();
      results.parentElement.setAttribute("aria-live", "polite");
      if (!calc()) $(`#${prefix}_rendimento`).focus();
    });
    // Depois do primeiro cálculo, o resultado acompanha o que o usuário edita (sem anunciar a cada tecla)
    container.addEventListener("input", () => {
      if (!calculated) return;
      results.parentElement.setAttribute("aria-live", "off");
      calc();
    });
    $(`#${prefix}_reset`).addEventListener("click", () => {
      container.querySelectorAll("input").forEach((el) => (el.value = ""));
      calculated = false;
      results.parentElement.setAttribute("aria-live", "polite");
      results.classList.remove("show");
      results.innerHTML = "";
    });
  }

  const item = (label, value, main) =>
    `<div class="result-item${main ? " result-item-main" : ""}"><span class="result-label">${label}</span><span class="result-value">${value}</span></div>`;

  function renderMensal(container) {
    mount(container, {
      prefix: "irm",
      titulo: "Calculadora de Imposto de Renda Mensal 2026",
      campos: [
        ["rendimento", "Rendimento tributável do mês (R$)", "Ex: 6.000,00"],
        ["previdencia", "INSS / previdência oficial (R$)", "Ex: 641,51"],
        ["dependentes", "Número de dependentes", "Ex: 0"],
        ["pensao", "Pensão alimentícia (R$)", "Ex: 0"],
      ],
      show(v) {
        const r = calcMensal(v);
        let msg;
        if (r.reducao > 0) {
          msg = `A redução de 2026 abateu <strong>${formatBRL(r.reducao)}</strong> do imposto${r.ir === 0 ? " e você ficou isento" : ""}.`;
        } else if (r.irTabela === 0) {
          msg = "Sua base de cálculo está na faixa de isenção da tabela.";
        } else {
          msg = "Acima de R$ 7.350 de rendimento mensal não há redução: vale a tabela progressiva normal.";
        }
        return (
          item("Imposto de Renda a pagar", formatBRL(r.ir), true) +
          item("Base de cálculo", formatBRL(r.base)) +
          item("Imposto pela tabela", formatBRL(r.irTabela)) +
          item("Redução (Lei 15.270/2025)", formatBRL(r.reducao)) +
          `<div class="result-recommendation">${msg}</div>`
        );
      },
    });
  }

  function renderAnual(container) {
    mount(container, {
      prefix: "ira",
      titulo: "Calculadora de Imposto de Renda Anual (declaração 2027)",
      campos: [
        ["rendimento", "Rendimentos tributáveis no ano (R$)", "Ex: 72.000,00"],
        ["previdencia", "INSS / previdência oficial no ano (R$)", "Ex: 7.000,00"],
        ["dependentes", "Número de dependentes", "Ex: 0"],
        ["saude", "Despesas médicas no ano (R$)", "Ex: 0"],
        ["educacao", "Despesas com instrução no ano, até R$ 3.561,50 por pessoa (R$)", "Ex: 0"],
        ["pensao", "Pensão alimentícia no ano (R$)", "Ex: 0"],
        ["retido", "Imposto já retido na fonte no ano (R$)", "Ex: 0"],
      ],
      show(v) {
        const r = calcAnual(v);
        const modelo = r.modelo === "simplificado" ? "simplificado (20%, limitado a R$ 17.640)" : "completo (deduções legais)";
        const saldo = r.saldo >= 0 ? item("Imposto a pagar", formatBRL(r.saldo), true) : item("Restituição estimada", formatBRL(-r.saldo), true);
        return (
          saldo +
          item("Modelo mais vantajoso", modelo) +
          item("Deduções consideradas", formatBRL(r.deducao)) +
          item("Base de cálculo", formatBRL(r.base)) +
          item("Imposto pela tabela anual", formatBRL(r.irTabela)) +
          item("Redução (Lei 15.270/2025)", formatBRL(r.reducao)) +
          item("Imposto devido no ano", formatBRL(r.ir)) +
          (v.rendimento > 600000
            ? '<div class="result-recommendation">Acima de R$ 600 mil por ano há tributação mínima (art. 16-A da Lei 9.250/1995), que esta calculadora não faz. O valor real pode ser maior.</div>'
            : "")
        );
      },
    });
  }

  window.__financeCalc = window.__financeCalc || {};
  // mount/item/formatBRL são reaproveitados por ferias-13.js e rescisao.js
  const api = { calcMensal, calcAnual, calcINSS, parseNumber, mount, item, formatBRL };
  window.__financeCalc["imposto-renda-mensal"] = { render: renderMensal, ...api };
  window.__financeCalc["imposto-renda-anual"] = { render: renderAnual, ...api };
})();
