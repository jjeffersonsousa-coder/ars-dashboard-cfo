import type { Usuario } from "@/data/usuarios"

export type Permissao = "nenhum" | "ver" | "editar"

// edicao: a tela tem o que criar ou alterar e obedece a "Só visualizar"
export const MENUS_ACESSO: { href: string; label: string; edicao?: boolean }[] = [
  { href: "/dashboard",      label: "Dashboard" },
  { href: "/calendario-ars", label: "Calendário ARS", edicao: true },
  { href: "/eventos",        label: "Eventos",        edicao: true },
  { href: "/reunioes",       label: "Reuniões",       edicao: true },
  { href: "/decisoes",       label: "Decisões",       edicao: true },
  { href: "/implementacoes", label: "Implementações", edicao: true },
  { href: "/pop",            label: "POP",            edicao: true },
  { href: "/ferias",         label: "Controle de Férias", edicao: true },
  { href: "/orcamento",      label: "Orçamento" },
  { href: "/balanco",        label: "Balanço" },
  { href: "/make-a-budget",  label: "Make a Budget" },
  { href: "/subvencoes",     label: "Subvenções" },
  { href: "/orientacoes",    label: "Manual de Orientações" },
  { href: "/seguros",        label: "Seguros" },
  { href: "/departamentos/banco-de-horas", label: "Banco de Horas" },
  { href: "/help",           label: "Help / Base IA" },
  { href: "/configuracoes",  label: "Configurações" },
]

export type Pessoa = Pick<Usuario, "nivel" | "menus" | "edita">

// Só o nível 1 tem acesso total. Todos os outros começam sem acesso e são liberados menu a menu.
export const acessoTotal = (u: { nivel: number }) => u.nivel === 1

export function permissao(u: Pessoa, href: string): Permissao {
  if (acessoTotal(u)) return "editar"
  const menu = MENUS_ACESSO.find(m => m.href === href)
  if (!menu || !u.menus.includes(href)) return "nenhum"
  return menu.edicao && u.edita?.includes(href) ? "editar" : "ver"
}

export function comPermissao<T extends Pessoa>(u: T, href: string, p: Permissao): T {
  const menus = u.menus.filter(m => m !== href && MENUS_ACESSO.some(x => x.href === m))
  const edita = (u.edita ?? []).filter(m => m !== href)
  if (p !== "nenhum") menus.push(href)
  if (p === "editar") edita.push(href)
  return { ...u, menus, edita }
}

// tela aberta -> menu a que ela pertence; tela fora da lista é só do administrador
export function podeAbrir(u: Pessoa, caminho: string): boolean {
  if (acessoTotal(u)) return true
  const menu = MENUS_ACESSO.find(m => caminho === m.href || caminho.startsWith(m.href + "/"))
  return !!menu && permissao(u, menu.href) !== "nenhum"
}

export const primeiroMenu = (u: Pessoa) => MENUS_ACESSO.find(m => podeAbrir(u, m.href))?.href ?? "/sem-acesso"
