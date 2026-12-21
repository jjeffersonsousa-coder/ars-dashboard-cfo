"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Clock, Upload, FileSpreadsheet, LayoutDashboard, DatabaseBackup, AlertTriangle, CheckCircle2, Download } from "lucide-react"
import seed from "@/data/banco-horas-seed.json"
import {
  type Colab, type Periodo, type Comparacao, type LinhaExcel, PERIODOS, KEY_DADOS, KEY_DB, KEY_HIST, KEY_SEED, SEED_VERSAO,
  carregar, gravar, guardarHistorico, lerExcel, comparar, aplicar, fmt,
} from "@/lib/banco-horas"

type Aba = "painel" | "importar" | "backup"
const AZUL = "#1B98E0"

function periodoSugerido(data: string | null): Periodo {
  const m = data ? parseInt(data.slice(3, 5), 10) : 0
  return m === 7 ? "jul" : m === 8 ? "ago" : m === 9 ? "set" : m === 11 ? "nov" : m === 12 ? "dez" : "out"
}

export default function BancoHorasPage() {
  const [aba, setAba] = useState<Aba>("painel")
  const [base, setBase] = useState<Colab[] | null>(null)
  const [versao, setVersao] = useState(0) // força recarregar o painel

  // primeira visita: carrega a base inicial (jul–out/26) no navegador
  useEffect(() => {
    let dados = carregar()
    // base inicial nova publicada com o site: substitui a guardada (a anterior vai para o histórico)
    if (dados.length === 0 || localStorage.getItem(KEY_SEED) !== SEED_VERSAO) {
      if (dados.length > 0) guardarHistorico("antes de atualizar a base publicada")
      dados = seed as unknown as Colab[]
      gravar(dados)
      localStorage.setItem(KEY_SEED, SEED_VERSAO)
    }
    setBase(dados)
  }, [])

  function atualizar(novo: Colab[]) {
    guardarHistorico("antes de importar")
    gravar(novo)
    setBase(novo)
    setVersao(v => v + 1)
  }

  const abas: { id: Aba; label: string; icon: React.ElementType }[] = [
    { id: "painel", label: "Painel", icon: LayoutDashboard },
    { id: "importar", label: "Importar Excel", icon: Upload },
    { id: "backup", label: "Backup", icon: DatabaseBackup },
  ]

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: AZUL + "22" }}>
            <Clock className="w-5 h-5" style={{ color: AZUL }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: "#13293D" }}>Banco de Horas</h1>
            <p className="text-xs text-slate-500">Acompanhamento do ponto dos colaboradores{base ? ` · ${base.length} pessoas` : ""}</p>
          </div>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100">
          {abas.map(a => (
            <button key={a.id} onClick={() => setAba(a.id)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all"
              style={aba === a.id ? { background: "#fff", color: "#13293D", boxShadow: "0 1px 2px rgba(0,0,0,.1)" } : { color: "#64748b" }}>
              <a.icon className="w-4 h-4" />{a.label}
            </button>
          ))}
        </div>
      </div>

      {aba === "painel" && base && (
        <iframe key={versao} src="/banco-horas/painel.html" title="Painel Banco de Horas"
          className="w-full flex-1 rounded-xl border border-slate-200 bg-white" style={{ minHeight: "calc(100vh - 170px)" }} />
      )}
      {aba === "importar" && base && <Importar base={base} onAplicar={atualizar} onConcluir={() => setAba("painel")} />}
      {aba === "backup" && base && <Backup onRestaurado={() => { setBase(carregar()); setVersao(v => v + 1) }} />}
    </div>
  )
}

// ─── Importar Excel ──────────────────────────────────────────────────────────

