"use client"

import { useState } from "react"
import { ChevronDown, Eye, Lock, Pencil, Search } from "lucide-react"
import type { Usuario } from "@/data/usuarios"
import { MENUS_ACESSO, acessoTotal, comPermissao, permissao, type Permissao, type Pessoa } from "@/lib/regras-acesso"

const ESTADO: Record<Permissao, { nome: string; icone: React.ElementType; cor: string }> = {
  nenhum: { nome: "Sem acesso",     icone: Lock,   cor: "border-slate-300 bg-white text-slate-600 hover:bg-slate-50" },
  ver:    { nome: "Visualizar",     icone: Eye,    cor: "border-[#006494] bg-[#006494] text-white" },
  editar: { nome: "Criar e editar", icone: Pencil, cor: "border-[#15803D] bg-[#15803D] text-white" },
}

// 1º clique visualizar, 2º criar e editar, 3º sem acesso
function proxima(atual: Permissao, edicao?: boolean): Permissao {
  if (atual === "nenhum") return "ver"
  return atual === "ver" && edicao ? "editar" : "nenhum"
}

export function BotoesMenus({ pessoa, onChange }: { pessoa: Pessoa; onChange: (p: Pessoa) => void }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
      {MENUS_ACESSO.map(m => {
        const atual = permissao(pessoa, m.href), { nome, icone: Icone, cor } = ESTADO[atual]
        return (
          <button key={m.href} type="button" aria-label={`${m.label}: ${nome}. Clique para mudar.`}
            onClick={() => onChange(comPermissao(pessoa, m.href, proxima(atual, m.edicao)))}
            className={`flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006494] ${cor}`}>
            <Icone className="h-4 w-4 shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">{m.label}</span>
              <span className="block text-xs leading-tight opacity-90">{nome}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function LegendaPermissoes() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
      {(["ver", "editar", "nenhum"] as Permissao[]).map((p, i) => {
        const { nome, icone: Icone, cor } = ESTADO[p]
        return (
          <li key={p} className="flex items-center gap-1.5">
            <span className={`flex h-5 w-5 items-center justify-center rounded border ${cor}`}><Icone className="h-3 w-3" /></span>
            {i + 1}º clique: {nome}
          </li>
        )
      })}
    </ul>
  )
}

const LIMITE = 20
const limpar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

function resumo(u: Usuario) {
  if (acessoTotal(u)) return "Administrador: acesso completo"
  const p = MENUS_ACESSO.map(m => permissao(u, m.href)), ver = p.filter(x => x === "ver").length, editar = p.filter(x => x === "editar").length
  return [ver && `${ver} para visualizar`, editar && `${editar} para editar`].filter(Boolean).join(", ") || "Sem acesso"
}

export function ListaPermissoes({ usuarios, podeAlterar, onSalvar }: {
  usuarios: Usuario[]; podeAlterar: boolean; onSalvar: (u: Usuario) => void
}) {
  const [busca, setBusca] = useState("")
  const [aberto, setAberto] = useState<string | null>(null)
  const achados = usuarios.filter(u => u.ativo && limpar(u.nome).includes(limpar(busca.trim()))).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))

  if (!podeAlterar) return <p className="text-sm text-slate-600">Só o administrador pode mudar as permissões.</p>
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar pessoa pelo nome..." aria-label="Buscar pessoa pelo nome"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm" />
        </div>
        <LegendaPermissoes />
      </div>
      <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {achados.slice(0, LIMITE).map(u => {
          const total = acessoTotal(u), mostra = aberto === u.id && !total
          return (
            <li key={u.id}>
              <button type="button" disabled={total} aria-expanded={total ? undefined : mostra} onClick={() => setAberto(mostra ? null : u.id)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left enabled:hover:bg-slate-50">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800">{u.nome}</span>
                  <span className="block text-xs text-slate-500">{resumo(u)}</span>
                </span>
                {!total && <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${mostra ? "rotate-180" : ""}`} />}
              </button>
              {mostra && <div className="px-4 pb-4 pt-1"><BotoesMenus pessoa={u} onChange={p => onSalvar({ ...u, ...p })} /></div>}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-slate-500">
        {achados.length === 0 ? "Ninguém encontrado." : achados.length > LIMITE ? `Mostrando ${LIMITE} de ${achados.length} pessoas. Busque pelo nome para ver as outras.` : achados.length === 1 ? "1 pessoa" : `${achados.length} pessoas`}
      </p>
    </div>
  )
}
