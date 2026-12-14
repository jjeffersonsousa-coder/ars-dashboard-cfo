"use client"

import { useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  TrendingUp, TrendingDown, Minus, Upload, ChevronDown, ChevronUp,
  Search, AlertCircle, CheckCircle2, Info, BarChart3, Building2,
  ArrowLeftRight, FileUp, RefreshCw,
} from "lucide-react"
import {
  MESES_BALANCO, MESES_KEYS, ULTIMO_MES, type MesBalanco, type Depto, type DreItem,
} from "@/data/balanco/meses"
import { RESPONSAVEIS_BALANCO } from "@/data/balanco/responsaveis"
import { ORCAMENTO_BALANCO_2026 } from "@/data/balanco/orcamento"

// ── Helpers ──────────────────────────────────────────────────────────────────

const MESES_LABEL = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"]
const MESES_FULL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"]

function brl(v: number | null | undefined): string {
  if (v == null) return "—"
  const abs = Math.abs(v)
  const str = abs.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (v < 0 ? "− R$ " : "R$ ") + str
}

function mi(v: number | null | undefined): string {
  if (v == null) return "—"
  const abs = Math.abs(v)
  const str = abs >= 1e6 ? (abs / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " mi"
              : (abs / 1e3).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " mil"
  return (v < 0 ? "− R$ " : "R$ ") + str
}

function pct(v: number | null | undefined, d = 2): string {
  if (v == null || !isFinite(v)) return "—"
  const abs = Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d })
  return (v > 0 ? "+" : v < 0 ? "−" : "") + abs + "%"
}

function pp(v: number | null | undefined, d = 2): string {
  if (v == null) return "—"
  return Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%"
}

function mesLabel(key: string): string {
  const [ano, m] = key.split("-")
  return MESES_LABEL[parseInt(m) - 1] + "/" + ano.slice(2)
}

function mesLabelFull(key: string): string {
  const [ano, m] = key.split("-")
  return MESES_FULL[parseInt(m) - 1] + "/" + ano
}

type Trend = "up" | "down" | "flat"
function trend(v: number | null | undefined): Trend {
  if (v == null || Math.abs(v) < 0.005) return "flat"
  return v > 0 ? "up" : "down"
}

// ── Índices: definição ────────────────────────────────────────────────────────

type IndDef = {
  cat: string; key: string; label: string; ideal: string
  op: ">=" | "<=" | ">" | "<"; threshold: number; unit: string
  goodWhenUp: boolean
}

