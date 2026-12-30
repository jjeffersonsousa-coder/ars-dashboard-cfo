"use client"

import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { clearSession, getSession } from "@/lib/auth"
import { atualizarSessao } from "@/lib/online"
import { podeAbrir, primeiroMenu } from "@/lib/regras-acesso"

const FULLSCREEN_ROUTES = ["/make-a-budget", "/calendario-ars"]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [ready, setReady] = useState(false)
  const [versao, setVersao] = useState(0)
  const pathname = usePathname()
  const router = useRouter()
  const isFullscreen = FULLSCREEN_ROUTES.some(r => pathname.startsWith(r))

  useEffect(() => {
    if (!getSession()) { router.replace("/login"); return }
    const conferir = () => atualizarSessao().then(ok => {
      if (ok) { setReady(true); setVersao(v => v + 1) } else { clearSession(); router.replace("/login") }
    })
    conferir()
    window.addEventListener("focus", conferir)
    return () => window.removeEventListener("focus", conferir)
  }, [router])

  // versao muda quando as permissões são atualizadas
  const session = ready ? getSession() : null
  const liberado = !!session && podeAbrir(session, pathname.replace(/\/$/, ""))
  useEffect(() => {
    if (ready && !liberado) { const s = getSession(); router.replace(s ? primeiroMenu(s) : "/login") }
  }, [ready, liberado, router, versao])

  // no celular o menu começa fechado e fecha ao trocar de tela
  useEffect(() => {
    if (window.innerWidth < 768) setSidebarOpen(false)
  }, [pathname])

  if (!ready || !liberado) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#13293D" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-lg"
            style={{ background: "linear-gradient(135deg, #1B98E0, #006494)" }}>
            AR
          </div>
          <svg className="animate-spin w-5 h-5 text-white opacity-60" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4"/>
            <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <button aria-label="Fechar menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/50 md:hidden" />}
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        {isFullscreen ? (
          <div className="flex-1 overflow-hidden">
            {children}
          </div>
        ) : (
          <main className="flex-1 overflow-auto p-3 md:p-6">
            {children}
          </main>
        )}
      </div>
    </div>
  )
}
