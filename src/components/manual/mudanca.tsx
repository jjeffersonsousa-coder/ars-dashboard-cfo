"use client"

// Simulador de mudança 2027: voto COF 2026-023, REA 2026 Y 20 25 S (auxílio) e Y 15 30 S (diárias da família).
import { useState } from "react"
import { parametros } from "@/data/manual"

const F = parametros.fpe
const rs = (n: number) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const SITUACOES = [["Obreiro", 1], ["Aspirante: chamado inicial", 0], ["Aspirante: chamados seguintes", 0.5]] as const
const DIARIAS = [["Pastor, departamental ou administrador", 0.023], ["Escritório", 0.02], ["Obreiro bíblico", 0.015]] as const

export function Mudanca({ cor }: { cor: string }) {
  const [situacao, setSituacao] = useState(0)
  const [casado, setCasado] = useState(true)
  const [longe, setLonge] = useState(false)
  const [filhos, setFilhos] = useState(0)
  const [dias, setDias] = useState(0)
  const [cargo, setCargo] = useState(0)

  const base = casado ? (longe ? 40 : 25) : (longe ? 20 : 12)
  const porFilho = casado ? (longe ? 4 : 3) : 0
  const fator = SITUACOES[situacao][1]
  const cheio = base + porFilho * filhos
  const pct = cheio * fator
  const maxDias = situacao === 0 ? 10 : 5
  const d = Math.min(dias, maxDias)
  const diaria = F * DIARIAS[cargo][1]
  const pessoas = 1 + (casado ? 0.5 : 0) + 0.25 * filhos
  const alimentacao = diaria * pessoas * d

  const opcao = (ativo: boolean, texto: string, aoClicar: () => void) => (
    <button key={texto} onClick={aoClicar} aria-pressed={ativo}
      className={`flex-1 rounded-2xl border px-4 py-3 text-sm ${ativo ? "text-white border-transparent" : "bg-white text-slate-700 border-slate-200"}`}
      style={ativo ? { background: cor } : undefined}>{texto}</button>
  )
  const contador = (rotulo: string, v: number, set: (n: number) => void, max: number) => (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-700">{rotulo}</span>
      <span className="flex items-center gap-3">
        <button aria-label={`Menos: ${rotulo}`} onClick={() => set(Math.max(0, v - 1))} className="w-11 h-11 rounded-full border border-slate-300 text-xl">−</button>
        <strong className="w-6 text-center text-lg">{v}</strong>
        <button aria-label={`Mais: ${rotulo}`} onClick={() => set(Math.min(max, v + 1))} className="w-11 h-11 rounded-full border border-slate-300 text-xl">+</button>
      </span>
    </div>
  )

  const tabela = (f: number) => (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-white" style={{ background: cor }}>
              <th scope="col" className="text-left p-2 md:p-3 rounded-l-lg">Obreiro</th>
              <th scope="col" className="text-right p-2 md:p-3">Até 1.000 km</th>
              <th scope="col" className="text-right p-2 md:p-3 rounded-r-lg">Acima de 1.000 km</th>
            </tr>
          </thead>
          <tbody>
            {[["Solteiro", 12, 20], ...[0, 1, 2, 3, 4].map(n => [n === 0 ? "Casado sem filhos" : `Casado, ${n} filho${n > 1 ? "s" : ""}`, 25 + 3 * n, 40 + 4 * n])].map(([nome, ...pcts]) => (
              <tr key={nome} className="odd:bg-slate-50">
                <th scope="row" className="text-left font-medium text-slate-700 p-2 md:p-3">{nome}</th>
                {(pcts as number[]).map((x, i) => (
                  <td key={i} className="text-right p-2 md:p-3">
                    <span className="block font-bold text-slate-900 whitespace-nowrap">{rs(F * x * f / 100)}</span>
                    <span className="block text-xs text-slate-500">{(x * f).toLocaleString("pt-BR")}% do FPE</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
  )

  return (
    <>
      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7 space-y-4">
        <h2 className="text-lg md:text-xl font-bold text-slate-900">Simule a sua mudança</h2>
        <div className="flex flex-wrap gap-2">{SITUACOES.map(([n], i) => opcao(situacao === i, n, () => setSituacao(i)))}</div>
        <div className="flex gap-2">{opcao(casado, "Casado", () => setCasado(true))}{opcao(!casado, "Solteiro", () => setCasado(false))}</div>
        <div className="flex gap-2">{opcao(!longe, "Até 1.000 km", () => setLonge(false))}{opcao(longe, "Acima de 1.000 km", () => setLonge(true))}</div>
        {contador("Filhos dependentes", filhos, setFilhos, 12)}
        <div aria-live="polite" className="rounded-2xl p-6 text-white text-center" style={{ background: cor }}>
          <p className="text-sm text-white/80">Auxílio (depreciação) da mudança</p>
          <p className="text-3xl md:text-4xl font-bold">{rs(F * pct / 100)}</p>
          <p className="text-sm text-white/85 mt-1">{pct.toLocaleString("pt-BR")}% do FPE ({rs(F)}){filhos > 0 && porFilho > 0 ? ` = ${base}% + ${filhos} × ${porFilho}%` : ""}{fator === 0.5 ? `, pela metade (${cheio}% × 50%)` : ""}</p>
          {fator === 0 && <p className="text-sm font-semibold mt-1">O aspirante não recebe este auxílio no chamado inicial.</p>}
        </div>
        {!casado && filhos > 0 && <p className="text-sm text-amber-900">A tabela não prevê acréscimo por filho para obreiro solteiro. Confirme com a tesouraria.</p>}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg md:text-xl font-bold text-slate-900">Obreiro: tabela até 4 filhos</h2>
        <p className="text-sm text-slate-500 mb-3">Percentual integral do FPE.</p>
        {tabela(1)}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-3">Aspirante: a regra por chamado</h2>
        <ol className="grid gap-3 md:grid-cols-2 mb-5">
          {[["1º chamado (inicial)", "Sem auxílio", "Não recebe o auxílio de depreciação da mudança."], ["2º chamado em diante", "50%", "Recebe metade dos percentuais do obreiro."]].map(([quando, valor, texto]) => (
            <li key={quando} className="rounded-xl bg-slate-50 border-t-4 p-4" style={{ borderColor: cor }}>
              <p className="text-xs text-slate-500">{quando}</p>
              <p className="text-2xl font-bold text-slate-900">{valor}</p>
              <p className="text-sm text-slate-600">{texto}</p>
            </li>
          ))}
        </ol>
        <h3 className="font-bold text-slate-900 mb-2">A partir do 2º chamado, até 4 filhos</h3>
        {tabela(0.5)}
        <p className="text-sm text-slate-600 mt-3">Vale para o aspirante ao ministério e o obreiro aspirante. Nos dois casos (1º chamado ou seguintes), as diárias após a chegada vão até 5 dias.</p>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7 space-y-4">
        <h2 className="text-lg md:text-xl font-bold text-slate-900">Diárias após a chegada (até {maxDias} dias)</h2>
        <select aria-label="Categoria da diária" value={cargo} onChange={e => setCargo(+e.target.value)} className="w-full h-12 rounded-xl border border-slate-300 px-3 bg-white">
          {DIARIAS.map(([n, x], i) => <option key={n} value={i}>{n} · diária {rs(F * x)}</option>)}
        </select>
        {contador("Dias de diária", d, setDias, maxDias)}
        <div aria-live="polite" className="rounded-2xl bg-slate-100 p-5 text-center">
          <p className="text-sm text-slate-500">Diárias, até</p>
          <p className="text-2xl md:text-3xl font-bold text-slate-900">{rs(alimentacao)}</p>
          <p className="text-xs text-slate-500">{pessoas.toLocaleString("pt-BR")} diária(s) por dia: obreiro 1{casado ? ", cônjuge ½" : ""}{filhos > 0 ? `, ${filhos} filho(s) ¼ cada` : ""}. Guarde cupons e notas no CPF do obreiro.</p>
        </div>
        <p className="text-sm text-slate-700">Além disso: 2 viagens (definir a casa e a mudança definitiva) e hospedagem da família por até {maxDias} dias, comprovada.</p>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-3">Regras do REA que valem a pena lembrar</h2>
        <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
          <li>O auxílio cobre imprevistos e pequenas perdas, e não é pago a quem pedir compensação por quilos não usados.</li>
          <li>Apresente o relatório com recibos à entidade que fez o chamado.</li>
          <li>Filho dependente: até 18 anos, ou até 25 se cursar ensino médio ou superior, com matrícula comprovada.</li>
          <li>Jubilado pelo IAJA tem direito à mudança e à depreciação dentro do Campo-base.</li>
          <li>Obreiro que se desvincula da organização não recebe ajuda de mudança.</li>
        </ul>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-3">Mudança para outra União: peso máximo</h2>
        <div className="grid grid-cols-2 gap-3">
          {[["Casado", "2.725 kg"], ["Solteiro", "1.800 kg"], ["Recém-formado casado", "1.365 kg"], ["Recém-formado solteiro", "335 kg"], ["Por filho (obreiro)", "+335 kg"], ["Por filho (recém-formado)", "+225 kg"]].map(([n, v]) => (
            <div key={n} className="rounded-xl bg-slate-50 border-t-4 p-3" style={{ borderColor: cor }}><p className="text-xs text-slate-500">{n}</p><p className="font-bold text-slate-900">{v}</p></div>
          ))}
        </div>
        <p className="text-sm text-slate-600 mt-3">Compensação por quilo não despachado, entre Uniões do mesmo país: 0,09% do FPE ({rs(F * 0.0009)}). Não há compensação em contêiner ou caminhão fechado.</p>
      </section>

      <p className="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">Simulação. Base: REA 2026, Y 20 25 S e Y 15 30 S, e voto COF 2026-023. O pagamento depende da conferência da tesouraria.</p>
    </>
  )
}