function Importar({ base, onAplicar, onConcluir }: { base: Colab[]; onAplicar: (n: Colab[]) => void; onConcluir: () => void }) {
  const [arquivo, setArquivo] = useState<string>("")
  const [linhas, setLinhas] = useState<LinhaExcel[] | null>(null)
  const [ignoradas, setIgnoradas] = useState(0)
  const [periodo, setPeriodo] = useState<Periodo>("dez")
  const [erro, setErro] = useState("")
  const [novosDept, setNovosDept] = useState<Record<string, string>>({})
  const [feito, setFeito] = useState("")
  const inp = useRef<HTMLInputElement>(null)

  const deptos = useMemo(() => [...new Set(base.map(c => c.departamento))].sort((a, b) => a.localeCompare(b, "pt-BR")), [base])
  const cmp: Comparacao | null = useMemo(() => (linhas ? comparar(base, linhas, periodo) : null), [base, linhas, periodo])

  async function escolher(f: File | undefined) {
    if (!f) return
    setErro(""); setFeito("")
    try {
      const r = await lerExcel(f)
      setArquivo(f.name); setLinhas(r.linhas); setIgnoradas(r.ignoradas)
      setPeriodo(periodoSugerido(r.dataArquivo)); setNovosDept({})
    } catch (e) {
      setLinhas(null); setErro(e instanceof Error ? e.message : "Não consegui ler o arquivo.")
    }
  }

  function confirmar() {
    if (!cmp) return
    const novo = aplicar(base, cmp, periodo, novosDept)
    onAplicar(novo)
    const add = cmp.novos.filter(l => novosDept[l.matricula || l.nome]).length
    setFeito(`${cmp.atualizar.length} saldos atualizados em ${PERIODOS.find(p => p.id === periodo)?.label}${add ? ` e ${add} colaborador(es) novo(s)` : ""}.`)
    setLinhas(null); setArquivo("")
  }

  const mudancas = cmp ? cmp.atualizar.filter(a => a.antes !== a.linha.minutos) : []

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 border-l-4" style={{ borderLeftColor: AZUL }}>
        <div className="flex items-start gap-3 flex-wrap">
          <div className="flex-1 min-w-[260px]">
            <h2 className="font-semibold" style={{ color: "#13293D" }}>1. Escolha a planilha do banco de horas</h2>
            <p className="text-sm text-slate-500 mt-1">
              Arquivo padrão &quot;Banco de Horas ARS – até DD/MM/AAAA&quot; (colunas Matrícula, Nome, Departamento, Localização, Saldo).
              Nada é gravado antes da sua confirmação.
            </p>
          </div>
          <input ref={inp} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => { escolher(e.target.files?.[0]); e.target.value = "" }} />
          <button onClick={() => inp.current?.click()} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: "#006494" }}>
            <FileSpreadsheet className="w-4 h-4" />{arquivo ? "Trocar arquivo" : "Selecionar Excel"}
          </button>
        </div>
        {arquivo && <p className="text-sm mt-3 text-slate-600">Arquivo: <b>{arquivo}</b> · {linhas?.length} linhas lidas{ignoradas ? ` · ${ignoradas} ignoradas (vazias/sem saldo)` : ""}</p>}
        {erro && <p className="text-sm mt-3 text-red-600 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{erro}</p>}
        {feito && <p className="text-sm mt-3 text-green-700 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{feito}
          <button onClick={onConcluir} className="underline ml-2">Ver no painel</button></p>}
      </div>

      {cmp && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-5 border-l-4" style={{ borderLeftColor: "#F39C12" }}>
            <h2 className="font-semibold" style={{ color: "#13293D" }}>2. A que período esses saldos pertencem?</h2>
            <div className="flex gap-2 mt-3 flex-wrap">
              {PERIODOS.map(p => (
                <button key={p.id} onClick={() => setPeriodo(p.id)}
                  className="px-3 py-1.5 rounded-lg text-sm border transition-all"
                  style={periodo === p.id ? { background: "#13293D", color: "#fff", borderColor: "#13293D" } : { borderColor: "#cbd5e1", color: "#475569" }}>
                  {p.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">Sugerido pela data do nome do arquivo. O painel atual tem 4 colunas (jul–out).</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 border-l-4" style={{ borderLeftColor: "#2ECC71" }}>
            <h2 className="font-semibold" style={{ color: "#13293D" }}>3. Prévia</h2>
            <div className="grid grid-cols-3 gap-3 mt-3 text-center">
              <Kpi n={cmp.atualizar.length} t="Encontrados na base" c="#2ECC71" />
              <Kpi n={cmp.novos.length} t="Novos no Excel" c={cmp.novos.length ? "#F39C12" : "#95A5A6"} />
              <Kpi n={cmp.ausentes.length} t="Na base, fora do Excel" c={cmp.ausentes.length ? "#E74C3C" : "#95A5A6"} />
            </div>

            {cmp.novos.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium text-amber-700">Colaboradores novos — escolha o departamento para incluir (sem escolha, ficam de fora):</p>
                <div className="mt-2 divide-y border rounded-lg">
                  {cmp.novos.map(l => {
                    const k = l.matricula || l.nome
                    return (
                      <div key={k} className="flex items-center gap-3 p-2 text-sm flex-wrap">
                        <span className="flex-1 min-w-[200px]"><b>{l.nome}</b> <span className="text-slate-400">· mat. {l.matricula || "—"} · ERP: {l.departamento}</span></span>
                        <span className="font-mono">{fmt(l.minutos)}</span>
                        <select value={novosDept[k] || ""} onChange={e => setNovosDept(s => ({ ...s, [k]: e.target.value }))}
                          className="border rounded-md px-2 py-1 text-sm bg-white">
                          <option value="">— não incluir —</option>
                          {deptos.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {cmp.ausentes.length > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-red-700 font-medium">Na base mas não vieram no Excel ({cmp.ausentes.length}) — possível desligamento; mantidos sem alteração</summary>
                <ul className="mt-2 ml-5 list-disc text-slate-600">{cmp.ausentes.map(c => <li key={c.nome}>{c.nome} <span className="text-slate-400">· {c.departamento}</span></li>)}</ul>
              </details>
            )}

            <details className="mt-4 text-sm" open={mudancas.length <= 15}>
              <summary className="cursor-pointer font-medium text-slate-700">Alterações de saldo ({mudancas.length})</summary>
              <table className="w-full mt-2 text-sm">
                <thead><tr className="text-left text-slate-500"><th className="py-1">Colaborador</th><th>Antes</th><th>Novo</th></tr></thead>
                <tbody>
                  {mudancas.map(a => (
                    <tr key={a.atual.nome} className="border-t">
                      <td className="py-1">{a.atual.nome}</td>
                      <td className="font-mono text-slate-500">{a.antes == null ? "—" : fmt(a.antes)}</td>
                      <td className="font-mono">{fmt(a.linha.minutos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>

            <div className="flex justify-end mt-5">
              <button onClick={confirmar} className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ background: "#2ECC71" }}>
                Confirmar e atualizar painel
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Kpi({ n, t, c }: { n: number; t: string; c: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: c + "18" }}>
      <div className="text-2xl font-bold" style={{ color: c }}>{n}</div>
      <div className="text-xs text-slate-600">{t}</div>
    </div>
  )
}

// ─── Backup ──────────────────────────────────────────────────────────────────

function Backup({ onRestaurado }: { onRestaurado: () => void }) {
  const inp = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState("")
  const [hist, setHist] = useState<{ quando: string; rotulo: string; dados: string }[]>([])
  useEffect(() => { try { setHist(JSON.parse(localStorage.getItem(KEY_HIST) || "[]")) } catch { setHist([]) } }, [msg])

  function exportar() {
    const pacote = { versao: 1, geradoEm: new Date().toISOString(), dados: localStorage.getItem(KEY_DADOS), db: localStorage.getItem(KEY_DB) }
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pacote)], { type: "application/json" }))
    a.download = `backup-banco-de-horas-${new Date().toISOString().slice(0, 10)}.json`
    a.click(); URL.revokeObjectURL(a.href)
  }

  async function importar(f?: File) {
    if (!f) return
    try {
      const p = JSON.parse(await f.text())
      if (!p.dados) throw new Error("Arquivo inválido.")
      guardarHistorico("antes de restaurar backup")
      localStorage.setItem(KEY_DADOS, p.dados)
      if (p.db) localStorage.setItem(KEY_DB, p.db)
      setMsg("Backup restaurado."); onRestaurado()
    } catch { setMsg("Não consegui ler esse backup.") }
  }

  function restaurar(i: number) {
    guardarHistorico("antes de voltar versão")
    localStorage.setItem(KEY_DADOS, hist[i].dados)
    setMsg("Versão anterior restaurada."); onRestaurado()
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 border-l-4 space-y-4" style={{ borderLeftColor: "#9B59B6" }}>
      <div>
        <h2 className="font-semibold" style={{ color: "#13293D" }}>Backup dos dados</h2>
        <p className="text-sm text-slate-500 mt-1">Os dados ficam guardados neste navegador (como nos demais módulos). Baixe um backup depois de cada importação e use o arquivo para levar os dados a outro computador.</p>
      </div>
      <div className="flex gap-2 flex-wrap">
        <button onClick={exportar} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: "#006494" }}><Download className="w-4 h-4" />Baixar backup</button>
        <input ref={inp} type="file" accept=".json" className="hidden" onChange={e => { importar(e.target.files?.[0]); e.target.value = "" }} />
        <button onClick={() => inp.current?.click()} className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300">Restaurar de arquivo</button>
      </div>
      {hist.length > 0 && (
        <div>
          <p className="text-sm font-medium text-slate-700">Versões anteriores (últimas 5 importações)</p>
          <ul className="mt-1 text-sm">
            {hist.map((h, i) => (
              <li key={h.quando} className="flex items-center gap-3 py-1 border-t">
                <span className="flex-1">{new Date(h.quando).toLocaleString("pt-BR")} · {h.rotulo}</span>
                <button onClick={() => restaurar(i)} className="underline text-slate-600">Voltar para esta</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {msg && <p className="text-sm text-green-700">{msg}</p>}
    </div>
  )
}
