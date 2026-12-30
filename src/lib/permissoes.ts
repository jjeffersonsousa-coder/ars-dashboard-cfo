import { getAllUsuarios, type Usuario } from "@/data/usuarios"
import { getSession } from "@/lib/auth"

export type Permissao = "nenhum" | "ver" | "editar"

// livre: aparece para todos. edicao: a tela tem o que criar ou alterar e obedece a "Só visualizar"
export const MENUS_ACESSO: { href: string; label: string; livre?: boolean; edicao?: boolean }[] = [
  { href: "/calendario-ars", label: "Calendário ARS", livre: true, edicao: true },
  { href: "/eventos",        label: "Eventos",        edicao: true },
  { href: "/reunioes",       label: "Reuniões",       edicao: true },
  { href: "/decisoes",       label: "Decisões",       edicao: true },
  { href: "/implementacoes", label: "Implementações", edicao: true },
  { href: "/pop",            label: "POP",            edicao: true },
  { href: "/ferias",         label: "Controle de Férias", edicao: true },
  { href: "/dashboard",      label: "Dashboard" },
  { href: "/orcamento",      label: "Orçamento" },
  { href: "/balanco",        label: "Balanço" },
  { href: "/make-a-budget",  label: "Make a Budget" },
  { href: "/subvencoes",     label: "Subvenções" },
  { href: "/departamentos/banco-de-horas", label: "Banco de Horas" },
  { href: "/help",           label: "Help / Base IA" },
  { href: "/configuracoes",  label: "Configurações" },
]

// "__none__" evita que a lista vazia, que significa acesso total, apareça ao tirar o último menu
const SEM_MENUS = "__none__"
type Pessoa = Pick<Usuario, "nivel" | "menus" | "edita">

export const acessoTotal = (u: Pessoa) => u.nivel === 1 || u.menus.length === 0

// quem ainda não foi configurado continua como era: nestas telas todos editavam
const ABERTAS = ["/eventos", "/reunioes", "/decisoes"]

export function permissao(u: Pessoa, href: string): Permissao {
  if (acessoTotal(u)) return "editar"
  const menu = MENUS_ACESSO.find(m => m.href === href)
  if (!menu?.livre && !u.menus.includes(href)) return "nenhum"
  if (!menu?.edicao) return "ver"
  const edita = u.edita ? u.edita.includes(href) : u.nivel <= 2 || ABERTAS.includes(href)
  return edita ? "editar" : "ver"
}

export function comPermissao<T extends Pessoa>(u: T, href: string, p: Permissao): T {
  // na primeira mudança, grava o que a pessoa já podia editar nos outros menus
  const edita = MENUS_ACESSO.filter(m => m.edicao && m.href !== href && permissao(u, m.href) === "editar").map(m => m.href)
  const menus = u.menus.filter(m => m !== href && m !== SEM_MENUS)
  if (p !== "nenhum") menus.push(href)
  return { ...u, menus: menus.length ? menus : [SEM_MENUS], edita: p === "editar" ? [...edita, href] : edita }
}

// lê o cadastro atual, para a mudança valer sem novo login
export function podeEditar(href: string): boolean {
  const s = getSession()
  if (!s) return false
  const u = getAllUsuarios().find(x => x.id === s.userId)
  return permissao(u ?? { nivel: s.nivel as Usuario["nivel"], menus: s.menus }, href) === "editar"
}
