import type { Usuario } from "@/data/usuarios"
import { getSession, initials, setSession } from "@/lib/auth"

// status 0 = sem internet ou serviço ausente (ex.: npm run dev); aí o site usa só este navegador
export async function api<T>(caminho: string, metodo = "GET", corpo?: unknown): Promise<{ status: number; dados?: T; erro?: string }> {
  try {
    const r = await fetch(`/api/ars/${caminho}`, {
      method: metodo,
      headers: { "Content-Type": "application/json", "X-Ars-Sessao": getSession()?.token ?? "" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(10000),
    })
    if (!r.headers.get("content-type")?.includes("application/json")) return { status: 0 }
    const dados = await r.json()
    return { status: r.status, dados, erro: dados?.erro }
  } catch { return { status: 0 } }
}

export type Eu = Pick<Usuario, "id" | "nome" | "nivel" | "menus" | "edita"> & { token?: string }

export function guardarSessao(u: Eu) {
  setSession({ userId: u.id, nome: u.nome, nivel: u.nivel, menus: u.menus, edita: u.edita ?? [], initials: initials(u.nome), token: u.token ?? getSession()?.token })
}

// traz as permissões atuais; false = a pessoa precisa entrar de novo
export async function atualizarSessao(): Promise<boolean> {
  const r = await api<Eu>("eu")
  if (r.status === 401) return false
  if (r.status === 200 && r.dados) guardarSessao(r.dados)
  return true
}
