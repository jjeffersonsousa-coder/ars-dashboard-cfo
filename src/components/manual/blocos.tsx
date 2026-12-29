"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { Mudanca } from "./mudanca"
import { PAGINAS, rs, orcamentos, type Bloco } from "./conteudo"

function Caixa({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
      <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4">{titulo}</h2>
      {children}
    </section>
  )
}

function Escolha({ b, cor }: { b: Extract<Bloco, { t: "escolha" }>; cor: string }) {
  const [i, setI] = useState(0)
  const [, valor, detalhe] = b.itens[i]
  const linhas = detalhe?.includes("\n") ? detalhe.trim().split("\n") : null
  return (
    <Caixa titulo={b.h}>
      {b.itens.length > 8 ? (
        <select aria-label={b.h} value={i} onChange={e => setI(+e.target.value)} className="w-full h-12 rounded-xl border border-slate-300 px-3 bg-white text-base">
          {b.itens.map(([o], j) => <option key={o} value={j}>{o}</option>)}
        </select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {b.itens.map(([o], j) => (
            <button key={o} onClick={() => setI(j)} aria-pressed={i === j}
              className={`rounded-2xl border px-4 py-2 text-sm text-left transition hover:scale-105 ${i === j ? "text-white border-transparent" : "bg-white text-slate-700 border-slate-200"}`}
              style={i === j ? { background: cor } : undefined}>{o}</button>
          ))}
        </div>
      )}
      <div aria-live="polite" className="mt-4 rounded-2xl p-6 text-white text-center" style={{ background: cor }}>
        <p className="text-2xl md:text-3xl font-bold">{valor}</p>
        {detalhe && !linhas && <p className="text-white/85 mt-2 text-sm md:text-base">{detalhe}</p>}
      </div>
      {linhas && (
        <ul className="mt-3 rounded-xl border border-slate-200 overflow-hidden text-sm">
          {linhas.map(l => <li key={l} className="px-4 py-2 odd:bg-slate-50 text-slate-700">{l}</li>)}
        </ul>
      )}
    </Caixa>
  )
}

function Calculadora({ b, cor }: { b: Extract<Bloco, { t: "calc" }>; cor: string }) {
  const [v, setV] = useState(b.inicial)
  const o = b.orcamentos ? orcamentos(v) : null
  return (
    <Caixa titulo={b.h}>
      <label className="block text-slate-600">{b.rotulo}
        <span className="block text-4xl font-bold text-slate-900">{rs(v)}</span>
        <input type="range" min={0} max={b.max} step={10} value={v} onChange={e => setV(+e.target.value)} className="w-full my-3" style={{ accentColor: cor }} />
      </label>
      <div aria-live="polite" className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl p-5 text-white" style={{ background: cor }}><p className="text-white/80 text-sm">Volta para você, até</p><p className="text-xl md:text-3xl font-bold">{rs(v * b.pct)}</p></div>
        <div className="rounded-2xl p-5 bg-slate-100"><p className="text-slate-500 text-sm">Fica por sua conta</p><p className="text-xl md:text-3xl font-bold text-slate-900">{rs(v * (1 - b.pct))}</p></div>
      </div>
      {o && (
        <div aria-live="polite" className="mt-3 rounded-2xl border-2 p-5 text-center" style={{ borderColor: cor }}>
          <p className="text-sm text-slate-500">Para este valor ({o.faixa}), você precisa de</p>
          <p className="text-2xl md:text-3xl font-bold" style={{ color: cor }}>{o.qtd}</p>
          <p className="font-semibold text-slate-700">{o.voto}</p>
        </div>
      )}
      {b.nota && <p className="text-xs text-slate-500 mt-2">{b.nota}</p>}
    </Caixa>
  )
}