const IND_DEFS: IndDef[] = [
  { cat:"fin", key:"co_pct",    label:"% Capital operativo disponível", ideal:"> 100%",   op:">=", threshold:100, unit:"%",      goodWhenUp:true },
  { cat:"fin", key:"co_meses",  label:"Capital operativo em meses",     ideal:"6 meses",  op:">=", threshold:6,   unit:" meses", goodWhenUp:true },
  { cat:"fin", key:"ald_dias",  label:"Ativo líquido disponível",       ideal:"> 90 dias",op:">",  threshold:90,  unit:" dias",  goodWhenUp:true },
  { cat:"fin", key:"ald_pct",   label:"% Ativo líquido disponível",     ideal:"> 100%",   op:">=", threshold:100, unit:"%",      goodWhenUp:true },
  { cat:"fin", key:"sust",      label:"% Sustentação própria – oper.",  ideal:"> 100%",   op:">=", threshold:100, unit:"%",      goodWhenUp:true },
  { cat:"fin", key:"liq_corr",  label:"Liquidez corrente",              ideal:"> 2,00",   op:">",  threshold:2,   unit:"",       goodWhenUp:true },
  { cat:"fin", key:"liq_geral", label:"Liquidez geral",                 ideal:"> 1,50",   op:">",  threshold:1.5, unit:"",       goodWhenUp:true },
  { cat:"rec", key:"rec_op",    label:"Receitas operacionais",          ideal:"105,50",   op:">=", threshold:105.5,unit:"%",     goodWhenUp:true },
  { cat:"rec", key:"dizimos",   label:"Dízimos",                        ideal:"132,50",   op:">=", threshold:132.5,unit:"%",     goodWhenUp:true },
  { cat:"rec", key:"ofertas",   label:"Ofertas",                        ideal:"2,50",     op:">=", threshold:2.5, unit:"%",      goodWhenUp:true },
  { cat:"rec", key:"rec_fin",   label:"Receitas financeiras",           ideal:"1,50",     op:">=", threshold:1.5, unit:"%",      goodWhenUp:true },
  { cat:"rec", key:"subv_liq",  label:"Subvenções líquidas recebidas",  ideal:"1,50",     op:">=", threshold:1.5, unit:"%",      goodWhenUp:true },
  { cat:"desp",key:"desp_op",   label:"Despesas operacionais",          ideal:"100,00",   op:"<=", threshold:100, unit:"%",      goodWhenUp:false },
  { cat:"desp",key:"pessoal",   label:"Despesas com pessoal",           ideal:"64,00",    op:"<=", threshold:64,  unit:"%",      goodWhenUp:false },
  { cat:"desp",key:"adm",       label:"Administrativas e gerais",       ideal:"19,00",    op:"<=", threshold:19,  unit:"%",      goodWhenUp:false },
  { cat:"desp",key:"assist",    label:"Assist. social e eventos",       ideal:"9,00",     op:"<=", threshold:9,   unit:"%",      goodWhenUp:false },
  { cat:"desp",key:"subv_env",  label:"Subvenções enviadas",            ideal:"8,00",     op:"<=", threshold:8,   unit:"%",      goodWhenUp:false },
  { cat:"res", key:"res_s",     label:"Result. oper. s/ subvenções",    ideal:"5,50",     op:">=", threshold:5.5, unit:"%",      goodWhenUp:true },
  { cat:"res", key:"res_c",     label:"Result. oper. c/ subvenções",    ideal:"7,00",     op:">=", threshold:7,   unit:"%",      goodWhenUp:true },
  { cat:"res", key:"res_ex",    label:"Resultado do exercício",         ideal:"7,00",     op:">=", threshold:7,   unit:"%",      goodWhenUp:true },
  { cat:"cre", key:"var_rec",   label:"Var. receitas s/ mês anterior",  ideal:"> 0,00",   op:">",  threshold:0,   unit:"%",      goodWhenUp:true },
  { cat:"cre", key:"var_desp",  label:"Var. despesas s/ mês anterior",  ideal:"< 0,00",   op:"<",  threshold:0,   unit:"%",      goodWhenUp:false },
  { cat:"cre", key:"rentab",    label:"Rentabilidade",                  ideal:"> 0,00",   op:">",  threshold:0,   unit:"%",      goodWhenUp:true },
]

function semaforo(v: number | null, def: IndDef): "verde" | "amarelo" | "vermelho" {
  if (v == null) return "amarelo"
  const ok = def.op === ">=" ? v >= def.threshold
           : def.op === ">"  ? v >  def.threshold
           : def.op === "<=" ? v <= def.threshold
           : v < def.threshold
  if (ok) return "verde"
  const margin = Math.abs(def.threshold) * 0.1 || 2
  const close = def.op === ">=" || def.op === ">" ? v >= def.threshold - margin : v <= def.threshold + margin
  return close ? "amarelo" : "vermelho"
}

const SEM_COLOR: Record<string, string> = {
  verde:    "#2ECC71",
  amarelo:  "#F39C12",
  vermelho: "#E74C3C",
}
const CAT_LABEL: Record<string, string> = {
  fin:"Financeiro", rec:"Receitas", desp:"Despesas", res:"Resultado", cre:"Crescimento"
}

// ── Seletor de Ano + Mês ─────────────────────────────────────────────────────

const MESES_NOME = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"]

