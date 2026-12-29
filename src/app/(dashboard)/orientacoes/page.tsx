"use client"

import Link from "next/link"
import { useState } from "react"
import { Search, ChevronRight, ArrowLeft, X } from "lucide-react"
import { manual } from "@/data/manual"
import { CAPITULOS } from "@/components/manual/capitulos"
import { DESTAQUES } from "@/components/manual/destaques"

const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

export default function ManualPage() {
  const [busca, setBusca] = useState("")
  const [cap, setCap] = useState<string | null>(null)
  const q = semAcento(busca.trim())
  const buscando = q.length >= 2
  const lista = manual.topicos.filter(t =>
    buscando ? semAcento(`${t.codigo} ${t.titulo} ${t.texto.join(" ")}`).includes(q) : t.cat === cap)

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="rounded-2xl p-6 md:p-10 text-white" style={{ background: "#0C447C" }}>
        <p className="text-sm text-[#B5D4F4]">Associação Rio Sul · {manual.versao}</p>
        <h1 className="text-2xl md:text-3xl font-bold mt-1">Manual de Orientações Financeiras</h1>
        <label className="mt-5 flex items-center gap-2 bg-white rounded-xl px-3 h-12 text-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input value={busca} onChange={e => setBusca(e.target.value)} aria-label="Pesquisar no manual"
            placeholder="O que você procura? Óculos, aluguel, km…" className="flex-1 min-w-0 outline-none text-base bg-transparent" />
          {busca && <button onClick={() => setBusca("")} aria-label="Limpar pesquisa"><X className="w-5 h-5 text-slate-400" /></button>}
        </label>
      </div>

      {!buscando && !cap && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {DESTAQUES.mensagem.map(([k, v]) => (
              <div key={k} className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">{k}</p>
                <p className="text-lg font-bold text-slate-900">{v}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 py-2">
            {manual.categorias.map(c => {
              const { icon: Icon, cor, sobre } = CAPITULOS[c.id]
              const n = manual.topicos.filter(t => t.cat === c.id).length
              return (
                <button key={c.id} onClick={() => setCap(c.id)} style={{ "--cor": cor, borderTopColor: cor } as React.CSSProperties}
                  className="group text-left rounded-2xl bg-white border border-slate-200 border-t-4 p-5 transition duration-200 hover:bg-[var(--cor)] focus-visible:bg-[var(--cor)] active:bg-[var(--cor)] hover:scale-105 hover:shadow-xl hover:z-10 relative">
                  <Icon className="w-8 h-8 mb-3 text-[var(--cor)] group-hover:text-white group-focus-visible:text-white group-active:text-white" />
                  <p className="font-bold text-slate-900 leading-tight group-hover:text-white group-focus-visible:text-white group-active:text-white">{c.nome}</p>
                  <p className="text-xs text-slate-500 mt-1 group-hover:text-white group-focus-visible:text-white group-active:text-white">{sobre} · {n} {n > 1 ? "páginas" : "página"}</p>
                </button>
              )
            })}
          </div>
        </>
      )}

      {(buscando || cap) && (
        <>
          {!buscando && (
            <button onClick={() => setCap(null)} className="flex items-center gap-1 text-sm text-[#185FA5] h-10">
              <ArrowLeft className="w-4 h-4" /> Todos os capítulos
            </button>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {lista.map(t => {
              const cor = CAPITULOS[t.cat].cor
              return (
                <Link key={t.id} href={`/orientacoes/${t.id}`} style={{ "--cor": cor, borderLeftColor: cor } as React.CSSProperties}
                  className="group flex items-center gap-3 bg-white border border-slate-200 border-l-4 rounded-xl p-4 min-h-16 transition hover:bg-[var(--cor)] active:bg-[var(--cor)] hover:scale-[1.03] hover:shadow-lg">
                  <span className="flex-1 text-sm font-semibold text-slate-800 group-hover:text-white group-active:text-white">{t.titulo}</span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-white shrink-0" />
                </Link>
              )
            })}
          </div>
          {!lista.length && <p className="text-sm text-slate-500">Nada encontrado para “{busca}”.</p>}
        </>
      )}
    </div>
  )
}
