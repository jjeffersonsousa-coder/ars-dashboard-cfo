import { getSession } from "@/lib/auth"
import { permissao } from "@/lib/regras-acesso"

export function podeEditar(href: string): boolean {
  const s = getSession()
  return !!s && permissao(s, href) === "editar"
}
