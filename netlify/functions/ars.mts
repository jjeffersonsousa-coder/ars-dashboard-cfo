import { getStore } from "@netlify/blobs"
import { atender } from "../lib/nucleo"

export default (req: Request) => {
  const s = getStore({ name: "ars-dashboard", consistency: "strong" })
  return atender(req, {
    ler: chave => s.get(chave, { type: "json" }),
    gravar: async (chave, valor, soSeNovo) => { await (soSeNovo ? s.setJSON(chave, valor, { onlyIfNew: true }) : s.setJSON(chave, valor)) },
    apagar: chave => s.delete(chave),
    listar: async prefix => (await s.list({ prefix })).blobs.map(b => b.key),
  })
}

export const config = { path: "/api/ars/*" }
