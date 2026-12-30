"use client"

import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ShieldCheck, ChevronDown } from "lucide-react"
import { manual } from "@/data/manual"
import { Busca, CONTEUDO } from "@/components/layout/busca"
import { Texto } from "@/components/manual/texto"
import { SEGUROS, CONTATOS } from "@/components/seguros/dados"

export default function SegurosPage() {
  // useSearchParams precisa de Suspense no site estático
  return <Suspense><Seguros /></Suspense>
}

function Seguros() {
  const pedido = useSearchParams().get("s")
  const [aberto, setAberto] = useState("sfm5")
  useEffect(() => {
    if (SEGUROS.some(x => x.id === pedido)) setAberto(pedido!)
  }, [pedido])
  const s = SEGUROS.find(x => x.id === aberto)!
  const regra = manual.topicos.find(t => t.id === aberto)!

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="rounded-2xl p-5 md:p-7 text-white" style={{ background: "linear-gradient(135deg,#13293D,#006494)" }}>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 shrink-0" />
          <div>
            <h1 className="text-xl md:text-2xl font-bold">Seguros</h1>
            <p className="text-sm text-white/70">O essencial para consultar e o que fazer em caso de sinistro</p>
          </div>
        </div>
      </div>

      <Busca claro dica="Pesquisar em Seguros: franquia, sinistro, viagem..." extras={CONTEUDO["/seguros"]} onIr={href => setAberto(href.split("s=")[1])} />

      <section aria-label="Contatos de emergência" className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        {CONTATOS.map(c => (
          <a key={c.nome} href={c.href} className="bg-white rounded-xl border border-slate-200 p-3 hover:border-[#1B98E0]">
            <c.icon className="w-4 h-4 text-[#006494] mb-1.5" />
            <p className="text-sm font-bold text-[#13293D]">{c.valor}</p>
            <p className="text-xs text-slate-500">{c.nome}</p>
          </a>
        ))}
      </section>

      <nav className="grid grid-cols-3 md:grid-cols-5 gap-2" aria-label="Tipos de seguro">
        {SEGUROS.map(x => (
          <button key={x.id} onClick={() => setAberto(x.id)} aria-pressed={aberto === x.id}
            className="rounded-xl border-2 p-3 flex flex-col items-center gap-2 bg-white min-h-20"
            style={{ borderColor: aberto === x.id ? x.cor : "#e2e8f0", background: aberto === x.id ? x.cor + "14" : "#fff" }}>
            <x.icon className="w-6 h-6" style={{ color: x.cor }} />
            <span className="text-xs font-semibold text-slate-700 text-center">{x.nome}</span>
          </button>
        ))}
      </nav>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg font-bold text-[#13293D] mb-3">{regra.titulo}</h2>
        <dl className="grid md:grid-cols-2 gap-3">
          {s.resumo.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-4" style={{ borderLeft: `4px solid ${s.cor}` }}>
              <dt className="text-sm font-bold text-slate-800">{k}</dt>
              <dd className="text-sm text-slate-600 mt-0.5">{v}</dd>
            </div>
          ))}
        </dl>
        {s.id === "sfm5" && (
          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-800 mb-2">Franquia por sinistro no período de 12 meses</h3>
            <table className="w-full text-sm border border-slate-200">
              <tbody>
                {[["1º", "3 parcelas mensais ou 10% da cobertura"], ["2º", "4,5 parcelas mensais ou 15% da cobertura"], ["3º", "6 parcelas mensais ou 20% da cobertura"], ["4º em diante", "toda a despesa é sua"]].map(([a, b]) => (
                  <tr key={a} className="border-t border-slate-200"><th scope="row" className="text-left p-2.5 whitespace-nowrap">{a}</th><td className="p-2.5 text-slate-600">{b}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <details className="mt-4 group">
          <summary className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-[#006494] h-10">
            Regra completa do manual <ChevronDown className="w-4 h-4 group-open:rotate-180" />
          </summary>
          <Texto linhas={regra.texto} />
          <Link href={`/orientacoes/${s.id}`} className="inline-block mt-3 text-sm text-[#006494] underline">Abrir no manual</Link>
        </details>
      </section>
    </div>
  )
}
