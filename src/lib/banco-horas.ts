// Banco de Horas — tipos, armazenamento local e leitura do Excel de saldos.
// Armazenamento: localStorage (mesmo padrão dos demais módulos). Toda a leitura/gravação passa
// por este arquivo, então trocar para Supabase depois exige mexer só aqui.

import * as XLSX from "xlsx"

export type Periodo = "jul" | "ago" | "set" | "out" | "nov" | "dez"
export const PERIODOS: { id: Periodo; label: string }[] = [
  { id: "jul", label: "Julho" },
  { id: "ago", label: "Agosto" },
  { id: "set", label: "Setembro" },
  { id: "out", label: "Outubro" },
  { id: "nov", label: "Novembro" },
  { id: "dez", label: "Dezembro (parcial)" },
]

export type StatusTend = "melhorando" | "piorando" | "estavel" | "novo"

export interface Colab {
  matricula: string
  nome: string
  departamento: string
  departamento_erp?: string
  localizacao_erp?: string
  jul_min: number | null; saldo_jul: string | null
  ago_min: number | null; saldo_ago: string | null
  set_min: number | null; saldo_set: string | null
  out_min: number | null; saldo_out: string | null
  nov_min: number | null; saldo_nov: string | null
  dez_min: number | null; saldo_dez: string | null
  delta_min: number | null; delta: string | null
  status: StatusTend
  situacao: string | null
}

export const KEY_DADOS = "ars_bh_dados_v1"
export const KEY_DB = "bh_db_v1" // acordos e situações (férias/licença) gravados pelo painel
export const KEY_HIST = "ars_bh_historico_v1"
export const KEY_SEED = "ars_bh_seed_v1" // versão da base inicial publicada com o site
export const SEED_VERSAO = "2026-12-11"

export function fmt(m: number): string {
  const a = Math.abs(m)
  return (m < 0 ? "-" : "") + String(Math.floor(a / 60)).padStart(2, "0") + ":" + String(a % 60).padStart(2, "0")
}

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()

export function carregar(): Colab[] {
  try {
    const raw = localStorage.getItem(KEY_DADOS)
    const a = raw ? JSON.parse(raw) : null
    return Array.isArray(a) ? a : []
  } catch { return [] }
}

export function gravar(lista: Colab[]) {
  localStorage.setItem(KEY_DADOS, JSON.stringify(lista))
}

export function guardarHistorico(rotulo: string) {
  try {
    const atual = localStorage.getItem(KEY_DADOS)
    if (!atual) return
    const h = JSON.parse(localStorage.getItem(KEY_HIST) || "[]")
    h.unshift({ quando: new Date().toISOString(), rotulo, dados: atual })
    localStorage.setItem(KEY_HIST, JSON.stringify(h.slice(0, 5)))
  } catch { /* histórico é opcional */ }
}

export function recalcular(c: Colab): Colab {
  // compara os dois últimos períodos com saldo
  const ser = PERIODOS.map(p => c[`${p.id}_min` as const]).filter((v): v is number => v != null)
  if (ser.length >= 2) {
    const ult = ser[ser.length - 1], ant = ser[ser.length - 2]
    c.delta_min = ult - ant
    c.delta = fmt(c.delta_min)
    const a = Math.abs(ult), b = Math.abs(ant)
    c.status = a < b ? "melhorando" : a > b ? "piorando" : "estavel"
  } else {
    c.delta_min = null; c.delta = null; c.status = "novo"
  }
  return c
}

// ─── Leitura do Excel ────────────────────────────────────────────────────────

export interface LinhaExcel { matricula: string; nome: string; departamento: string; localizacao: string; minutos: number }

// "28:06", "-12:23", "*-12:23*", número (fração de dia) ou Date → minutos
function paraMinutos(v: unknown): number | null {
  if (v == null || v === "") return null
  if (typeof v === "number") return Math.round(v * 1440)
  if (v instanceof Date) return v.getUTCHours() * 60 + v.getUTCMinutes()
  const s = String(v).replace(/\*/g, "").trim()
  const m = s.match(/^(-?)\s*(-?)(\d+):(\d{2})(?::\d{2})?$/)
  if (!m) return null
  const neg = m[1] === "-" || m[2] === "-"
  const min = parseInt(m[3], 10) * 60 + parseInt(m[4], 10)
  return neg ? -min : min
}

export interface ResultadoLeitura {
  linhas: LinhaExcel[]
  ignoradas: number
  dataArquivo: string | null // dd/mm/aaaa encontrada no nome do arquivo
}