function Barras({ b, cor }: { b: Extract<Bloco, { t: "barras" }>; cor: string }) {
  const [aberto, setAberto] = useState<string | null>(null)
  return (
    <Caixa titulo={b.h}>
      {b.itens.map(([a, n, d, detalhe]) => {
        const ativo = aberto === a
        const barra = (
          <>
            <span className="flex justify-between gap-3 text-sm text-slate-700"><span>{detalhe && <span aria-hidden style={{ color: cor }}>{ativo ? "▾ " : "▸ "}</span>}{a}</span><strong className="shrink-0">{d}</strong></span>
            <span className="block h-3 rounded-full bg-slate-100 mt-1"><span className="block h-3 rounded-full" style={{ width: `${n}%`, background: cor }} /></span>
          </>
        )
        if (!detalhe) return <div key={a} className="mb-3">{barra}</div>
        return (
          <div key={a} className="mb-2">
            <button onClick={() => setAberto(ativo ? null : a)} aria-expanded={ativo} className="block w-full text-left rounded-lg p-2 -mx-2 box-content transition hover:bg-slate-50">{barra}</button>
            {ativo && (
              <div className="mt-2 mb-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {detalhe.linhas.map(([nome, valor, pct]) => (
                    <div key={nome} className="rounded-xl p-3 text-white" style={{ background: cor }}>
                      <p className="text-xs text-white/80">{nome}</p>
                      <p className="text-base md:text-lg font-bold">{valor}</p>
                      <p className="text-xs text-white/80">{pct}</p>
                    </div>
                  ))}
                </div>
                {detalhe.nota && <p className="text-xs text-slate-500 mt-2">{detalhe.nota}</p>}
              </div>
            )}
          </div>
        )
      })}
    </Caixa>
  )
}

function Um({ b, cor }: { b: Bloco; cor: string }) {
  switch (b.t) {
    case "mudanca": return <Mudanca cor={cor} />
    case "escolha": return <Escolha b={b} cor={cor} />
    case "calc": return <Calculadora b={b} cor={cor} />
    case "aviso": return <p className="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm md:text-base p-4">{b.x}</p>
    case "texto": return <Caixa titulo={b.h}><p className="text-slate-700 leading-7">{b.x}</p></Caixa>
    case "cards": return (
      <Caixa titulo={b.h}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {b.itens.map(([a, v, d]) => (
            <div key={a} className="rounded-xl border-t-4 bg-slate-50 p-4 transition hover:scale-105 hover:shadow-lg" style={{ borderColor: cor }}>
              <p className="text-xs text-slate-500">{a}</p>
              <p className="text-base md:text-xl font-bold text-slate-900 leading-tight my-1 break-words">{v}</p>
              {d && <p className="text-xs md:text-sm text-slate-600">{d}</p>}
            </div>
          ))}
        </div>
      </Caixa>
    )
    case "passos": return (
      <Caixa titulo={b.h}>
        <ol className="grid md:grid-cols-3 gap-3">
          {b.itens.map(([a, d], i) => (
            <li key={a} className="flex md:block gap-3 rounded-xl p-4" style={{ background: cor + "12" }}>
              <span className="flex w-9 h-9 shrink-0 items-center justify-center rounded-full text-white font-bold" style={{ background: cor }}>{i + 1}</span>
              <div className="md:mt-3"><p className="font-bold text-slate-900">{a}</p><p className="text-sm text-slate-600 break-words">{d}</p></div>
            </li>
          ))}
        </ol>
      </Caixa>
    )
    case "simnao": {
      const [s, n] = b.titulos ?? ["Entra", "Não entra"]
      return (
        <Caixa titulo={b.h}>
          <div className="grid md:grid-cols-2 gap-3">
            {[[s, b.sim, Check, "#0F6E56", "#ecfdf5"], [n, b.nao, X, "#993C1D", "#fef2ee"]].map(([nome, lista, Icone, tom, fundo]) => {
              const I = Icone as typeof Check
              return (
                <div key={nome as string} className="rounded-xl p-4" style={{ background: fundo as string }}>
                  <p className="font-bold mb-2" style={{ color: tom as string }}>{nome as string}</p>
                  <ul className="space-y-2">{(lista as string[]).map(x => <li key={x} className="flex gap-2 text-sm text-slate-700"><I className="w-4 h-4 shrink-0 mt-0.5" style={{ color: tom as string }} />{x}</li>)}</ul>
                </div>
              )
            })}
          </div>
        </Caixa>
      )
    }
    case "barras": return <Barras b={b} cor={cor} />
    case "tabela": return (
      <Caixa titulo={b.h}>
        <dl>{b.itens.map(([a, v]) => <div key={a} className="flex justify-between gap-4 px-3 py-2 odd:bg-slate-50"><dt>{a}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
      </Caixa>
    )
  }
}

export function Lista({ blocos, cor }: { blocos: Bloco[]; cor: string }) {
  return <>{blocos.map((b, i) => <Um key={i} b={b} cor={cor} />)}</>
}

export function Blocos({ id, cor }: { id: string; cor: string }) {
  return <Lista key={id} blocos={PAGINAS[id].blocos} cor={cor} />
}
