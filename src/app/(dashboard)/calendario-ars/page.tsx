"use client"

import { useEffect, useState } from "react"
import { podeEditar } from "@/lib/permissoes"

// O calendário é um site estático próprio, em public/agenda-ars; ?editar=1 mostra "Novo evento"
export default function CalendarioArsPage() {
  const [src, setSrc] = useState("")
  useEffect(() => { setSrc(`/agenda-ars/index.html${podeEditar("/calendario-ars") ? "?editar=1" : ""}`) }, [])
  return src ? <iframe src={src} title="Calendário ARS 2027" className="block w-full h-full border-0" /> : null
}
