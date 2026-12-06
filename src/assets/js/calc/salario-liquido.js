// src/assets/js/calc/salario-liquido.js
// Salário líquido CLT 2026: INSS (Portaria Interministerial MPS/MF nº 13/2026)
// + IRRF (Lei 15.191/2025) com o redutor da Lei 15.270/2025.
(function () {
  const INSS_TETO = 8475.55;
  const INSS_FAIXAS = [
    // [até, alíquota, parcela a deduzir]
    [1621.0, 0.075, 0],
    [2902.84, 0.09, 24.32],
    [4354.27, 0.12, 111.4],
    [INSS_TETO, 0.14, 198.49],
  ];

  const IR_FAIXAS = [
    [2428.8, 0, 0],
    [2826.65, 0.075, 182.16],
    [3751.05, 0.15, 394.16],
    [4664.68, 0.225, 675.49],
    [Infinity, 0.275, 908.73],
  ];
  const IR_DEPENDENTE = 189.59;
  const IR_DESCONTO_SIMPLIFICADO = 607.2;

  // toPrecision corrige o erro de ponto flutuante (121.575 * 100 = 12157.4999...) antes de arredondar
  const round2 = (n) => Math.round(Number((n * 100).toPrecision(15))) / 100;

  function calcINSS(bruto) {
    const base = Math.min(Math.max(bruto, 0), INSS_TETO);
    const [, aliquota, parcela] = INSS_FAIXAS.find(([ate]) => base <= ate);
    return round2(base * aliquota - parcela);
  }

  // Imposto pela tabela progressiva, antes do redutor
  function calcIRTabela(bruto, deducoesLegais) {
    const deducao = Math.max(deducoesLegais, IR_DESCONTO_SIMPLIFICADO);
    const base = Math.max(bruto - deducao, 0);
    const [, aliquota, parcela] = IR_FAIXAS.find(([ate]) => base <= ate);
    return Math.max(round2(base * aliquota - parcela), 0);
  }

  // Redutor da Lei 15.270/2025: calculado sobre o rendimento bruto, limitado ao imposto devido
  function calcReducao(bruto, irTabela) {
    let reducao = 0;
    if (bruto <= 5000) reducao = 312.89;
    else if (bruto < 7350) reducao = round2(978.62 - 0.133145 * bruto);
    return Math.min(Math.max(reducao, 0), irTabela);
  }

  function calcular({ bruto, dependentes = 0, pensao = 0, outros = 0 }) {
    const inss = calcINSS(bruto);
    const deducoesLegais = inss + dependentes * IR_DEPENDENTE + pensao;
    const irSemReducao = calcIRTabela(bruto, deducoesLegais);
    const reducao = calcReducao(bruto, irSemReducao);
    const ir = round2(irSemReducao - reducao);
    const liquido = round2(bruto - inss - ir - pensao - outros);
    return { inss, irSemReducao, reducao, ir, liquido };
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

  function render(container) {
    container.innerHTML = `
      <form class="calculator" aria-label="Calculadora de Salário Líquido 2026" novalidate>
                <div class="calculator-grid">
          <div class="calculator-group">
            <label for="sl_bruto">Salário bruto (R$)</label>
            <input id="sl_bruto" inputmode="decimal" placeholder="Ex: 4.500,00" />
          </div>

          <div class="calculator-group">
            <label for="sl_dep">Número de dependentes</label>
            <input id="sl_dep" inputmode="numeric" placeholder="Ex: 0" />
          </div>

          <div class="calculator-group">
            <label for="sl_pensao">Pensão alimentícia descontada (R$)</label>
            <input id="sl_pensao" inputmode="decimal" placeholder="Ex: 0" />
          </div>

          <div class="calculator-group">
            <label for="sl_outros">Outros descontos (R$)</label>
            <input id="sl_outros" inputmode="decimal" placeholder="Vale-transporte, plano de saúde..." />
          </div>
        </div>

        <div class="calculator-controls">
          <button type="submit" class="btn btn-primary" id="sl_calc">Calcular</button>
          <button type="button" class="btn btn-secondary" id="sl_reset">Limpar</button>
        </div>

        <div role="status" aria-live="polite"><div class="calculator-results" id="sl_results">
          <div class="result-item">
            <span class="result-label">INSS</span>
            <span class="result-value" id="sl_inss">—</span>
          </div>
          <div class="result-item">
            <span class="result-label">Imposto de Renda (IRRF)</span>
            <span class="result-value" id="sl_ir">—</span>
          </div>
          <div class="result-item">
            <span class="result-label">Pensão e outros descontos</span>
            <span class="result-value" id="sl_outros_total">—</span>
          </div>
          <div class="result-item">
            <span class="result-label">Salário líquido</span>
            <span class="result-value" id="sl_liquido">—</span>
          </div>
          <div class="result-recommendation" id="sl_reco"></div>
        </div></div>
      </form>
    `;

    const $ = (id) => container.querySelector(id);
    const inputs = ["#sl_bruto", "#sl_dep", "#sl_pensao", "#sl_outros"].map($);
    const results = $("#sl_results");

    function calc() {
      const bruto = parseNumber($("#sl_bruto").value);
      const dependentes = Math.floor(parseNumber($("#sl_dep").value));
      const pensao = parseNumber($("#sl_pensao").value);
      const outros = parseNumber($("#sl_outros").value);

      results.classList.add("show");

      if (bruto <= 0) {
        ["#sl_inss", "#sl_ir", "#sl_outros_total", "#sl_liquido"].forEach((id) => ($(id).textContent = "—"));
        $("#sl_reco").innerHTML = "Informe o salário bruto para calcular.";
        return;
      }

      const r = calcular({ bruto, dependentes, pensao, outros });

      $("#sl_inss").textContent = formatBRL(r.inss);
      $("#sl_ir").textContent = formatBRL(r.ir);
      $("#sl_outros_total").textContent = formatBRL(pensao + outros);
      $("#sl_liquido").textContent = formatBRL(r.liquido);

      let msg;
      if (r.reducao > 0) {
        msg = `A nova regra de 2026 reduziu seu IR em <strong>${formatBRL(r.reducao)}</strong> por mês`;
        msg += r.ir === 0 ? " e você ficou isento." : ".";
        msg += ` Sem ela, o desconto seria de ${formatBRL(r.irSemReducao)}.`;
      } else if (r.irSemReducao === 0) {
        msg = "Seu salário já estava na faixa de isenção da tabela do IR.";
      } else {
        msg = "Acima de R$ 7.350 de salário bruto, a redução de 2026 não se aplica e vale a tabela progressiva normal.";
      }
      msg += `<br/><br/>Desconto total sobre o bruto: <strong>${((1 - r.liquido / bruto) * 100).toFixed(1).replace(".", ",")}%</strong>.`;
      $("#sl_reco").innerHTML = msg;
    }

    function reset() {
      inputs.forEach((el) => (el.value = ""));
      results.classList.remove("show");
      ["#sl_inss", "#sl_ir", "#sl_outros_total", "#sl_liquido"].forEach((id) => ($(id).textContent = "—"));
      $("#sl_reco").innerHTML = "";
    }

    $("form").addEventListener("submit", (e) => {
      e.preventDefault();
      calc();
    });
    $("#sl_reset").addEventListener("click", reset);
  }

  window.__financeCalc = window.__financeCalc || {};
  window.__financeCalc["salario-liquido"] = { render, calcular, calcINSS, calcIRTabela, calcReducao };
})();
