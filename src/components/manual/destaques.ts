// Números em destaque no topo de cada página. Valores ligados ao FPE se atualizam sozinhos.
import { parametros } from "@/data/manual"

const f = (p: number) => "R$ " + (parametros.fpe * p).toLocaleString("pt-BR", { minimumFractionDigits: 2 })

export const DESTAQUES: Record<string, [string, string][]> = {
  mensagem: [["FPE", f(1)], ["Diária", f(0.023)], ["Relatório fixo", "até dia 10"], ["Relatório de viagens", "até dia 15"]],
  am1: [["Limite de água e esgoto", f(0.04)]],
  am2: [["Internet", "até R$ 160"], ["Celular", "até R$ 80"]],
  am3: [["A organização paga", "até 75%"], ["Conta a partir de", f(0.06)], ["Até o teto de", f(0.17)]],
  aluguel: [["Moradia de referência", "R$ 3.840,00"]],
  adp1: [["Limite anual", f(0.85)], ["Computador ou tablet", f(1.1)]],
  ams1: [["Reembolso", "até 75%"], ["Limite por pessoa/ano", f(2)], ["Ortodontia por família", f(1.5)]],
  ams2: [["Reembolso", "75%"], ["Óculos por pessoa/ano", f(0.65)]],
  ams3: [["Reembolso", "até 75%"], ["Sem receita até", f(0.05)]],
  uniforme: [["Administração", f(0.3)], ["Departamentais", f(0.25)]],
  sfm3: [["Pedir com antecedência", "10 dias"]],
  sfm5: [["Abrir sinistro em até", "15 dias"], ["Permanência mínima", "6 meses"]],
}

// Exemplo de cálculo, só onde a regra é direta.
export const EXEMPLOS: Record<string, string> = {
  am3: `Conta de R$ 900,00: subtraia o mínimo de ${f(0.06)} e receba 75% da diferença, ou seja, R$ ${((900 - parametros.fpe * 0.06) * 0.75).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.`,
}