function MesAnoSel({ keys, value, onChange }: { keys: string[]; value: string; onChange: (v: string) => void }) {
  const anos = useMemo(() => [...new Set(keys.map(k => k.slice(0, 4)))].sort().reverse(), [keys])
  const [anoSel, mesSel2] = value.split("-")

  function setAno(ano: string) {
    // keep same month if available, otherwise last month of that year
    const mesesDoAno = keys.filter(k => k.startsWith(ano)).sort()
    const target = mesesDoAno.find(k => k.endsWith(`-${mesSel2}`)) ?? mesesDoAno[mesesDoAno.length - 1]
    if (target) onChange(target)
  }

  function setMes(mes: string) {
    const candidate = `${anoSel}-${mes}`
    if (keys.includes(candidate)) onChange(candidate)
  }

  const mesesDisponiveis = useMemo(
    () => keys.filter(k => k.startsWith(anoSel)).map(k => k.slice(5)),
    [keys, anoSel]
  )

  const selStyle = {
    background: "#1E3A5F",
    color: "#1B98E0",
    border: "none",
    borderRadius: "8px",
    padding: "6px 10px",
    fontSize: "13px",
    fontWeight: 600,
    outline: "none",
    cursor: "pointer",
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs font-medium" style={{ color: "#7F8C8D" }}>Referência:</label>
      <select value={anoSel} onChange={e => setAno(e.target.value)} style={selStyle}>
        {anos.map(a => <option key={a} value={a}>{a}</option>)}
      </select>
      <select value={mesSel2} onChange={e => setMes(e.target.value)} style={selStyle}>
        {mesesDisponiveis.map(m => (
          <option key={m} value={m}>{MESES_NOME[parseInt(m, 10) - 1]}</option>
        ))}
      </select>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

type Tab = "visao" | "indices" | "departamentos" | "comparativo" | "importar"

export default function BalancoPage() {
  const [tab, setTab] = useState<Tab>("visao")
  const [mesSel, setMesSel] = useState<string>(ULTIMO_MES)
  const [mesA, setMesA] = useState<string>(MESES_KEYS[Math.max(0, MESES_KEYS.length - 2)])
  const [mesB, setMesB] = useState<string>(ULTIMO_MES)
  const [deptQ, setDeptQ] = useState("")
  const [deptFundo, setDeptFundo] = useState("10")
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importStatus, setImportStatus] = useState<"idle"|"ok"|"erro">("idle")
  const [localMeses, setLocalMeses] = useState<Record<string, MesBalanco>>({})

  const allMeses = useMemo(() => ({ ...MESES_BALANCO, ...localMeses }), [localMeses])
  const keys = useMemo(() => Object.keys(allMeses).sort(), [allMeses])
  const data = allMeses[mesSel] as MesBalanco | undefined
  const mesAnt = useMemo(() => {
    const idx = keys.indexOf(mesSel)
    return idx > 0 ? allMeses[keys[idx - 1]] : undefined
  }, [keys, mesSel, allMeses])

  // ── KPIs para Visão Geral
  const kpis = useMemo(() => data ? computeKpis(data) : null, [data])

  // ── Departamentos filtrados
  const deptos = useMemo(() => {
    if (!data) return []
    return data.deptos
      .filter(d => {
        if (d.f !== deptFundo) return false
        if (!deptQ) return true
        const q = deptQ.toLowerCase()
        const resp = RESPONSAVEIS_BALANCO[`${d.f}:${d.c}`] ?? ""
        return d.n.toLowerCase().includes(q) || d.c.includes(q) || resp.toLowerCase().includes(q)
      })
  }, [data, deptFundo, deptQ])

  // ── Import Excel handler
  const handleImport = useCallback(async () => {
    if (!importFile) return
    setImportStatus("idle")
    try {
      const { read, utils } = await import("xlsx")
      const buf = await importFile.arrayBuffer()
      const wb = read(buf)
      // For now just validate that it's a valid Excel file
      if (wb.SheetNames.length === 0) throw new Error("Arquivo sem abas")
      setImportStatus("ok")
      alert(`Arquivo "${importFile.name}" lido com sucesso!\n\nPara importar dados completos, use o script importar.py e coloque o JSON em src/data/balanco/meses.ts`)
    } catch {
      setImportStatus("erro")
    }
  }, [importFile])

  const TAB_ITEMS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "visao",         label: "Visão Geral",    icon: BarChart3 },
    { id: "indices",       label: "Índices",         icon: CheckCircle2 },
    { id: "departamentos", label: "Departamentos",   icon: Building2 },
    { id: "comparativo",   label: "Comparativo",     icon: ArrowLeftRight },
    { id: "importar",      label: "Importar",        icon: FileUp },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Balanço</h1>
          <p className="text-sm mt-0.5" style={{ color: "#7F8C8D" }}>
            Associação Rio Sul · Entidade 3311
          </p>
        </div>
        <MesAnoSel keys={keys} value={mesSel} onChange={setMesSel} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "1px" }}>
        {TAB_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-all"
            style={tab === id
              ? { background: "#1E3A5F", color: "#1B98E0", borderBottom: "2px solid #1B98E0" }
              : { color: "#7F8C8D" }
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab: Visão Geral ────────────────────────────────────────────────── */}
      {tab === "visao" && (
        <VisaoGeral data={data} kpis={kpis} mesAnt={mesAnt} mesSel={mesSel} />
      )}

      {/* ── Tab: Índices ────────────────────────────────────────────────────── */}
      {tab === "indices" && (
        <IndicesTab data={data} mesSel={mesSel} />
      )}

      {/* ── Tab: Departamentos ──────────────────────────────────────────────── */}
      {tab === "departamentos" && (
        <DepartamentosTab
          deptos={deptos}
          deptQ={deptQ} setDeptQ={setDeptQ}
          deptFundo={deptFundo} setDeptFundo={setDeptFundo}
          mesSel={mesSel}
        />
      )}

      {/* ── Tab: Comparativo ────────────────────────────────────────────────── */}
      {tab === "comparativo" && (
        <ComparativoTab
          allMeses={allMeses} keys={keys}
          mesA={mesA} setMesA={setMesA}
          mesB={mesB} setMesB={setMesB}
        />
      )}

      {/* ── Tab: Importar ───────────────────────────────────────────────────── */}
      {tab === "importar" && (
        <ImportarTab
          importFile={importFile} setImportFile={setImportFile}
          importStatus={importStatus} onImport={handleImport}
        />
      )}
    </div>
  )
}

