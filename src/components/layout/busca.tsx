"use client"

import Link from "next/link"
import { useState } from "react"
import { Search, X } from "lucide-react"
import { manual } from "@/data/manual"
import { SEGUROS, CONTATOS } from "@/components/seguros/dados"

export type ItemBusca = { href: string; titulo: string; onde: string; texto: string }

const limpar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

export const CONTEUDO: Record<string, ItemBusca[]> = {
  "/orientacoes": manual.topicos.map(t => ({ href: `/orientacoes/${t.id}`, titulo: t.titulo, onde: `Manual · ${t.codigo}`, texto: t.texto.join(" ") })),
  "/seguros": SEGUROS.map(s => ({
    href: `/seguros?s=${s.id}`, titulo: `Seguro: ${s.nome}`, onde: "Seguros",
    texto: [...s.resumo.map(r => r.join(" ")), ...CONTATOS.map(c => `${c.nome} ${c.valor}`), ...(manual.topicos.find(t => t.id === s.id)?.texto ?? [])].join(" · "),
  })),
}

// menus: só o que o usuário pode abrir; extras: conteúdo que vem de fora (ex.: COF)
// claro = caixa dentro de uma tela; sem isso, é a do menu lateral
export function Busca({ menus = [], extras = [], onIr, claro, dica = "Pesquisar..." }: {
  menus?: { href: string; label: string }[]; extras?: ItemBusca[]; onIr?: (href: string) => void; claro?: boolean; dica?: string
}) {
  const [q, setQ] = useState("")
  const termos = limpar(q).split(/\s+/).filter(Boolean)
  const itens: ItemBusca[] = [
    ...menus.map(m => ({ href: m.href, titulo: m.label, onde: "Menu", texto: "" })),
    ...menus.flatMap(m => CONTEUDO[m.href] ?? []),
    ...extras,
  ]
  const achados = q.trim().length < 2 ? [] : itens
    .map(i => {
      const titulo = limpar(`${i.titulo} ${i.onde}`)
      const tudo = `${titulo} ${limpar(i.texto)}`
      if (!termos.every(t => tudo.includes(t))) return null
      return { ...i, peso: termos.filter(t => titulo.includes(t)).length * 2 + (i.onde === "Menu" ? 1 : 0) }
    })
    .filter(i => i !== null)
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 12)

  const trecho = (texto: string) => {
    const pos = limpar(texto).indexOf(termos[0])
    if (pos < 0) return ""
    const ini = Math.max(0, pos - 25)
    return (ini > 0 ? "…" : "") + texto.slice(ini, ini + 80).trim() + "…"
  }
  const fechar = (href: string) => { setQ(""); onIr?.(href) }

  return (
    <div className={claro ? "" : "px-2 pt-3 shrink-0"}>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Escape" && setQ("")}
          aria-label={claro ? dica : "Pesquisar no sistema"} placeholder={dica}
          className={`w-full rounded-lg pl-9 pr-9 text-base md:text-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1B98E0] ${claro ? "h-12 bg-white border border-slate-200 text-slate-800" : "h-10 bg-white/10 text-white"}`} />
        {q && <button onClick={() => setQ("")} aria-label="Limpar pesquisa" className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400"><X className="w-4 h-4" /></button>}
      </div>
      {q.trim().length >= 2 && (
        <ul aria-live="polite" className="mt-2 max-h-[50vh] overflow-y-auto rounded-lg border border-slate-200 bg-white text-slate-800 divide-y divide-slate-100">
          {achados.length === 0 && <li className="p-3 text-sm text-slate-500">Nada encontrado.</li>}
          {achados.map(a => (
            <li key={a.href + a.titulo}>
              <Link href={a.href} onClick={() => fechar(a.href)} className="block p-3 hover:bg-slate-100">
                <span className="block text-xs text-[#006494] font-semibold">{a.onde}</span>
                <span className="block text-sm font-medium">{a.titulo}</span>
                {a.texto && <span className="block text-xs text-slate-500">{trecho(a.texto)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
