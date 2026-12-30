"use client"

import type { NivelAcesso } from "@/data/usuarios"

export const SESSION_KEY = "ars_auth_session"

export interface Session {
  userId: string
  nome: string
  nivel: NivelAcesso
  menus: string[]   // hrefs permitidos; vazio = nenhum
  edita?: string[]  // em quais cria e edita
  token?: string    // prova do login para o serviço online
  initials: string
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null
  try {
    const s = localStorage.getItem(SESSION_KEY)
    return s ? JSON.parse(s) : null
  } catch { return null }
}

export function setSession(s: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  window.dispatchEvent(new Event("ars-sessao"))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function initials(nome: string): string {
  return nome.split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase()
}
