// Manual com os valores preenchidos. Para mudar o ano: edite parametros.json.
import base from "./orientacoes.json"
import parametros from "./parametros.json"

const moeda = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// {{fpe}} = FPE · {{fpe*0.04}} = 4% do FPE · {{fpe*0.2+1}} = 20% do FPE + 1 real · {{ano}}
const preencher = (s: string) =>
  s.replace(/\{\{ano\}\}/g, String(parametros.ano))
    .replace(/\{\{fpe(?:\*([\d.]+))?(?:\+([\d.]+))?\}\}/g, (_, p, soma) =>
      moeda(parametros.fpe * Number(p ?? 1) + Number(soma ?? 0)))

export const manual = {
  ...base,
  topicos: base.topicos.map(t => ({ ...t, texto: t.texto.map(preencher) })),
}
export { parametros }
