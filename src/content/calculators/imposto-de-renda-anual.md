---
title: "Calculadora de Imposto de Renda Anual 2027 (ano-calendário 2026)"
description: "Simule a declaração do Imposto de Renda 2027 com a tabela anual, o desconto simplificado e a nova redução da Lei 15.270/2025. Veja imposto devido e restituição."
type: calculadora
cluster: trabalho
breadcrumb: "Imposto de Renda anual"
date: "2026-12-06"
updated: "2026-12-06"
---

# Calculadora de Imposto de Renda Anual (declaração 2027)

Simule o acerto de contas com a Receita sobre os rendimentos de **2026**, que você declara em **2027**. A calculadora compara o **modelo completo** com o **simplificado**, aplica a **redução da Lei 15.270/2025** e mostra se sobra imposto a pagar ou restituição.

<div data-calculator="imposto-renda-anual"></div>

Para o imposto retido mês a mês, use a [calculadora de Imposto de Renda mensal](/calculadoras/imposto-de-renda-mensal).

## Como o imposto anual é calculado

1. **Some os rendimentos tributáveis do ano** (salários, 13º, férias, pró-labore e outros sujeitos à tabela).
2. **Subtraia as deduções.** Você escolhe o modelo que deixa o imposto menor:
   - **Completo:** previdência oficial (INSS), dependentes, despesas médicas, despesas com instrução e pensão alimentícia.
   - **Simplificado:** desconto de 20% dos rendimentos, limitado a **R$ 17.640,00**. Ele substitui todas as deduções.
3. **Aplique a tabela progressiva anual** sobre o que sobrou.
4. **Aplique a redução da Lei 15.270/2025**, que depende dos rendimentos tributáveis do ano.
5. **Compare com o imposto já retido na fonte.** Se o imposto devido for maior, você paga a diferença. Se for menor, recebe restituição.

### Tabela anual (ano-calendário 2026)

| Base de cálculo                    | Alíquota | Parcela a deduzir |
| ---------------------------------- | -------- | ----------------- |
| Até R$ 29.145,60                   | isento   | -                 |
| De R$ 29.145,61 a R$ 33.919,80     | 7,5%     | R$ 2.185,92       |
| De R$ 33.919,81 a R$ 45.012,60     | 15%      | R$ 4.729,91       |
| De R$ 45.012,61 a R$ 55.976,16     | 22,5%    | R$ 8.105,85       |
| Acima de R$ 55.976,16              | 27,5%    | R$ 10.904,66      |

### Deduções do modelo completo

- **Dependente:** R$ 2.275,08 por ano, por dependente.
- **Instrução:** até R$ 3.561,50 por ano **por pessoa** (você e cada dependente). O que passa do limite de uma pessoa não compensa outra. No campo da calculadora, some o valor de cada pessoa já limitado a R$ 3.561,50.
- **Saúde:** sem limite, desde que haja comprovante.
- **INSS e pensão alimentícia:** o valor pago no ano.

### Redução da Lei 15.270/2025 (declaração de 2027)

| Rendimentos tributáveis no ano       | Redução do imposto                                              |
| ------------------------------------ | --------------------------------------------------------------- |
| Até R$ 60.000,00                     | Até R$ 2.694,15, o bastante para o imposto ficar em zero        |
| De R$ 60.000,01 a R$ 88.200,00       | R$ 8.429,73 − (0,095575 × rendimentos), cada vez menor           |
| Acima de R$ 88.200,00                | Nenhuma                                                         |

A redução nunca passa do imposto calculado pela tabela anual.

## Exemplos (modelo simplificado, sem imposto retido)

| Rendimentos no ano | Dedução     | Imposto pela tabela | Redução     | Imposto devido |
| ------------------ | ----------- | ------------------- | ----------- | -------------- |
| R$ 36.000,00       | R$ 7.200,00 | R$ 0,00             | R$ 0,00     | R$ 0,00        |
| R$ 60.000,00       | R$ 12.000,00 | R$ 2.694,15        | R$ 2.694,15 | R$ 0,00        |
| R$ 72.000,00       | R$ 14.400,00 | R$ 4.935,34        | R$ 1.548,33 | R$ 3.387,01    |
| R$ 80.000,00       | R$ 16.000,00 | R$ 6.695,34        | R$ 783,73   | R$ 5.911,61    |
| R$ 88.200,00       | R$ 17.640,00 | R$ 8.499,34        | R$ 0,00     | R$ 8.499,34    |
| R$ 120.000,00      | R$ 17.640,00 | R$ 17.244,34       | R$ 0,00     | R$ 17.244,34   |

## O que a calculadora não considera

- **PGBL:** se você contribui, some o valor ao campo de previdência, respeitando o limite de 12% dos rendimentos tributáveis.
- **Rendimentos de tributação exclusiva ou isentos**, como 13º salário (tributado na fonte), poupança e LCI/LCA. Eles não entram em "rendimentos tributáveis".
- **Alta renda:** quem recebe mais de R$ 600 mil por ano fica sujeito à tributação mínima (art. 16-A da Lei 9.250/1995), que esta calculadora não faz.
- **Lucros e dividendos, aluguéis, ganho de capital e atividade rural**, que têm apuração própria.

## Perguntas frequentes

<details>
<summary>Qual modelo é melhor, completo ou simplificado?</summary>
O que gerar menor imposto. O simplificado costuma vencer para quem tem poucas despesas dedutíveis. O completo compensa quando INSS, saúde, dependentes e instrução somam mais que 20% da renda (ou mais que R$ 17.640). A calculadora faz essa comparação por você.
</details>

<details>
<summary>Vou ter restituição?</summary>
Se o imposto retido ao longo de 2026 for maior que o imposto devido no cálculo anual, a diferença volta para você. Preencha o campo de imposto retido com o total que consta no informe de rendimentos da empresa.
</details>

<details>
<summary>Quem ganha até R$ 60 mil por ano não paga imposto?</summary>
Com a redução da Lei 15.270/2025, o imposto devido no ajuste anual fica em zero para rendimentos tributáveis de até R$ 60.000 no ano. Isso vale para o Imposto de Renda sobre rendimentos tributáveis; outras situações, como ganho de capital, têm regras separadas.
</details>

<details>
<summary>De onde vêm os números?</summary>
Da <a href="https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026" target="_blank" rel="noopener noreferrer">página de tabelas de 2026 da Receita Federal</a> e do texto da <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm" target="_blank" rel="noopener noreferrer">Lei 15.270/2025</a> (arts. 10, 11-A e 16-A da Lei 9.250/1995).
</details>

---

*Simulação educativa, sem valor oficial. Para entregar a declaração, use o programa da Receita Federal e confira o informe de rendimentos.*

## Continue lendo

- [Declaração do IR 2027: modelo completo ou simplificado?](/trabalho/declaracao-ir-2027)
- [Calculadora de Imposto de Renda mensal](/calculadoras/imposto-de-renda-mensal)
- [Calculadora de salário líquido 2026](/calculadoras/salario-liquido)
- [Pix e Imposto de Renda: quando precisa declarar](/pix/imposto-renda)