// ── Helpers de KPI ────────────────────────────────────────────────────────────

function computeKpis(data: MesBalanco) {
  const d = data.dre_mes
  const a = data.afe
  const m = data.m - 1
  return {
    recOp:    d.RECEITAS?.tot ?? null,
    despOp:   d.DESPESAS?.tot ?? null,
    resultado: d.RES_EX?.tot ?? null,
    dizimo:   d.DIZIMOS?.tot ?? null,
    pessoal:  d.A411?.tot ?? null,
    capOp:    a.v_co?.[m] ?? null,
    liqCorr:  a.liq_corr?.[m] ?? null,
    sust:     a.sust?.[m] ?? null,
    recOpPct: a.rec_op?.[m] ?? null,
  }
}

type KpisType = ReturnType<typeof computeKpis>

// ── Visão Geral ───────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, color = "#1B98E0", trendVal }: {
  label: string; value: string; sub?: string; color?: string; trendVal?: number | null
}) {
  const t = trend(trendVal)
  return (
    <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
      <CardContent className="pt-4 pb-4">
        <p className="text-xs font-medium mb-1" style={{ color: "#7F8C8D" }}>{label}</p>
        <p className="text-xl font-bold" style={{ color }}>{value}</p>
        {sub && <p className="text-xs mt-0.5" style={{ color: "#7F8C8D" }}>{sub}</p>}
        {trendVal != null && (
          <div className="flex items-center gap-1 mt-1">
            {t === "up" ? <TrendingUp className="w-3 h-3" style={{ color: "#2ECC71" }} />
            : t === "down" ? <TrendingDown className="w-3 h-3" style={{ color: "#E74C3C" }} />
            : <Minus className="w-3 h-3" style={{ color: "#7F8C8D" }} />}
            <span className="text-xs" style={{ color: t === "up" ? "#2ECC71" : t === "down" ? "#E74C3C" : "#7F8C8D" }}>
              {pct(trendVal)}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function VisaoGeral({ data, kpis, mesAnt, mesSel }: {
  data: MesBalanco | undefined
  kpis: KpisType | null
  mesAnt: MesBalanco | undefined
  mesSel: string
}) {
  if (!data || !kpis) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>

  const varRec = kpis.recOp && mesAnt?.dre_mes.RECEITAS?.tot
    ? ((kpis.recOp - mesAnt.dre_mes.RECEITAS.tot) / Math.abs(mesAnt.dre_mes.RECEITAS.tot)) * 100
    : null
  const varRes = kpis.resultado && mesAnt?.dre_mes.RES_EX?.tot
    ? ((kpis.resultado - mesAnt.dre_mes.RES_EX.tot) / Math.abs(mesAnt.dre_mes.RES_EX.tot)) * 100
    : null

  const dre = data.dre_mes
  const dreAcum = data.dre_acum

  const isFinal = !data.capa?.preliminar
  const totalFundo = data.deptos_totais

  return (
    <div className="space-y-5">
      {/* Badges de status */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge style={{ background: isFinal ? "#1E4D2B" : "#4D3A1E", color: isFinal ? "#2ECC71" : "#F39C12" }}>
          {isFinal ? "Balanço final" : "Preliminar"}
        </Badge>
        <Badge style={{ background: "#1E2D3D", color: "#7F8C8D" }}>{mesLabelFull(mesSel)}</Badge>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Receitas do mês" value={mi(kpis.recOp)} color="#2ECC71" trendVal={varRec} />
        <KpiCard label="Despesas do mês" value={mi(kpis.despOp)} color="#E74C3C" />
        <KpiCard label="Resultado do mês" value={mi(kpis.resultado)} color={kpis.resultado != null && kpis.resultado >= 0 ? "#2ECC71" : "#E74C3C"} trendVal={varRes} />
        <KpiCard label="Capital operativo" value={mi(kpis.capOp)} color="#1B98E0" sub={`Liq. corrente: ${pp(kpis.liqCorr)}`} />
      </div>

      {/* DRE do mês */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white">DRE — Mês</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <DreTable dre={dre} />
          </CardContent>
        </Card>
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white">DRE — Acumulado</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <DreTable dre={dreAcum} />
          </CardContent>
        </Card>
      </div>

      {/* Totais por fundo */}
      {totalFundo && Object.keys(totalFundo).length > 0 && (
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white">Resultado por Fundo</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Object.entries(totalFundo).map(([fundo, vals]) => {
                const FUNDO_NOME: Record<string,string> = { "10":"Fundo Operacional","25":"Fundo Imobilizado","69":"Fundo Publicações" }
                // vals: [rec, despFI, liq, orc, fi, saldo_mes, saldo_ini, saldo_fim]
                const saldo = vals[5] ?? null
                const saldoFim = vals[7] ?? null
                return (
                  <div key={fundo} className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.04)" }}>
                    <p className="text-xs font-medium mb-1" style={{ color: "#7F8C8D" }}>{FUNDO_NOME[fundo] ?? `Fundo ${fundo}`}</p>
                    <p className="text-base font-bold" style={{ color: saldo != null && saldo >= 0 ? "#2ECC71" : "#E74C3C" }}>
                      {mi(saldo)}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#7F8C8D" }}>Saldo fim: {mi(saldoFim)}</p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

type DreRecord = Record<string, DreItem>

const DRE_ORDEM = ["RECEITAS","DIZIMOS","A311","A312","A313","A318A","A318B","DESPESAS","A411","A412","A414","A419","RES_S","A319","RES_C","RES_EX"]
const DRE_INDENT = new Set(["DIZIMOS","A311","A312","A313","A318A","A318B","A411","A412","A414","A419","A319"])
const DRE_BOLD = new Set(["RECEITAS","DESPESAS","RES_S","RES_C","RES_EX"])

function DreTable({ dre }: { dre: DreRecord }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <th className="text-left pb-1.5 font-medium" style={{ color: "#7F8C8D" }}>Item</th>
          <th className="text-right pb-1.5 font-medium" style={{ color: "#7F8C8D" }}>Realizado</th>
          <th className="text-right pb-1.5 font-medium" style={{ color: "#7F8C8D" }}>Orçado</th>
          <th className="text-right pb-1.5 font-medium" style={{ color: "#7F8C8D" }}>Var%</th>
        </tr>
      </thead>
      <tbody>
        {DRE_ORDEM.filter(k => k in dre).map(k => {
          const row = dre[k]
          const bold = DRE_BOLD.has(k)
          const indent = DRE_INDENT.has(k)
          const nome = row.nome ?? k
          const varp = row.varp ?? (row.orc ? (row.tot - row.orc) / Math.abs(row.orc) * 100 : null)
          const isRes = k.startsWith("RES")
          const posColor = isRes ? (row.tot >= 0 ? "#2ECC71" : "#E74C3C") : "#E8F4F8"
          return (
            <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <td className={`py-1 ${indent ? "pl-4" : ""}`} style={{ color: bold ? "#E8F4F8" : "#AAB7B8", fontWeight: bold ? 600 : 400 }}>
                {nome}
              </td>
              <td className="text-right py-1 font-mono" style={{ color: posColor, fontWeight: bold ? 600 : 400 }}>
                {brl(row.tot)}
              </td>
              <td className="text-right py-1 font-mono" style={{ color: "#7F8C8D" }}>
                {brl(row.orc)}
              </td>
              <td className="text-right py-1 font-mono" style={{ color: varp != null && varp >= 0 ? "#2ECC71" : "#E74C3C" }}>
                {pct(varp)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

// ── Índices ────────────────────────────────────────────────────────────────────

function IndicesTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const m = data.m - 1
  const afe = data.afe
  const cats = [...new Set(IND_DEFS.map(d => d.cat))]

  return (
    <div className="space-y-4">
      <p className="text-xs" style={{ color: "#7F8C8D" }}>
        Indicadores de {mesLabelFull(mesSel)} (mês isolado). Verde = dentro do ideal · Amarelo = próximo · Vermelho = fora.
      </p>
      {cats.map(cat => (
        <Card key={cat} style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white">{CAT_LABEL[cat]}</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-1">
              {IND_DEFS.filter(d => d.cat === cat).map(def => {
                const v = afe[def.key]?.[m] ?? null
                const sem = semaforo(v != null && v !== 0 ? v : null, def)
                return (
                  <div key={def.key} className="flex items-center justify-between py-1.5 rounded-lg px-2 gap-2"
                    style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ background: SEM_COLOR[sem] }} />
                      <span className="text-xs truncate" style={{ color: "#E8F4F8" }}>{def.label}</span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-xs" style={{ color: "#7F8C8D" }}>Ideal: {def.ideal}</span>
                      <span className="text-xs font-mono font-semibold w-20 text-right"
                        style={{ color: SEM_COLOR[sem] }}>
                        {v != null && v !== 0 ? pp(v) + def.unit.replace("%","") : "—"}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ── Departamentos ─────────────────────────────────────────────────────────────

function DepartamentosTab({ deptos, deptQ, setDeptQ, deptFundo, setDeptFundo, mesSel }: {
  deptos: Depto[]
  deptQ: string; setDeptQ: (v: string) => void
  deptFundo: string; setDeptFundo: (v: string) => void
  mesSel: string
}) {
  const [sort, setSort] = useState<"def"|"saldo"|"orc"|"var">("def")
  const FUNDO_OPTS = [{ v:"10", l:"Fundo Operacional (10)" }, { v:"25", l:"Fundo Imobilizado (25)" }, { v:"69", l:"Fundo Publicações (69)" }]

  const sorted = useMemo(() => {
    const arr = [...deptos]
    if (sort === "saldo") arr.sort((a,b) => (b.v[5]??0) - (a.v[5]??0))
    else if (sort === "orc") arr.sort((a,b) => (b.v[3]??0) - (a.v[3]??0))
    else if (sort === "var") arr.sort((a,b) => {
      const va = (a.v[3]??0) !== 0 ? ((a.v[5]??0) + (a.v[3]??0)) / Math.abs(a.v[3]??1) : 0
      const vb = (b.v[3]??0) !== 0 ? ((b.v[5]??0) + (b.v[3]??0)) / Math.abs(b.v[3]??1) : 0
      return vb - va
    })
    return arr
  }, [deptos, sort])

  return (
    <div className="space-y-3">
      {/* Filtros */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "#7F8C8D" }} />
          <Input
            value={deptQ} onChange={e => setDeptQ(e.target.value)}
            placeholder="Buscar departamento ou responsável…"
            className="pl-8 h-8 text-xs w-64"
            style={{ background: "#1E3A5F", border: "none", color: "white" }}
          />
        </div>
        <select value={deptFundo} onChange={e => setDeptFundo(e.target.value)}
          className="text-xs rounded-lg px-3 h-8 border-0 outline-none"
          style={{ background: "#1E3A5F", color: "#1B98E0" }}>
          {FUNDO_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
        <select value={sort} onChange={e => setSort(e.target.value as typeof sort)}
          className="text-xs rounded-lg px-3 h-8 border-0 outline-none"
          style={{ background: "#1E3A5F", color: "#7F8C8D" }}>
          <option value="def">Ordem padrão</option>
          <option value="saldo">Por saldo do mês</option>
          <option value="orc">Por orçado</option>
          <option value="var">Por variação</option>
        </select>
        <span className="text-xs" style={{ color: "#7F8C8D" }}>{sorted.length} departamentos · {mesLabelFull(mesSel)}</span>
      </div>

      {/* Tabela */}
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  <th className="text-left px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Código</th>
                  <th className="text-left px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Departamento</th>
                  <th className="text-left px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Responsável</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Receita</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Despesa (FI)</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Líquido</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Orçado</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Saldo mês</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Saldo fim</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((d, i) => {
                  // v: [rec, despFI, liq, orc, fi, saldo_mes, saldo_ini, saldo_fim]
                  const [rec, despFI, liq, orc,, saldoMes,, saldoFim] = d.v
                  const resp = RESPONSAVEIS_BALANCO[`${d.f}:${d.c}`] ?? "—"
                  const varPct = orc !== 0 ? (saldoMes / Math.abs(orc)) * 100 : null
                  return (
                    <tr key={d.c + i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                      className="hover:bg-white hover:bg-opacity-5 transition-colors">
                      <td className="px-3 py-2 font-mono" style={{ color: "#7F8C8D" }}>{d.c}</td>
                      <td className="px-3 py-2 max-w-[200px]" style={{ color: "#E8F4F8" }}>{d.n}</td>
                      <td className="px-3 py-2" style={{ color: "#1B98E0" }}>{resp}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: "#2ECC71" }}>{brl(rec)}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: "#E74C3C" }}>{brl(despFI)}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: liq >= 0 ? "#2ECC71" : "#E74C3C" }}>{brl(liq)}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: "#7F8C8D" }}>{brl(orc)}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: saldoMes >= 0 ? "#2ECC71" : "#E74C3C" }}>{brl(saldoMes)}</td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: saldoFim >= 0 ? "#2ECC71" : "#E74C3C" }}>{brl(saldoFim)}</td>
                    </tr>
                  )
                })}
                {sorted.length === 0 && (
                  <tr><td colSpan={9} className="px-3 py-6 text-center text-xs" style={{ color: "#7F8C8D" }}>Nenhum departamento encontrado.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Comparativo ───────────────────────────────────────────────────────────────

function ComparativoTab({ allMeses, keys, mesA, setMesA, mesB, setMesB }: {
  allMeses: Record<string, MesBalanco>; keys: string[]
  mesA: string; setMesA: (v: string) => void
  mesB: string; setMesB: (v: string) => void
}) {
  const dA = allMeses[mesA]
  const dB = allMeses[mesB]

  const rows = useMemo(() => {
    return DRE_ORDEM.map(k => {
      const rA = dA?.dre_mes[k]
      const rB = dB?.dre_mes[k]
      const diff = rA && rB ? rB.tot - rA.tot : null
      const diffPct = rA && rB && rA.tot !== 0 ? (diff! / Math.abs(rA.tot)) * 100 : null
      return { k, nome: rB?.nome ?? rA?.nome ?? k, rA, rB, diff, diffPct }
    }).filter(r => r.rA || r.rB)
  }, [dA, dB])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: "#7F8C8D" }}>Mês A:</span>
          <MesAnoSel keys={keys} value={mesA} onChange={setMesA} />
        </div>
        <ArrowLeftRight className="w-4 h-4" style={{ color: "#7F8C8D" }} />
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: "#7F8C8D" }}>Mês B:</span>
          <MesAnoSel keys={keys} value={mesB} onChange={setMesB} />
        </div>
      </div>

      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  <th className="text-left px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Item</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#1B98E0" }}>{mesLabel(mesA)}</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#2ECC71" }}>{mesLabel(mesB)}</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Diferença</th>
                  <th className="text-right px-3 py-2.5 font-medium" style={{ color: "#7F8C8D" }}>Var%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ k, nome, rA, rB, diff, diffPct }) => {
                  const bold = DRE_BOLD.has(k)
                  const indent = DRE_INDENT.has(k)
                  const isRes = k.startsWith("RES")
                  return (
                    <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <td className={`px-3 py-1.5 ${indent ? "pl-6" : ""}`}
                        style={{ color: bold ? "#E8F4F8" : "#AAB7B8", fontWeight: bold ? 600 : 400 }}>
                        {nome}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono" style={{ color: isRes ? (rA && rA.tot >= 0 ? "#2ECC71" : "#E74C3C") : "#E8F4F8" }}>
                        {rA ? brl(rA.tot) : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono" style={{ color: isRes ? (rB && rB.tot >= 0 ? "#2ECC71" : "#E74C3C") : "#E8F4F8" }}>
                        {rB ? brl(rB.tot) : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono" style={{ color: diff != null && diff >= 0 ? "#2ECC71" : "#E74C3C" }}>
                        {diff != null ? brl(diff) : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono" style={{ color: diffPct != null && diffPct >= 0 ? "#2ECC71" : "#E74C3C" }}>
                        {pct(diffPct)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Importar ──────────────────────────────────────────────────────────────────

function ImportarTab({ importFile, setImportFile, importStatus, onImport }: {
  importFile: File | null; setImportFile: (f: File | null) => void
  importStatus: "idle"|"ok"|"erro"; onImport: () => void
}) {
  return (
    <div className="max-w-xl space-y-5">
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pt-4 pb-2 px-4">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Upload className="w-4 h-4" style={{ color: "#1B98E0" }} />
            Importar Balanço Excel
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          <p className="text-xs" style={{ color: "#7F8C8D" }}>
            Aceita os formatos <strong style={{ color: "#E8F4F8" }}>AASI BAL</strong> e <strong style={{ color: "#E8F4F8" }}>RAD por Fundos</strong> para a entidade 3311.
          </p>
          <div
            className="rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors"
            style={{ borderColor: importFile ? "#2ECC71" : "rgba(255,255,255,0.15)" }}
            onClick={() => document.getElementById("bal-file-input")?.click()}
          >
            <input
              id="bal-file-input" type="file" className="hidden"
              accept=".xlsx,.xls"
              onChange={e => setImportFile(e.target.files?.[0] ?? null)}
            />
            {importFile ? (
              <p className="text-sm font-medium" style={{ color: "#2ECC71" }}>{importFile.name}</p>
            ) : (
              <p className="text-sm" style={{ color: "#7F8C8D" }}>Clique para selecionar um arquivo .xlsx</p>
            )}
          </div>
          {importFile && (
            <Button onClick={onImport} size="sm" style={{ background: "#1B98E0", color: "white" }}>
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Verificar arquivo
            </Button>
          )}
          {importStatus === "ok" && (
            <div className="flex items-center gap-2 text-xs" style={{ color: "#2ECC71" }}>
              <CheckCircle2 className="w-4 h-4" /> Arquivo válido
            </div>
          )}
          {importStatus === "erro" && (
            <div className="flex items-center gap-2 text-xs" style={{ color: "#E74C3C" }}>
              <AlertCircle className="w-4 h-4" /> Erro ao ler arquivo. Verifique se é um balanço AASI BAL ou RAD por Fundos.
            </div>
          )}
        </CardContent>
      </Card>

      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pt-4 pb-2 px-4">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Info className="w-4 h-4" style={{ color: "#F39C12" }} />
            Como adicionar um novo mês permanentemente
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          <ol className="text-xs space-y-1.5 list-decimal list-inside" style={{ color: "#AAB7B8" }}>
            <li>Coloque o arquivo Excel na pasta <code style={{ color:"#1B98E0" }}>Balanços/Balanços AAAA/MM-AAAA/</code></li>
            <li>Execute <code style={{ color:"#1B98E0" }}>python3 sistema/ferramentas/importar.py</code></li>
            <li>Envie o JSON gerado em <code style={{ color:"#1B98E0" }}>sistema/dados/meses/AAAA-MM.json</code> para o Jefferson</li>
            <li>Jefferson adiciona ao projeto e faz o deploy</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}


