"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import type { Usuario } from "@/data/usuarios"
import { MENUS_ACESSO, acessoTotal, comPermissao, permissao, type Permissao } from "@/lib/permissoes"

const COR: Record<Permissao, string> = {
  nenhum: "border-slate-200 bg-slate-50 text-slate-500",
  ver: "border-amber-300 bg-amber-50 text-amber-800",
  editar: "border-[#006494] bg-[#E8F1F2] text-[#006494]",
}

export function SeletorPermissao({ pessoa, href, nome, onChange }: {
  pessoa: Pick<Usuario, "nivel" | "menus" | "edita">; href: string; nome: string; onChange: (p: Permissao) => void
}) {
  const menu = MENUS_ACESSO.find(m => m.href === href)!
  const valor = permissao(pessoa, href)
  if (menu.livre && !menu.edicao) return null
  return (
    <select value={valor} aria-label={nome} onChange={e => onChange(e.target.value as Permissao)}
      className={`h-10 w-full min-w-32 rounded-lg border px-2 text-xs font-medium ${COR[valor]}`}>
      {!menu.livre && <option value="nenhum">Sem acesso</option>}
      <option value="ver">{menu.edicao ? "Só visualizar" : "Visualizar"}</option>
      {menu.edicao && <option value="editar">Criar e editar</option>}
    </select>
  )
}

const LIMITE = 20
const limpar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

export function TabelaPermissoes({ usuarios, podeAlterar, onSalvar }: {
  usuarios: Usuario[]; podeAlterar: boolean; onSalvar: (u: Usuario) => void
}) {
  const [busca, setBusca] = useState("")
  const achados = usuarios.filter(u => u.ativo && limpar(u.nome).includes(limpar(busca.trim()))).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))

  if (!podeAlterar) return <p className="text-sm text-slate-600">Só o administrador pode mudar as permissões.</p>
  return (
    <div className="space-y-3">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar pessoa pelo nome..." aria-label="Buscar pessoa pelo nome"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm" />
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="sticky left-0 z-10 bg-white px-4 py-3 text-left font-semibold text-slate-600 min-w-36 md:min-w-52">Usuário</th>
              {MENUS_ACESSO.map(m => <th key={m.href} className="px-2 py-3 text-left text-xs font-semibold text-slate-600 whitespace-nowrap">{m.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {achados.slice(0, LIMITE).map(u => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="sticky left-0 z-10 bg-white px-4 py-2 text-xs font-medium text-slate-800">{u.nome}</td>
                {acessoTotal(u)
                  ? <td colSpan={MENUS_ACESSO.length} className="px-2 py-3 text-xs text-slate-500">Acesso completo a todos os menus</td>
                  : MENUS_ACESSO.map(m => (
                    <td key={m.href} className="px-2 py-2">
                      <SeletorPermissao pessoa={u} href={m.href} nome={`${m.label}: ${u.nome}`} onChange={p => onSalvar(comPermissao(u, m.href, p))} />
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        {achados.length === 0 ? "Ninguém encontrado." : achados.length > LIMITE ? `Mostrando ${LIMITE} de ${achados.length} pessoas. Busque pelo nome para ver as outras.` : `${achados.length} pessoa(s).`}
      </p>
    </div>
  )
}