export async function lerExcel(file: File): Promise<ResultadoLeitura> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array", cellDates: true })
  const ws = wb.Sheets["data"] ?? wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null })
  // acha a linha de cabeçalho (contém "Nome" e "Saldo")
  let h = rows.findIndex(r => r.some(c => typeof c === "string" && norm(c) === "nome") && r.some(c => typeof c === "string" && norm(c).startsWith("saldo")))
  if (h < 0) throw new Error("Não encontrei o cabeçalho (colunas Nome e Saldo). Confira se é a planilha padrão do banco de horas.")
  const head = (rows[h] as unknown[]).map(c => (typeof c === "string" ? norm(c) : ""))
  const col = (...nomes: string[]) => head.findIndex(x => nomes.some(n => x === n || x.startsWith(n)))
  const iMat = col("matricula"), iNome = col("nome"), iDep = col("departamento"), iLoc = col("localizacao"), iSaldo = col("saldo")
  const linhas: LinhaExcel[] = []
  let ignoradas = 0
  for (const r of rows.slice(h + 1)) {
    const nome = r[iNome] != null ? String(r[iNome]).trim() : ""
    if (!nome) { ignoradas++; continue }
    const min = paraMinutos(r[iSaldo])
    if (min == null) { ignoradas++; continue }
    linhas.push({
      matricula: iMat >= 0 && r[iMat] != null ? String(r[iMat]).trim() : "",
      nome,
      departamento: iDep >= 0 && r[iDep] != null ? String(r[iDep]).trim() : "",
      localizacao: iLoc >= 0 && r[iLoc] != null ? String(r[iLoc]).trim() : "",
      minutos: min,
    })
  }
  const d = file.name.match(/(\d{2})[_./-](\d{2})[_./-](\d{4})/)
  return { linhas, ignoradas, dataArquivo: d ? `${d[1]}/${d[2]}/${d[3]}` : null }
}

// ─── Comparação com a base ───────────────────────────────────────────────────

export interface Comparacao {
  atualizar: { atual: Colab; linha: LinhaExcel; antes: number | null }[]
  novos: LinhaExcel[]
  ausentes: Colab[]
}

export function comparar(base: Colab[], linhas: LinhaExcel[], p: Periodo): Comparacao {
  const porMat = new Map(base.filter(c => c.matricula).map(c => [c.matricula, c]))
  const porNome = new Map(base.map(c => [norm(c.nome), c]))
  const usados = new Set<Colab>()
  const atualizar: Comparacao["atualizar"] = []
  const novos: LinhaExcel[] = []
  for (const l of linhas) {
    const c = (l.matricula && porMat.get(l.matricula)) || porNome.get(norm(l.nome))
    if (c && !usados.has(c)) {
      usados.add(c)
      atualizar.push({ atual: c, linha: l, antes: c[`${p}_min` as const] })
    } else if (!c) novos.push(l)
  }
  const ausentes = base.filter(c => !usados.has(c))
  return { atualizar, novos, ausentes }
}

export function aplicar(
  base: Colab[], cmp: Comparacao, p: Periodo,
  novosDept: Record<string, string>, // matrícula/nome → departamento escolhido
): Colab[] {
  const mapa = new Map(cmp.atualizar.map(a => [a.atual, a.linha]))
  const out = base.map(c => {
    const l = mapa.get(c)
    if (!l) return c
    const n: Colab = { ...c }
    n[`${p}_min` as const] = l.minutos
    n[`saldo_${p}` as const] = fmt(l.minutos)
    if (l.matricula && !n.matricula) n.matricula = l.matricula
    return recalcular(n)
  })
  for (const l of cmp.novos) {
    const dep = novosDept[l.matricula || l.nome]
    if (!dep) continue
    const n: Colab = {
      matricula: l.matricula, nome: l.nome, departamento: dep,
      departamento_erp: l.departamento, localizacao_erp: l.localizacao,
      jul_min: null, saldo_jul: null, ago_min: null, saldo_ago: null,
      set_min: null, saldo_set: null, out_min: null, saldo_out: null,
      nov_min: null, saldo_nov: null, dez_min: null, saldo_dez: null,
      delta_min: null, delta: null, status: "novo", situacao: null,
    }
    n[`${p}_min` as const] = l.minutos
    n[`saldo_${p}` as const] = fmt(l.minutos)
    out.push(recalcular(n))
  }
  return out.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
}
