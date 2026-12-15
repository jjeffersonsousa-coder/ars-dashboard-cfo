"use client"

import { useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  TrendingUp, TrendingDown, Minus, Upload, ChevronDown, ChevronUp,
  Search, AlertCircle, CheckCircle2, Info, BarChart3, Building2,
  ArrowLeftRight, FileUp, RefreshCw, Users, ClipboardList,
} from "lucide-react"
import {
  MESES_BALANCO, MESES_KEYS, ULTIMO_MES, type MesBalanco, type Depto, type DreItem,
} from "@/data/balanco/meses"
import { MESES_BALANCO_3313, MESES_KEYS_3313, ULTIMO_MES_3313 } from "@/data/balanco/meses_3313"
import { MESES_BALANCO_3321, MESES_KEYS_3321, ULTIMO_MES_3321 } from "@/data/balanco/meses_3321"
import { MESES_BALANCO_3393, MESES_KEYS_3393, ULTIMO_MES_3393 } from "@/data/balanco/meses_3393"

const ENTIDADES = [
  { id: "3311", nome: "Associação Rio Sul – Religiosa",  meses: MESES_BALANCO as Record<string, MesBalanco>, keys: MESES_KEYS, ultimo: ULTIMO_MES },
  { id: "3313", nome: "Associação Rio Sul – Lola",       meses: MESES_BALANCO_3313 as Record<string, MesBalanco>, keys: MESES_KEYS_3313, ultimo: ULTIMO_MES_3313 },
  { id: "3321", nome: "Associação Rio Sul – Educação",   meses: MESES_BALANCO_3321 as Record<string, MesBalanco>, keys: MESES_KEYS_3321, ultimo: ULTIMO_MES_3321 },
  { id: "3393", nome: "Associação Rio Sul – Igrejas",    meses: MESES_BALANCO_3393 as Record<string, MesBalanco>, keys: MESES_KEYS_3393, ultimo: ULTIMO_MES_3393 },
]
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

// ── Fundos disponíveis nos dados ─────────────────────────────────────────────

const FUNDO_NOME: Record<string, string> = { "10": "Fundo Operacional", "25": "Ativo Permanente", "69": "Publicações" }
const FUNDO_COR: Record<string, string>  = { "10": "#F2C14A", "25": "#8FB2F5", "69": "#5BD39A" }

function getFundos(data: MesBalanco | undefined): string[] {
  if (!data) return []
  return [...new Set(data.deptos.map(d => d.f))].sort()
}

// ── Sub-sidebar do Balanço ────────────────────────────────────────────────────

type Tab =
  | "visao" | "orc_real"
  | "departamentos" | "indices"
  | "receitas" | "despesas"
  | "bp" | "cap_op"
  | `fundo:${string}`
  | "comparativo" | "importar"
  | "responsaveis" | "conferencia"

type SideSection = { label: string; items: { id: Tab; label: string; icon?: React.ElementType }[] }

function useNavItems(data: MesBalanco | undefined) {
  const fundos = getFundos(data)
  const sections: SideSection[] = [
    { label: "GERAL", items: [
      { id: "visao",    label: "Visão geral",        icon: BarChart3 },
      { id: "orc_real", label: "Orçado × Realizado", icon: ArrowLeftRight },
    ]},
    { label: "ANÁLISES", items: [
      { id: "departamentos", label: "Departamentos",    icon: Building2 },
      { id: "responsaveis",  label: "Responsáveis",     icon: Users },
      { id: "indices",       label: "Índices e valores", icon: CheckCircle2 },
    ]},
    { label: "RESULTADO", items: [
      { id: "receitas", label: "Receitas", icon: TrendingUp },
      { id: "despesas", label: "Despesas", icon: TrendingDown },
    ]},
    { label: "PATRIMÔNIO", items: [
      { id: "bp",     label: "Balanço patrimonial", icon: Building2 },
      { id: "cap_op", label: "Capital operativo",   icon: RefreshCw },
    ]},
  ]
  const fundoItems: { id: Tab; label: string; cor: string }[] = fundos.map(f => ({
    id: `fundo:${f}` as Tab,
    label: FUNDO_NOME[f] ?? `Fundo ${f}`,
    cor: FUNDO_COR[f] ?? "#7F8C8D",
  }))
  const extra: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "comparativo", label: "Comparativo", icon: ArrowLeftRight },
    { id: "conferencia", label: "Conferência", icon: ClipboardList },
    { id: "importar",    label: "Importar",    icon: FileUp },
  ]
  return { sections, fundoItems, extra }
}

// ── Sub-sidebar vertical (desktop ≥ md) ───────────────────────────────────────

function BalancoSidebar({ tab, setTab, data }: { tab: Tab; setTab: (t: Tab) => void; data: MesBalanco | undefined }) {
  const { sections, fundoItems, extra } = useNavItems(data)
  const SB = "#1B2B4B"
  const activeStyle = { background: "#FBF9F4", color: "#14264A", fontWeight: 600 as const }
  const inactiveStyle = { color: "#E6ECF7" }
  const btnBase: React.CSSProperties = {
    width: "100%", display: "flex", alignItems: "center", gap: 10,
    padding: "10px 14px", borderRadius: 999, border: "none", cursor: "pointer",
    fontSize: 14, background: "transparent", textAlign: "left",
  }

  return (
    <nav style={{ background: SB, borderRadius: 16, width: 220, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
      {sections.map(sec => (
        <div key={sec.label}>
          <span style={{ display: "block", fontSize: 11, letterSpacing: ".08em", color: "#9FB0D3", padding: "8px 14px 4px" }}>{sec.label}</span>
          {sec.items.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} style={{ ...btnBase, ...(tab === id ? activeStyle : inactiveStyle) }}>
              {Icon && <Icon style={{ width: 16, height: 16, flexShrink: 0 }} />}
              {label}
            </button>
          ))}
        </div>
      ))}

      {fundoItems.length > 0 && (
        <div>
          <span style={{ display: "block", fontSize: 11, letterSpacing: ".08em", color: "#9FB0D3", padding: "12px 14px 4px" }}>FUNDOS</span>
          {fundoItems.map(({ id, label, cor }) => (
            <button key={id} onClick={() => setTab(id)} style={{ ...btnBase, padding: "9px 14px", fontSize: 13, ...(tab === id ? activeStyle : inactiveStyle) }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: cor, flexShrink: 0 }} />
              {label}
            </button>
          ))}
        </div>
      )}

      <div style={{ marginTop: "auto", paddingTop: 8 }}>
        {extra.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} style={{ ...btnBase, ...(tab === id ? activeStyle : inactiveStyle) }}>
            <Icon style={{ width: 16, height: 16, flexShrink: 0 }} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}

// ── Nav horizontal scrollável (mobile < md) ───────────────────────────────────

function BalancoMobileNav({ tab, setTab, data }: { tab: Tab; setTab: (t: Tab) => void; data: MesBalanco | undefined }) {
  const { sections, fundoItems, extra } = useNavItems(data)
  const allItems = [
    ...sections.flatMap(s => s.items),
    ...fundoItems.map(f => ({ id: f.id, label: f.label })),
    ...extra,
  ]
  const activeStyle: React.CSSProperties = { background: "#FBF9F4", color: "#14264A", fontWeight: 600 }
  const inactiveStyle: React.CSSProperties = { background: "#1B2B4B", color: "#E6ECF7" }

  return (
    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" as unknown as undefined }}>
      <div style={{ display: "flex", gap: 8, padding: "4px 0 8px", width: "max-content" }}>
        {allItems.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "8px 14px", borderRadius: 999, border: "none", cursor: "pointer",
              fontSize: 13, whiteSpace: "nowrap",
              ...(tab === id ? activeStyle : inactiveStyle),
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function BalancoPage() {
  const [tab, setTab] = useState<Tab>("visao")
  const [entidade, setEntidade] = useState("3311")
  const entDef = ENTIDADES.find(e => e.id === entidade) ?? ENTIDADES[0]
  const [mesSel, setMesSel] = useState<string>(entDef.ultimo)
  const [mesA, setMesA] = useState<string>(entDef.keys[Math.max(0, entDef.keys.length - 2)])
  const [mesB, setMesB] = useState<string>(entDef.ultimo)
  const [deptQ, setDeptQ] = useState("")
  const [deptFundo, setDeptFundo] = useState("10")
  const [deptResp, setDeptResp] = useState("")
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importStatus, setImportStatus] = useState<"idle"|"ok"|"erro">("idle")
  const [localMeses, setLocalMeses] = useState<Record<string, MesBalanco>>({})

  const allMeses = useMemo(() => ({ ...entDef.meses, ...localMeses }), [entDef, localMeses])
  const keys = useMemo(() => Object.keys(allMeses).sort(), [allMeses])
  const data = allMeses[mesSel] as MesBalanco | undefined
  const mesAnt = useMemo(() => {
    const idx = keys.indexOf(mesSel)
    return idx > 0 ? allMeses[keys[idx - 1]] : undefined
  }, [keys, mesSel, allMeses])

  const kpis = useMemo(() => data ? computeKpis(data) : null, [data])

  const deptos = useMemo(() => {
    if (!data) return []
    return data.deptos
      .filter(d => {
        if (d.f !== deptFundo) return false
        const resp = RESPONSAVEIS_BALANCO[`${d.f}:${d.c}`] ?? ""
        if (deptResp && resp !== deptResp) return false
        if (!deptQ) return true
        const q = deptQ.toLowerCase()
        return d.n.toLowerCase().includes(q) || d.c.includes(q) || resp.toLowerCase().includes(q)
      })
  }, [data, deptFundo, deptQ, deptResp])

  const handleImport = useCallback(async () => {
    if (!importFile) return
    setImportStatus("idle")
    try {
      const { read } = await import("xlsx")
      const buf = await importFile.arrayBuffer()
      const wb = read(buf)
      if (wb.SheetNames.length === 0) throw new Error("Arquivo sem abas")
      setImportStatus("ok")
      alert(`Arquivo "${importFile.name}" lido com sucesso!\n\nPara importar dados completos, use o script importar.py e coloque o JSON em src/data/balanco/meses.ts`)
    } catch {
      setImportStatus("erro")
    }
  }, [importFile])

  // fundo selecionado quando tab === "fundo:XX"
  const fundoTab = tab.startsWith("fundo:") ? tab.slice(6) : null

  return (
    <div>
      {/* Header fixo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Balanço</h1>
          <p className="text-sm mt-0.5" style={{ color: "#7F8C8D" }}>{entDef.nome} · Entidade {entidade}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor de entidade */}
          <select
            value={entidade}
            onChange={e => {
              const newEnt = ENTIDADES.find(x => x.id === e.target.value)!
              setEntidade(e.target.value)
              setMesSel(newEnt.ultimo)
              setMesA(newEnt.keys[Math.max(0, newEnt.keys.length - 2)])
              setMesB(newEnt.ultimo)
            }}
            style={{ fontSize: 12, background: "#1B2B4B", color: "#E8F4F8", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "6px 10px", cursor: "pointer" }}
          >
            {ENTIDADES.map(e => <option key={e.id} value={e.id}>{e.id} – {e.nome.split('–')[1]?.trim()}</option>)}
          </select>
          <MesAnoSel keys={keys} value={mesSel} onChange={setMesSel} />
        </div>
      </div>

      {/* Nav mobile (< md) */}
      <div className="md:hidden mb-4">
        <BalancoMobileNav tab={tab} setTab={setTab} data={data} />
      </div>

      {/* Layout desktop: sub-sidebar + conteúdo */}
      <div className="flex gap-5 items-start">
        {/* Sub-sidebar (oculto no mobile) */}
        <div className="hidden md:block" style={{ position: "sticky", top: 16, flexShrink: 0 }}>
          <BalancoSidebar tab={tab} setTab={setTab} data={data} />
        </div>

        {/* Área de conteúdo */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {tab === "visao" && (
            <VisaoGeral data={data} kpis={kpis} mesAnt={mesAnt} mesSel={mesSel} allMeses={allMeses} />
          )}
          {tab === "orc_real" && (
            <OrcRealTab data={data} mesSel={mesSel} />
          )}
          {tab === "indices" && (
            <IndicesTab data={data} mesSel={mesSel} />
          )}
          {tab === "departamentos" && (
            <DepartamentosTab
              deptos={deptos}
              deptQ={deptQ} setDeptQ={setDeptQ}
              deptFundo={deptFundo} setDeptFundo={setDeptFundo}
              deptResp={deptResp} setDeptResp={setDeptResp}
              mesSel={mesSel}
              allDeptos={data?.deptos ?? []}
            />
          )}
          {tab === "receitas" && (
            <DreSecaoTab data={data} secao="receitas" mesSel={mesSel} />
          )}
          {tab === "despesas" && (
            <DreSecaoTab data={data} secao="despesas" mesSel={mesSel} />
          )}
          {tab === "bp" && (
            <BpTab data={data} mesSel={mesSel} />
          )}
          {tab === "cap_op" && (
            <CapOpTab data={data} mesSel={mesSel} />
          )}
          {fundoTab && (
            <FundoTab data={data} fundo={fundoTab} mesSel={mesSel} />
          )}
          {tab === "comparativo" && (
            <ComparativoTab
              allMeses={allMeses} keys={keys}
              mesA={mesA} setMesA={setMesA}
              mesB={mesB} setMesB={setMesB}
            />
          )}
          {tab === "responsaveis" && (
            <ResponsaveisTab data={data} mesSel={mesSel} />
          )}
          {tab === "conferencia" && (
            <ConferenciaTab allMeses={allMeses} keys={keys} />
          )}
          {tab === "importar" && (
            <ImportarTab
              importFile={importFile} setImportFile={setImportFile}
              importStatus={importStatus} onImport={handleImport}
            />
          )}
        </div>
      </div>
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

// ── SVG: anel (donut ring) ─────────────────────────────────────────────────────

function AnelSVG({ value, max, ok, label, valTxt, ideal, size = 84 }: {
  value: number | null; max: number; ok: boolean | null
  label: string; valTxt: string; ideal: string; size?: number
}) {
  const r = size / 2 - 8
  const circ = 2 * Math.PI * r
  const f = value == null ? 0 : Math.max(0, Math.min(value / max, 1))
  const col = ok == null ? "#7F8C8D" : ok ? "#2ECC71" : "#E74C3C"
  const dash = (f * circ).toFixed(1)
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={7} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ.toFixed(1)}`}
          transform={`rotate(-90 ${size/2} ${size/2})`}
        />
        <text x={size/2} y={size/2 + 5} textAnchor="middle"
          fontFamily="Poppins,sans-serif" fontSize={13} fontWeight={700} fill="#fff">
          {valTxt}
        </text>
      </svg>
      <span style={{ fontSize: 11, fontWeight: 600, color: "#E8F4F8", maxWidth: size + 10 }}>{label}</span>
      <span style={{ fontSize: 10, color: "#7F8C8D" }}>Ideal {ideal}</span>
    </div>
  )
}

// ── SVG: gauge semicircular ───────────────────────────────────────────────────

function GaugeSVG({ pct: pctVal, ok }: { pct: number | null; ok: boolean }) {
  const f = Math.min((pctVal ?? 0) / 150, 1)
  const col = ok ? "#2ECC71" : "#E74C3C"
  return (
    <svg viewBox="0 0 240 140" width="100%" style={{ maxWidth: 220 }}>
      <path d="M24 124 A96 96 0 0 1 216 124" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={18} strokeLinecap="round" />
      <path d="M24 124 A96 96 0 0 1 216 124" fill="none" stroke={col} strokeWidth={18}
        strokeLinecap="round" strokeDasharray={`${(f * 301.6).toFixed(1)} 302`} />
      <text x={120} y={100} textAnchor="middle" fontFamily="Poppins,sans-serif" fontSize={30} fontWeight={700} fill="#fff">
        {pctVal == null ? "—" : pctVal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%"}
      </text>
      <text x={120} y={122} textAnchor="middle" fontSize={11} fill="#7F8C8D">do mínimo · ideal &gt; 100%</text>
    </svg>
  )
}

// ── SVG: sparkline simples ────────────────────────────────────────────────────

function Sparkline({ series, threshold, goodWhenAbove, currentIdx, w = 120, h = 32 }: {
  series: (number | null)[]; threshold?: number; goodWhenAbove?: boolean
  currentIdx: number; w?: number; h?: number
}) {
  const vals = series.filter((v): v is number => v != null)
  if (vals.length < 2) return null
  const all = threshold != null ? [...vals, threshold] : vals
  let lo = Math.min(...all), hi = Math.max(...all)
  if (hi === lo) { hi += 1; lo -= 1 }
  const pad = 4
  const ys = (v: number) => (pad + (1 - (v - lo) / (hi - lo)) * (h - pad * 2)).toFixed(1)
  const step = (w - pad * 2) / Math.max(series.length - 1, 1)
  const pts = series.map((v, i) => v == null ? null : `${(pad + i * step).toFixed(1)},${ys(v)}`).filter(Boolean).join(" ")
  const curV = series[currentIdx]
  const ok = curV == null ? null : threshold == null ? null : goodWhenAbove ? curV >= threshold : curV <= threshold
  const lineCol = ok == null ? "#7F8C8D" : ok ? "#2ECC71" : "#E74C3C"
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ overflow: "visible" }}>
      {threshold != null && (
        <line x1={pad} x2={w - pad} y1={ys(threshold)} y2={ys(threshold)}
          stroke="#7F8C8D" strokeWidth={1} strokeDasharray="3 3" />
      )}
      <polyline points={pts} fill="none" stroke={lineCol} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {curV != null && (
        <circle cx={(pad + currentIdx * step).toFixed(1)} cy={ys(curV)} r={3.5} fill={lineCol} />
      )}
    </svg>
  )
}

// ── Gráfico mensal de barras ───────────────────────────────────────────────────

function GraficoMensal({ allMeses, ano, mesAtual }: {
  allMeses: Record<string, MesBalanco>; ano: number; mesAtual: number
}) {
  const meses = Array.from({ length: 12 }, (_, i) => i + 1)
  const get = (m: number) => allMeses[`${ano}-${String(m).padStart(2, "0")}`]
  const rec = meses.map(m => get(m)?.dre_mes.RECEITAS?.tot ?? null)
  const desp = meses.map(m => get(m)?.dre_mes.DESPESAS?.tot ?? null)
  const res = meses.map(m => {
    const d = get(m)
    if (!d) return null
    return (d.dre_mes.RES_EX?.tot ?? d.dre_mes.RES_C?.tot ?? null)
  })
  const all = [...rec, ...desp].filter((v): v is number => v != null)
  const mx = Math.max(1, ...all)
  const W = 100 / 12
  const barH = (v: number | null) => v == null ? 0 : Math.round((v / mx) * 100)

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 120, paddingBottom: 24, position: "relative" }}>
      {meses.map(m => {
        const isActive = m === mesAtual
        const r = rec[m - 1]; const d = desp[m - 1]; const rs = res[m - 1]
        return (
          <div key={m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", opacity: isActive ? 1 : 0.5 }}>
            <span style={{ fontSize: 9, color: rs == null ? "#555" : rs >= 0 ? "#2ECC71" : "#E74C3C", marginBottom: 2, fontWeight: isActive ? 700 : 400 }}>
              {rs == null ? "" : rs >= 0 ? `+${Math.round(Math.abs(rs)/1000)}k` : `-${Math.round(Math.abs(rs)/1000)}k`}
            </span>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 1, height: 80 }}>
              <div title={`Receitas ${mi(r)}`} style={{ width: 6, background: "#2ECC71", height: barH(r), borderRadius: "2px 2px 0 0", minHeight: r ? 2 : 0 }} />
              <div title={`Despesas ${mi(d)}`} style={{ width: 6, background: "#E74C3C", height: barH(d), borderRadius: "2px 2px 0 0", minHeight: d ? 2 : 0 }} />
            </div>
            <span style={{ fontSize: 9, color: isActive ? "#fff" : "#7F8C8D", marginTop: 2, fontWeight: isActive ? 700 : 400 }}>
              {MESES_LABEL[m - 1]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Alertas automáticos ───────────────────────────────────────────────────────

function AlertasCard({ data }: { data: MesBalanco }) {
  const m = data.m - 1
  const a = data.dre_acum
  const afe = data.afe
  type Alerta = { nivel: 0 | 1 | 2; titulo: string; detalhe: string }
  const alertas: Alerta[] = []

  if (a.A311 && a.A311.varp != null && a.A311.varp < -5)
    alertas.push({ nivel: 0, titulo: `Dízimo líquido ${Math.abs(a.A311.varp).toFixed(2)}% abaixo do orçado`, detalhe: `${mi(a.A311.tot)} realizados × ${mi(a.A311.orc)} orçados` })

  for (const key of ["co_pct", "ald_pct", "sust", "liq_corr", "liq_geral"] as const) {
    const def = IND_DEFS.find(d => d.key === key)
    if (!def) continue
    const v = afe[key]?.[m] ?? null
    if (v != null && semaforo(v, def) === "vermelho")
      alertas.push({ nivel: 0, titulo: `${def.label}: ${v.toFixed(2)}${def.unit}`, detalhe: `Fora do ideal (${def.ideal})` })
  }

  for (const [k, n] of [["A411","Pessoal"],["A412","Administrativas e gerais"],["A414","Assistência e eventos"]] as const) {
    const x = a[k]
    if (x && x.orc && x.tot > x.orc * 1.001)
      alertas.push({ nivel: 1, titulo: `${n} acima do orçado (${x.varp != null ? x.varp.toFixed(2) : "?"}%)`, detalhe: `${mi(x.tot)} × ${mi(x.orc)} orçados` })
  }

  if (data.capa?.preliminar)
    alertas.push({ nivel: 2, titulo: "Relatório preliminar", detalhe: "Mês contábil ainda não encerrado" })
  ;(data.avisos ?? []).forEach(t => alertas.push({ nivel: 2, titulo: "Aviso de importação", detalhe: t }))

  alertas.sort((a, b) => a.nivel - b.nivel)
  const COR = ["#E74C3C", "#F39C12", "#7F8C8D"] as const

  return (
    <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
          <AlertCircle className="w-4 h-4" style={{ color: "#F39C12" }} />
          Alertas
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {alertas.length === 0 ? (
          <p className="text-xs" style={{ color: "#2ECC71" }}>Nenhum alerta.</p>
        ) : (
          <div className="space-y-2">
            {alertas.map((al, i) => (
              <div key={i} className="flex gap-2 items-start">
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: COR[al.nivel], flexShrink: 0, marginTop: 3 }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: "#E8F4F8" }}>{al.titulo}</p>
                  <p className="text-xs" style={{ color: "#7F8C8D" }}>{al.detalhe}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function VisaoGeral({ data, kpis, mesAnt, mesSel, allMeses }: {
  data: MesBalanco | undefined
  kpis: KpisType | null
  mesAnt: MesBalanco | undefined
  mesSel: string
  allMeses: Record<string, MesBalanco>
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
  const afe = data.afe
  const m = data.m - 1
  const ano = data.ano

  const isFinal = !data.capa?.preliminar

  // capital operativo
  const coPct = afe.co_pct?.[m] ?? null
  const coMeses = afe.co_meses?.[m] ?? null
  const coVal = afe.v_co?.[m] ?? null
  const aldDias = afe.ald_dias?.[m] ?? null
  const dispVal = afe.v_disp?.[m] ?? null
  const liqCorr = afe.liq_corr?.[m] ?? null
  const okCo = coPct != null && coPct >= 100

  // anéis
  type Ring = { key: keyof typeof afe; max: number; label: string; unit: string; ideal: string }
  const rings: Ring[] = [
    { key: "liq_corr", max: 3.5, label: "Liq. corrente", unit: "", ideal: "> 2,00" },
    { key: "liq_geral", max: 3.5, label: "Liq. geral", unit: "", ideal: "> 1,50" },
    { key: "pessoal", max: 100, label: "Pessoal", unit: "%", ideal: "≤ 64%" },
    { key: "ald_dias", max: 180, label: "Ativo líquido", unit: " dias", ideal: "> 90 dias" },
    { key: "sust", max: 120, label: "Sustentação", unit: "%", ideal: "> 100%" },
    { key: "co_pct", max: 150, label: "Cap. operativo", unit: "%", ideal: "> 100%" },
  ]

  // mini-cards hero
  const dizimoAcum = dreAcum.A311?.tot ?? null
  const recFinAcum = dreAcum.A318A?.tot ?? null
  const subvLiqAcum = dreAcum.A319?.tot ?? null
  const recAcum = dreAcum.RECEITAS
  const recExPct = recAcum && recAcum.orc ? (recAcum.tot / recAcum.orc) * 100 : null
  const resAcum = dreAcum.RES_EX ?? dreAcum.RES_C ?? null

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
        <KpiCard label="Capital operativo" value={mi(kpis.capOp)} color="#1B98E0" sub={`Liq. corrente: ${pp(liqCorr)}`} />
      </div>

      {/* Hero acumulado + barra de progresso */}
      {resAcum && (
        <Card style={{ background: "#1B2B4B", border: "1px solid rgba(255,255,255,0.1)" }}>
          <CardContent className="px-5 py-4 space-y-3">
            <div className="flex flex-wrap justify-between gap-3 items-start">
              <div>
                <p className="text-xs" style={{ color: "#9FB0D3" }}>Resultado acumulado jan–{MESES_LABEL[m]}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: resAcum.tot >= 0 ? "#2ECC71" : "#E74C3C" }}>
                  {brl(resAcum.tot)}
                </p>
                <p className="text-sm mt-1" style={{ color: "#9FB0D3" }}>
                  Orçado: {brl(resAcum.orc)}
                </p>
              </div>
              <span className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: (resAcum.var ?? 0) >= 0 ? "rgba(46,204,113,0.15)" : "rgba(231,76,60,0.15)", color: (resAcum.var ?? 0) >= 0 ? "#2ECC71" : "#E74C3C" }}>
                {mi(Math.abs(resAcum.var ?? 0))} {(resAcum.var ?? 0) >= 0 ? "acima" : "abaixo"} do orçado
              </span>
            </div>
            {/* barra receitas vs orçado */}
            {recExPct != null && (
              <div className="space-y-1">
                <div style={{ position: "relative", height: 10, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.min(recExPct, 100).toFixed(1)}%`, background: "linear-gradient(90deg,#4F7BDB,#8FB2F5)", borderRadius: 999 }} />
                </div>
                <div className="flex justify-between text-xs" style={{ color: "#9FB0D3" }}>
                  <span>Receitas: {recExPct.toFixed(1)}% do orçado</span>
                  <span>meta = 100%</span>
                </div>
              </div>
            )}
            {/* mini-cards */}
            <div className="grid grid-cols-3 gap-3 mt-1">
              {[
                { label: "Dízimo líquido", v: dizimoAcum, dre: dreAcum.A311 },
                { label: "Receitas financeiras", v: recFinAcum, dre: dreAcum.A318A },
                { label: "Subvenções líquidas", v: subvLiqAcum, dre: dreAcum.A319 },
              ].map(({ label, v, dre: dr }) => (
                <div key={label} className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <p className="text-xs" style={{ color: "#9FB0D3" }}>{label}</p>
                  <p className="text-base font-bold text-white mt-0.5">{mi(v)}</p>
                  {dr?.varp != null && (
                    <p className="text-xs mt-0.5" style={{ color: dr.varp >= 0 ? "#2ECC71" : "#E74C3C" }}>
                      {pct(dr.varp)} vs orçado
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gráfico mensal + Capital operativo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-3">
              Evolução mensal {ano}
              <span className="flex items-center gap-2 text-xs font-normal" style={{ color: "#7F8C8D" }}>
                <span className="inline-block w-3 h-2 rounded-sm" style={{ background: "#2ECC71" }} /> Receitas
                <span className="inline-block w-3 h-2 rounded-sm" style={{ background: "#E74C3C" }} /> Despesas
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <GraficoMensal allMeses={allMeses} ano={ano} mesAtual={data.m} />
          </CardContent>
        </Card>

        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-white">Capital operativo</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 flex flex-col items-center gap-3">
            <GaugeSVG pct={coPct} ok={okCo} />
            <div className="grid grid-cols-2 gap-2 w-full text-xs">
              {[
                { l: "Capital operativo", v: mi(coVal) },
                { l: "Cobertura", v: coMeses != null ? `${coMeses.toFixed(2)} meses` : "—" },
                { l: "Ativo líquido", v: aldDias != null ? `${aldDias.toFixed(0)} dias` : "—" },
                { l: "Disponível", v: mi(dispVal) },
              ].map(({ l, v }) => (
                <div key={l} className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.04)" }}>
                  <p style={{ color: "#7F8C8D" }}>{l}</p>
                  <p className="font-semibold mt-0.5" style={{ color: "#E8F4F8" }}>{v}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Anéis de índices */}
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-white">Índices de {MESES_FULL[m]}</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4 justify-items-center">
            {rings.map(({ key, max, label, unit, ideal }) => {
              const v = afe[key]?.[m] ?? null
              const def = IND_DEFS.find(d => d.key === key)
              const ok = v != null && def ? semaforo(v, def) === "verde" : null
              const valTxt = v == null ? "—" : v.toFixed(unit === " dias" ? 0 : 2) + unit
              return <AnelSVG key={key} value={v} max={max} ok={ok} label={label} valTxt={valTxt} ideal={ideal} />
            })}
          </div>
        </CardContent>
      </Card>

      {/* Alertas */}
      <AlertasCard data={data} />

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

function fmtI(def: IndDef, v: number | null): string {
  if (v == null) return "—"
  if (def.unit === "%") return pp(v)
  if (def.unit === " dias") return v.toFixed(0) + " dias"
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + def.unit
}

function BarrasInd({ series, m, def }: { series: (number | null)[]; m: number; def: IndDef }) {
  const vals = series.map((v, i) => ({ v, i })).filter(x => x.v != null)
  if (!vals.length) return null
  const amax = Math.max(...vals.map(x => Math.abs(x.v!)), def.threshold ? Math.abs(def.threshold) : 0) || 1
  const H = 46
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, position: "relative", paddingTop: 10 }}>
      {/* threshold line */}
      {def.threshold != null && (
        <div style={{
          position: "absolute", left: 0, right: 0,
          bottom: 20 + Math.round(Math.abs(def.threshold) / amax * H),
          borderTop: "1px dashed rgba(255,255,255,0.3)",
          pointerEvents: "none"
        }} />
      )}
      {series.map((v, i) => {
        if (v == null) return null
        const sem = semaforo(v, def)
        const col = SEM_COLOR[sem]
        const h = Math.max(3, Math.round(Math.abs(v) / amax * H))
        const isLast = i === m
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 9, fontWeight: isLast ? 700 : 500, color: sem === "vermelho" ? "#E74C3C" : "#C9D4EC", whiteSpace: "nowrap", marginBottom: 2 }}>
              {Math.abs(v) >= 100 ? Math.round(v) : v.toFixed(1)}
            </span>
            <div style={{ width: "100%", height: h, background: col, opacity: isLast ? 1 : 0.5, borderRadius: 2 }} />
            <span style={{ fontSize: 9, color: isLast ? "#E8F4F8" : "#7F8C8D", fontWeight: isLast ? 700 : 400, marginTop: 2 }}>
              {MESES_LABEL[i]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function IndCard({ def, afe, m }: { def: IndDef; afe: MesBalanco["afe"]; m: number; chartMode: "bars" | "line" }) {
  const series = afe[def.key] ?? Array(12).fill(null)
  const v = series[m] ?? null
  const sem = semaforo(v != null ? v : null, def)
  const col = SEM_COLOR[sem]
  const prev = m > 0 ? (series[m - 1] ?? null) : null
  const delta = v != null && prev != null ? v - prev : null
  const better = delta == null ? null : (def.goodWhenUp ? delta >= 0 : delta <= 0)

  return (
    <article style={{
      background: "#13293D", border: "1px solid rgba(255,255,255,0.08)",
      borderTop: `3px solid ${col}`, borderRadius: 10,
      padding: "14px 14px 12px", display: "flex", flexDirection: "column", gap: 8
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: "#E8F4F8", lineHeight: 1.3 }}>{def.label}</span>
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 20, whiteSpace: "nowrap",
          background: sem === "verde" ? "rgba(46,204,113,0.18)" : sem === "vermelho" ? "rgba(231,76,60,0.18)" : "rgba(243,156,18,0.18)",
          color: col
        }}>
          {v == null ? "sem dado" : sem === "verde" ? "dentro" : sem === "vermelho" ? "fora" : "próximo"}
        </span>
      </div>
      <span style={{ fontSize: 22, fontWeight: 700, color: sem === "vermelho" ? "#E74C3C" : "#E8F4F8", fontVariantNumeric: "tabular-nums" }}>
        {fmtI(def, v)}
      </span>
      {/* Chart — sparkline always */}
      <Sparkline series={series} threshold={def.threshold} goodWhenAbove={def.goodWhenUp} currentIdx={m} w={200} h={44} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#7F8C8D" }}>
        <span>Ideal {def.ideal}</span>
        {delta != null && (
          <span style={{ fontWeight: 600, color: better === true ? "#2ECC71" : better === false ? "#E74C3C" : "#7F8C8D" }}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{def.unit === "%" ? " p.p." : def.unit} vs {MESES_LABEL[m - 1]}
          </span>
        )}
      </div>
    </article>
  )
}

function IndCardBars({ def, afe, m }: { def: IndDef; afe: MesBalanco["afe"]; m: number }) {
  const series = afe[def.key] ?? Array(12).fill(null)
  const v = series[m] ?? null
  const sem = semaforo(v != null ? v : null, def)
  const col = SEM_COLOR[sem]
  const prev = m > 0 ? (series[m - 1] ?? null) : null
  const delta = v != null && prev != null ? v - prev : null
  const better = delta == null ? null : (def.goodWhenUp ? delta >= 0 : delta <= 0)

  return (
    <article style={{
      background: "#13293D", border: "1px solid rgba(255,255,255,0.08)",
      borderTop: `3px solid ${col}`, borderRadius: 10,
      padding: "14px 14px 12px", display: "flex", flexDirection: "column", gap: 8
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: "#E8F4F8", lineHeight: 1.3 }}>{def.label}</span>
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 20, whiteSpace: "nowrap",
          background: sem === "verde" ? "rgba(46,204,113,0.18)" : sem === "vermelho" ? "rgba(231,76,60,0.18)" : "rgba(243,156,18,0.18)",
          color: col
        }}>
          {v == null ? "sem dado" : sem === "verde" ? "dentro" : sem === "vermelho" ? "fora" : "próximo"}
        </span>
      </div>
      <span style={{ fontSize: 22, fontWeight: 700, color: sem === "vermelho" ? "#E74C3C" : "#E8F4F8", fontVariantNumeric: "tabular-nums" }}>
        {fmtI(def, v)}
      </span>
      <BarrasInd series={series} m={m} def={def} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#7F8C8D" }}>
        <span>Ideal {def.ideal}</span>
        {delta != null && (
          <span style={{ fontWeight: 600, color: better === true ? "#2ECC71" : better === false ? "#E74C3C" : "#7F8C8D" }}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{def.unit === "%" ? " p.p." : def.unit} vs {MESES_LABEL[m - 1]}
          </span>
        )}
      </div>
    </article>
  )
}

function IndicesTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const m = data.m - 1
  const afe = data.afe
  const cats = [...new Set(IND_DEFS.map(d => d.cat))]
  const [mostrarFora, setMostrarFora] = useState(true)
  const [chartMode, setChartMode] = useState<"bars" | "line">("line")
  const [showCards, setShowCards] = useState(true)

  // resumo geral
  const avaliados = IND_DEFS.filter(d => (afe[d.key]?.[m] ?? null) != null)
  const dentro = avaliados.filter(d => semaforo(afe[d.key]![m]!, d) === "verde")
  const fora = avaliados.filter(d => semaforo(afe[d.key]![m]!, d) === "vermelho")

  // circular gauge
  const frac = avaliados.length ? dentro.length / avaliados.length : 0
  const C2 = 2 * Math.PI * 38

  const segBtn = (mode: "bars" | "line", label: string) => (
    <button
      onClick={() => { setChartMode(mode); setShowCards(true) }}
      style={{
        fontSize: 11, padding: "4px 10px", borderRadius: 6, border: "none", cursor: "pointer",
        background: chartMode === mode && showCards ? "#1B98E0" : "rgba(255,255,255,0.08)",
        color: chartMode === mode && showCards ? "#fff" : "#9FB0D3",
        fontWeight: chartMode === mode && showCards ? 600 : 400
      }}
    >{label}</button>
  )

  return (
    <div className="space-y-4">
      {/* Header com toggle de gráfico */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs" style={{ color: "#7F8C8D" }}>
          Balanço de <strong style={{ color: "#E8F4F8" }}>{mesLabelFull(mesSel)}</strong> · índices do relatório
        </p>
        <div style={{ display: "flex", gap: 4 }}>
          {segBtn("bars", "Barras por mês")}
          {segBtn("line", "Minigráfico")}
          <button
            onClick={() => setShowCards(v => !v)}
            style={{
              fontSize: 11, padding: "4px 10px", borderRadius: 6, border: "none", cursor: "pointer",
              background: !showCards ? "#1B98E0" : "rgba(255,255,255,0.08)",
              color: !showCards ? "#fff" : "#9FB0D3"
            }}
          >{showCards ? "Esconder ▾" : "Mostrar ▴"}</button>
        </div>
      </div>

      {/* Hero: gauge + fora do ideal */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {/* Gauge circular */}
        <div style={{ background: "#1B2B4B", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "20px 24px", display: "flex", alignItems: "center", gap: 20, flex: "0 0 auto" }}>
          <svg width="96" height="96" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="38" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
            <circle cx="48" cy="48" r="38" fill="none" stroke="#5BD39A" strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(frac * C2).toFixed(1)} ${C2.toFixed(1)}`}
              transform="rotate(-90 48 48)" />
            <text x="48" y="54" textAnchor="middle" fontFamily="Poppins,sans-serif" fontSize="20" fontWeight="600" fill="#fff">
              {Math.round(frac * 100)}%
            </text>
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 11, color: "#9FB0D3" }}>Dentro do ideal em {mesLabelFull(mesSel).split("/")[0]}</span>
            <span style={{ fontSize: 26, fontWeight: 700, color: "#fff" }}>{dentro.length} <span style={{ fontSize: 14, fontWeight: 400 }}>de {avaliados.length}</span></span>
            <span style={{ fontSize: 12, color: "#9FB0D3" }}>{IND_DEFS.length} indicadores · {fora.length} fora da faixa</span>
          </div>
        </div>

        {/* Fora do ideal */}
        {fora.length > 0 && (
          <div style={{ background: "rgba(231,76,60,0.08)", border: "1px solid rgba(231,76,60,0.2)", borderRadius: 12, padding: "16px 20px", flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: "#9FB0D3" }}>
                FORA DO IDEAL EM {mesLabelFull(mesSel).toUpperCase()}
              </span>
              <button onClick={() => setMostrarFora(v => !v)} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, border: "none", background: "rgba(255,255,255,0.08)", color: "#9FB0D3", cursor: "pointer" }}>
                {mostrarFora ? "Esconder" : "Mostrar"}
              </button>
            </div>
            {mostrarFora && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {fora.map(d => (
                  <span key={d.key} style={{ fontSize: 12, padding: "6px 12px", borderRadius: 20, background: "rgba(231,76,60,0.2)", color: "#E74C3C", fontWeight: 500 }}>
                    {d.label} · {fmtI(d, afe[d.key]?.[m] ?? null)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Grid de cards por categoria */}
      {showCards && cats.map(cat => {
        const defs = IND_DEFS.filter(d => d.cat === cat)
        return (
          <div key={cat} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "0 4px" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#E8F4F8" }}>{CAT_LABEL[cat]}</h3>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 230px), 1fr))", gap: 12 }}>
              {defs.map(def => chartMode === "bars"
                ? <IndCardBars key={def.key} def={def} afe={afe} m={m} />
                : <IndCard key={def.key} def={def} afe={afe} m={m} chartMode={chartMode} />
              )}
            </div>
          </div>
        )
      })}

      {/* Tabela mês a mês */}
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-white">Acompanhamento mês a mês — {data.ano}</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-4">
          <div className="overflow-x-auto">
            <table className="w-full text-xs" style={{ minWidth: 900 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <th className="text-left px-4 py-2" style={{ color: "#7F8C8D", fontWeight: 600 }}>Indicador</th>
                  <th className="px-2 py-2 text-right" style={{ color: "#7F8C8D", fontWeight: 600 }}>Ideal</th>
                  {MESES_LABEL.map((ml, i) => (
                    <th key={i} className="px-2 py-2 text-right" style={{ color: i === m ? "#1B98E0" : "#7F8C8D", fontWeight: i === m ? 700 : 400 }}>{ml}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {IND_DEFS.map(def => {
                  const series = afe[def.key] ?? Array(12).fill(null)
                  return (
                    <tr key={def.key} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <td className="px-4 py-1.5" style={{ color: "#E8F4F8" }}>{def.label}</td>
                      <td className="px-2 py-1.5 text-right" style={{ color: "#7F8C8D" }}>{def.ideal}</td>
                      {series.map((v, i) => {
                        const sem2 = v != null ? semaforo(v, def) : null
                        return (
                          <td key={i} className="px-2 py-1.5 text-right font-mono"
                            style={{ color: sem2 === "vermelho" ? "#E74C3C" : sem2 === "verde" ? "#2ECC71" : "#7F8C8D", fontWeight: i === m ? 700 : 400, background: i === m ? "rgba(27,152,224,0.07)" : "transparent" }}>
                            {v != null ? (def.unit === "%" ? v.toFixed(2) : v.toFixed(def.unit === " dias" ? 0 : 2)) : ""}
                          </td>
                        )
                      })}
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

// ── Departamentos ─────────────────────────────────────────────────────────────

function DepartamentosTab({ deptos, allDeptos, deptQ, setDeptQ, deptFundo, setDeptFundo, deptResp, setDeptResp, mesSel }: {
  deptos: Depto[]
  allDeptos: Depto[]
  deptQ: string; setDeptQ: (v: string) => void
  deptFundo: string; setDeptFundo: (v: string) => void
  deptResp: string; setDeptResp: (v: string) => void
  mesSel: string
}) {
  const [sort, setSort] = useState<"def"|"saldo"|"orc"|"var">("def")
  const FUNDO_OPTS = [{ v:"10", l:"Fundo Operacional (10)" }, { v:"25", l:"Fundo Imobilizado (25)" }, { v:"69", l:"Fundo Publicações (69)" }]
  const respOpts = useMemo(() => {
    const set = new Set<string>()
    allDeptos.filter(d => d.f === deptFundo).forEach(d => {
      const r = RESPONSAVEIS_BALANCO[`${d.f}:${d.c}`]
      if (r && r !== "A definir" && r !== "—") set.add(r)
    })
    return Array.from(set).sort()
  }, [allDeptos, deptFundo])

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
        <select value={deptResp} onChange={e => setDeptResp(e.target.value)}
          className="text-xs rounded-lg px-3 h-8 border-0 outline-none"
          style={{ background: "#1E3A5F", color: deptResp ? "#1B98E0" : "#7F8C8D" }}>
          <option value="">Todos responsáveis</option>
          {respOpts.map(r => <option key={r} value={r}>{r}</option>)}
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
                    <tr key={d.c + i}
                      style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", transition: "background .15s" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(27,152,224,0.12)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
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

// ── Orçado × Realizado ───────────────────────────────────────────────────────

function OrcRealTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const dre = data.dre_mes
  const dreA = data.dre_acum
  const [deptFiltro, setDeptFiltro] = useState<string>("consolidado")

  const linhas = DRE_ORDEM.filter(k => dre[k] || dreA[k])

  const DRE_LABEL: Record<string, string> = {
    RECEITAS:"Receitas totais", DIZIMOS:"Dízimos", A311:"Ofertas", A312:"Rec. financeiras",
    A313:"Subvenções recebidas", A318A:"Outras receitas (d)", A318B:"Outras receitas (nd)",
    DESPESAS:"Despesas totais", A411:"Pessoal", A412:"Administrativas e gerais",
    A414:"Assist. social e eventos", A419:"Subvenções enviadas", A319:"(-) Subv. líquidas",
    RES_S:"Resultado s/ subvenções", RES_C:"Resultado c/ subvenções", RES_EX:"Resultado do exercício",
  }

  // filtro por departamento
  const todosDeptos = data.deptos.filter(d => d.f === "10")
  const deptSel = deptFiltro !== "consolidado" ? todosDeptos.find(d => d.c === deptFiltro) : null

  const thStyle: React.CSSProperties = { padding: "6px 8px", fontSize: 11, fontWeight: 600, color: "#7F8C8D", whiteSpace: "nowrap" }
  const tdStyle = (bold: boolean, indent: boolean): React.CSSProperties => ({
    padding: "5px 8px", fontSize: 12,
    fontWeight: bold ? 700 : 400,
    paddingLeft: indent ? 20 : 8,
    color: bold ? "#fff" : "#C9D4EC",
  })
  const numStyle = (v: number | null | undefined, isBold: boolean): React.CSSProperties => ({
    padding: "5px 8px", fontSize: 12, textAlign: "right", whiteSpace: "nowrap",
    fontWeight: isBold ? 700 : 400,
    color: v == null ? "#7F8C8D" : v < 0 ? "#E74C3C" : "#E6ECF7",
  })
  const pctStyle = (orc: number | null | undefined, real: number | null | undefined): React.CSSProperties => {
    const ok = orc != null && real != null && orc !== 0 ? real / orc : null
    return {
      padding: "5px 8px", fontSize: 11, textAlign: "right",
      color: ok == null ? "#7F8C8D" : ok >= 0.95 ? "#2ECC71" : ok >= 0.8 ? "#F39C12" : "#E74C3C",
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs" style={{ color: "#7F8C8D" }}>Comparativo realizado × orçado — {mesLabelFull(mesSel)}</p>
        {/* Filtro de departamento */}
        <select
          value={deptFiltro}
          onChange={e => setDeptFiltro(e.target.value)}
          style={{ fontSize: 11, background: "#13293D", color: "#E8F4F8", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}
        >
          <option value="consolidado">Consolidado (todos)</option>
          {todosDeptos.map(d => <option key={d.c} value={d.c}>{d.n}</option>)}
        </select>
      </div>

      {deptSel ? (
        /* Vista de departamento individual */
        <div style={{ maxWidth: 640 }}>
          <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-semibold text-white">{deptSel.n}</CardTitle>
              <p className="text-xs" style={{ color: "#7F8C8D" }}>Fundo {deptSel.f} · {mesLabelFull(mesSel)}</p>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {/* KPIs rápidos */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 16 }}>
                {[
                  { label: "Receitas", v: deptSel.v[0], color: "#2ECC71" },
                  { label: "Despesas FI", v: deptSel.v[1], color: "#E74C3C" },
                  { label: "Resultado", v: deptSel.v[2], color: (deptSel.v[2] ?? 0) >= 0 ? "#2ECC71" : "#E74C3C" },
                ].map(({ label, v, color }) => (
                  <div key={label} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "10px 12px" }}>
                    <p style={{ fontSize: 10, color: "#7F8C8D", marginBottom: 4 }}>{label}</p>
                    <p style={{ fontSize: 14, fontWeight: 700, color, whiteSpace: "nowrap" }}>{v != null ? brl(v) : "—"}</p>
                  </div>
                ))}
              </div>
              {/* Tabela detalhada */}
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <th style={{ ...thStyle, textAlign: "left" }}>Item</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Orçado", v: deptSel.v[3] },
                    { label: "FI", v: deptSel.v[4] },
                    { label: "Saldo do mês", v: deptSel.v[5] },
                    { label: "Saldo inicial", v: deptSel.v[6] },
                    { label: "Saldo final", v: deptSel.v[7] },
                  ].map(({ label, v }, i) => (
                    <tr key={label} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                      <td style={tdStyle(false, false)}>{label}</td>
                      <td style={numStyle(v ?? null, false)}>{v != null ? brl(v) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* % execução */}
              {deptSel.v[3] != null && deptSel.v[2] != null && deptSel.v[3] !== 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#7F8C8D", marginBottom: 4 }}>
                    <span>Execução orçamentária</span>
                    <span style={{ fontWeight: 600, color: "#E8F4F8" }}>{((deptSel.v[2]! / deptSel.v[3]!) * 100).toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 999, background: "#1B98E0", width: `${Math.min(Math.abs((deptSel.v[2]! / deptSel.v[3]!) * 100), 100).toFixed(1)}%` }} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Vista consolidada (DRE completo) */
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <th style={{ ...thStyle, textAlign: "left", width: "30%" }}>Conta</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Real. Mês</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Orç. Mês</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>%</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Real. Acum.</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Orç. Acum.</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>%</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((k, i) => {
                    const bold = DRE_BOLD.has(k)
                    const indent = DRE_INDENT.has(k)
                    const rm = dre[k]?.tot ?? null
                    const om = dre[k]?.orc ?? null
                    const ra = dreA[k]?.tot ?? null
                    const oa = dreA[k]?.orc ?? null
                    const pctM = om != null && rm != null && om !== 0 ? (rm / om) * 100 : null
                    const pctA = oa != null && ra != null && oa !== 0 ? (ra / oa) * 100 : null
                    return (
                      <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                        <td style={tdStyle(bold, indent)}>{DRE_LABEL[k] ?? k}</td>
                        <td style={numStyle(rm, bold)}>{rm != null ? brl(rm) : "—"}</td>
                        <td style={numStyle(om, false)}>{om != null ? brl(om) : "—"}</td>
                        <td style={pctStyle(om, rm)}>{pctM != null ? pp(pctM, 1) : "—"}</td>
                        <td style={numStyle(ra, bold)}>{ra != null ? brl(ra) : "—"}</td>
                        <td style={numStyle(oa, false)}>{oa != null ? brl(oa) : "—"}</td>
                        <td style={pctStyle(oa, ra)}>{pctA != null ? pp(pctA, 1) : "—"}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Receitas / Despesas (DRE por seção) ───────────────────────────────────────

const DRE_SECAO: Record<string, string[]> = {
  receitas: ["RECEITAS","DIZIMOS","A311","A312","A313","A318A","A318B","A319","RES_S","RES_C","RES_EX"],
  despesas: ["DESPESAS","A411","A412","A414","A419"],
}

const DRE_LABEL_MAP: Record<string, string> = {
  RECEITAS:"Receitas totais", DIZIMOS:"Dízimos", A311:"Ofertas", A312:"Rec. financeiras",
  A313:"Subvenções recebidas", A318A:"Outras receitas (d)", A318B:"Outras receitas (nd)",
  DESPESAS:"Despesas totais", A411:"Pessoal", A412:"Administrativas e gerais",
  A414:"Assist. social e eventos", A419:"Subvenções enviadas", A319:"(-) Subvenções líq.",
  RES_S:"Result. s/ subvenções", RES_C:"Result. c/ subvenções", RES_EX:"Resultado do exercício",
}

function DreSecaoTab({ data, secao, mesSel }: { data: MesBalanco | undefined; secao: "receitas"|"despesas"; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const linhas = DRE_SECAO[secao]
  const titulo = secao === "receitas" ? "Receitas" : "Despesas"
  const cor = secao === "receitas" ? "#2ECC71" : "#E74C3C"

  // Total para o KPI
  const totKey = secao === "receitas" ? "RECEITAS" : "DESPESAS"
  const totMes = data.dre_mes[totKey]?.tot ?? null
  const totAcum = data.dre_acum[totKey]?.tot ?? null

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs mb-1" style={{ color: "#7F8C8D" }}>{titulo} — Mês</p>
            <p className="text-xl font-bold" style={{ color: cor }}>{mi(totMes)}</p>
          </CardContent>
        </Card>
        <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs mb-1" style={{ color: "#7F8C8D" }}>{titulo} — Acumulado</p>
            <p className="text-xl font-bold" style={{ color: cor }}>{mi(totAcum)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(["dre_mes", "dre_acum"] as const).map(campo => (
          <Card key={campo} style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-semibold text-white">
                {titulo} — {campo === "dre_mes" ? "Mês" : "Acumulado"}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <th style={{ textAlign: "left", padding: "4px 0", color: "#7F8C8D", fontWeight: 600 }}>Conta</th>
                    <th style={{ textAlign: "right", padding: "4px 0", color: "#7F8C8D", fontWeight: 600 }}>Realizado</th>
                    <th style={{ textAlign: "right", padding: "4px 0", color: "#7F8C8D", fontWeight: 600 }}>Orçado</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map(k => {
                    const v = data[campo][k]
                    if (!v) return null
                    const bold = DRE_BOLD.has(k)
                    const indent = DRE_INDENT.has(k)
                    return (
                      <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <td style={{ padding: "4px 0 4px", paddingLeft: indent ? 12 : 0, fontWeight: bold ? 700 : 400, color: bold ? "#fff" : "#C9D4EC" }}>
                          {DRE_LABEL_MAP[k] ?? k}
                        </td>
                        <td style={{ textAlign: "right", padding: "4px 0", fontWeight: bold ? 700 : 400, color: (v.tot ?? 0) < 0 ? "#E74C3C" : "#E6ECF7" }}>
                          {brl(v.tot)}
                        </td>
                        <td style={{ textAlign: "right", padding: "4px 0", color: "#7F8C8D" }}>
                          {v.orc != null ? brl(v.orc) : "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Balanço Patrimonial ───────────────────────────────────────────────────────

const BP_GRUPOS: { label: string; keys: string[] }[] = [
  { label: "ATIVO CIRCULANTE",    keys: ["DISP","CRED_CP","OUT_AC"] },
  { label: "ATIVO NÃO CIRCULANTE",keys: ["CRED_LP","IMOB","OUT_ANC"] },
  { label: "TOTAL DO ATIVO",      keys: ["ATIVO"] },
  { label: "PASSIVO CIRCULANTE",  keys: ["OBRIG_CP","OUT_PC"] },
  { label: "PASSIVO NÃO CIRC.",   keys: ["OBRIG_LP","OUT_PNC"] },
  { label: "PATRIMÔNIO LÍQUIDO",  keys: ["PL_INI","PL_FIM"] },
  { label: "TOTAL PASSIVO + PL",  keys: ["PASSIVO"] },
]

function BpTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const bp = data.bp

  const todasKeys = Object.keys(bp)

  return (
    <div className="space-y-4">
      <p className="text-xs" style={{ color: "#7F8C8D" }}>Balanço patrimonial — {mesLabelFull(mesSel)}</p>
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <th style={{ padding: "8px", textAlign: "left", color: "#7F8C8D", fontWeight: 600 }}>Conta</th>
                  <th style={{ padding: "8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>Total</th>
                  <th style={{ padding: "8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>AV%</th>
                  <th style={{ padding: "8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>Período ant.</th>
                  <th style={{ padding: "8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>AH%</th>
                </tr>
              </thead>
              <tbody>
                {todasKeys.map((k, i) => {
                  const v = bp[k]
                  const isTotal = k === "ATIVO" || k === "PASSIVO" || k === "PL_FIM"
                  return (
                    <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                      <td style={{ padding: "5px 8px", fontWeight: isTotal ? 700 : 400, color: isTotal ? "#fff" : "#C9D4EC" }}>
                        {v.nome ?? k}
                      </td>
                      <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: isTotal ? 700 : 400, color: (v.tot ?? 0) < 0 ? "#E74C3C" : "#E6ECF7" }}>
                        {brl(v.tot)}
                      </td>
                      <td style={{ padding: "5px 8px", textAlign: "right", color: "#7F8C8D" }}>
                        {v.av != null ? pp(v.av, 1) : "—"}
                      </td>
                      <td style={{ padding: "5px 8px", textAlign: "right", color: "#7F8C8D" }}>
                        {v.tot_ant != null ? brl(v.tot_ant) : "—"}
                      </td>
                      <td style={{ padding: "5px 8px", textAlign: "right", color: v.ah != null && v.ah >= 0 ? "#2ECC71" : "#E74C3C" }}>
                        {v.ah != null ? pct(v.ah, 1) : "—"}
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

// ── Capital Operativo ─────────────────────────────────────────────────────────

function CapOpTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const a = data.afe
  const m = data.m - 1

  const items = [
    { label: "Capital operativo disponível", key: "v_co",    unit: "", fmt: mi },
    { label: "% Capital operativo",          key: "co_pct",  unit: "%", fmt: pp },
    { label: "Capital operativo em meses",   key: "co_meses",unit: " meses", fmt: (v: number | null | undefined) => v != null ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " meses" : "—" },
    { label: "Ativo líquido disponível",     key: "v_disp",  unit: "", fmt: mi },
    { label: "% Ativo líquido disponível",   key: "ald_pct", unit: "%", fmt: pp },
    { label: "Liquidez corrente",            key: "liq_corr",unit: "", fmt: (v: number | null | undefined) => v != null ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—" },
    { label: "Liquidez geral",               key: "liq_geral",unit:"", fmt: (v: number | null | undefined) => v != null ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—" },
    { label: "Sustentação própria",          key: "sust",    unit: "%", fmt: pp },
  ]

  return (
    <div className="space-y-4">
      <p className="text-xs" style={{ color: "#7F8C8D" }}>Capital operativo e liquidez — {mesLabelFull(mesSel)}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.map(({ label, key, fmt }) => {
          const val = (a[key]?.[m]) ?? null
          return (
            <Card key={key} style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs mb-1" style={{ color: "#7F8C8D" }}>{label}</p>
                <p className="text-lg font-bold" style={{ color: val == null ? "#7F8C8D" : "#1B98E0" }}>{fmt(val)}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Evolução mensal do capital operativo */}
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-white">Evolução — % Capital operativo (ano)</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                {MESES_LABEL.map((ml, i) => (
                  <th key={i} style={{ padding: "4px 6px", textAlign: "right", color: i === m ? "#1B98E0" : "#7F8C8D", fontWeight: i === m ? 700 : 400 }}>{ml}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {MESES_LABEL.map((_, i) => {
                  const v = (a.co_pct?.[i]) ?? null
                  const isActive = i === m
                  return (
                    <td key={i} style={{ padding: "4px 6px", textAlign: "right", color: v == null ? "#555" : v >= 100 ? "#2ECC71" : v >= 80 ? "#F39C12" : "#E74C3C", fontWeight: isActive ? 700 : 400 }}>
                      {v != null ? pp(v, 2) : "—"}
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Fundo (por fundo) ─────────────────────────────────────────────────────────

function FundoTab({ data, fundo, mesSel }: { data: MesBalanco | undefined; fundo: string; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const fundoDeptos = data.deptos.filter(d => d.f === fundo)
  const totais = data.deptos_totais[fundo]
  const nomeFundo = FUNDO_NOME[fundo] ?? `Fundo ${fundo}`
  const cor = FUNDO_COR[fundo] ?? "#1B98E0"

  // vals: [rec, despFI, liq, orc, fi, saldo_mes, saldo_ini, saldo_fim]
  const kpis = totais ? [
    { label: "Receitas", v: totais[0] },
    { label: "Despesas FI", v: totais[1] },
    { label: "Resultado", v: totais[2] },
    { label: "Saldo fim", v: totais[7] },
  ] : []

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span style={{ width: 12, height: 12, borderRadius: 3, background: cor, display: "inline-block" }} />
        <p className="text-sm font-semibold text-white">{nomeFundo}</p>
        <span className="text-xs" style={{ color: "#7F8C8D" }}>· {mesLabelFull(mesSel)}</span>
      </div>

      {kpis.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {kpis.map(({ label, v }) => (
            <Card key={label} style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs mb-1" style={{ color: "#7F8C8D" }}>{label}</p>
                <p className="text-lg font-bold" style={{ color: v < 0 ? "#E74C3C" : cor }}>{mi(v)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-white">Departamentos — {fundoDeptos.length}</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <th style={{ padding: "6px 8px", textAlign: "left", color: "#7F8C8D", fontWeight: 600 }}>Código</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", color: "#7F8C8D", fontWeight: 600 }}>Departamento</th>
                  <th style={{ padding: "6px 8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>Resultado</th>
                  <th style={{ padding: "6px 8px", textAlign: "right", color: "#7F8C8D", fontWeight: 600 }}>Saldo fim</th>
                </tr>
              </thead>
              <tbody>
                {fundoDeptos.map((d, i) => {
                  const liq = d.v[2] ?? null
                  const saldoFim = d.v[7] ?? null
                  return (
                    <tr key={d.c} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                      <td style={{ padding: "5px 8px", color: "#7F8C8D" }}>{d.c}</td>
                      <td style={{ padding: "5px 8px", color: "#E6ECF7" }}>{d.n}</td>
                      <td style={{ padding: "5px 8px", textAlign: "right", color: liq != null && liq >= 0 ? "#2ECC71" : "#E74C3C" }}>{mi(liq)}</td>
                      <td style={{ padding: "5px 8px", textAlign: "right", color: "#E6ECF7" }}>{mi(saldoFim)}</td>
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

// ── Responsáveis ──────────────────────────────────────────────────────────────

function ResponsaveisTab({ data, mesSel }: { data: MesBalanco | undefined; mesSel: string }) {
  if (!data) return <p className="text-sm" style={{ color: "#7F8C8D" }}>Dados não disponíveis.</p>
  const deptos = data.deptos.filter(d => d.f === "10")

  // agrupar por responsável
  type RowResp = { resp: string; n: number; rec: number; desp: number; saldoMes: number; saldoFim: number; def: number; negPL: number }
  const byResp: Record<string, RowResp> = {}
  for (const d of deptos) {
    const resp = RESPONSAVEIS_BALANCO[`${d.f}:${d.c}`] ?? "A definir"
    if (!byResp[resp]) byResp[resp] = { resp, n: 0, rec: 0, desp: 0, saldoMes: 0, saldoFim: 0, def: 0, negPL: 0 }
    const r = byResp[resp]
    r.n++
    r.rec += d.v[0] ?? 0
    r.desp += d.v[1] ?? 0
    r.saldoMes += d.v[5] ?? 0
    r.saldoFim += d.v[7] ?? 0
    if ((d.v[5] ?? 0) < -0.5) r.def++
    if ((d.v[7] ?? 0) < -0.5) r.negPL++
  }
  const rows = Object.values(byResp).sort((a, b) => a.saldoMes - b.saldoMes)

  return (
    <div className="space-y-3">
      <p className="text-xs" style={{ color: "#7F8C8D" }}>Fundo Operacional (10) — {mesLabelFull(mesSel)}</p>
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs" style={{ minWidth: 740 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  {["Responsável","Deptos","Receitas","Despesas","Superávit/(déficit)","Patrimônio atual","Em déficit","PL negativo"].map(h => (
                    <th key={h} className={`px-3 py-2.5 font-medium ${h === "Responsável" ? "text-left" : "text-right"}`} style={{ color: "#7F8C8D" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.resp} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    <td className="px-3 py-2 font-semibold" style={{ color: "#1B98E0" }}>{r.resp}</td>
                    <td className="px-3 py-2 text-right" style={{ color: "#7F8C8D" }}>{r.n}</td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: "#2ECC71" }}>{brl(r.rec)}</td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: "#E74C3C" }}>{brl(r.desp)}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold" style={{ color: r.saldoMes >= 0 ? "#2ECC71" : "#E74C3C" }}>{brl(r.saldoMes)}</td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: r.saldoFim >= 0 ? "#E6ECF7" : "#E74C3C" }}>{brl(r.saldoFim)}</td>
                    <td className="px-3 py-2 text-right" style={{ color: r.def > 0 ? "#E74C3C" : "#7F8C8D" }}>{r.def}</td>
                    <td className="px-3 py-2 text-right" style={{ color: r.negPL > 0 ? "#F39C12" : "#7F8C8D" }}>{r.negPL}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Conferência ───────────────────────────────────────────────────────────────

function ConferenciaTab({ allMeses, keys }: { allMeses: Record<string, MesBalanco>; keys: string[] }) {
  return (
    <div className="space-y-3">
      <p className="text-xs" style={{ color: "#7F8C8D" }}>
        Qualidade dos dados por mês. Conferências automáticas em cada importação: ativo = passivo + PL; receitas por grupo = total; soma dos departamentos = total de cada fundo.
      </p>
      <Card style={{ background: "#13293D", border: "1px solid rgba(255,255,255,0.08)" }}>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs" style={{ minWidth: 700 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  {["Mês","Formato","Arquivo","Situação","Departamentos","Avisos"].map(h => (
                    <th key={h} className={`px-3 py-2.5 font-medium ${h === "Mês" || h === "Departamentos" ? "text-center" : "text-left"}`} style={{ color: "#7F8C8D" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...keys].reverse().map(k => {
                  const d = allMeses[k]
                  if (!d) return null
                  const [ano, mes] = k.split("-")
                  const label = `${MESES_LABEL[parseInt(mes) - 1]}/${ano}`
                  const fmt = (d as MesBalanco & { formato?: string }).formato ?? "—"
                  const arq = (d as MesBalanco & { arquivo?: string }).arquivo ?? ""
                  const prelim = d.capa?.preliminar
                  const avisos = d.avisos ?? []
                  return (
                    <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <td className="px-3 py-2 text-center font-semibold" style={{ color: "#E8F4F8" }}>{label}</td>
                      <td className="px-3 py-2" style={{ color: "#7F8C8D" }}>
                        {fmt === "RAD" ? "RAD (novo)" : fmt === "PDF" ? "PDF" : fmt === "AASI BAL" ? "AASI BAL" : fmt}
                      </td>
                      <td className="px-3 py-2 max-w-[180px] truncate" style={{ color: "#7F8C8D", fontSize: 10 }}>{arq}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full px-2 py-0.5 text-xs font-semibold"
                          style={{ background: prelim ? "rgba(243,156,18,0.15)" : "rgba(46,204,113,0.12)", color: prelim ? "#F39C12" : "#2ECC71" }}>
                          {prelim ? "Preliminar" : "Encerrado"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center" style={{ color: "#7F8C8D" }}>{d.deptos.length}</td>
                      <td className="px-3 py-2" style={{ color: avisos.length ? "#F39C12" : "#2ECC71" }}>
                        {avisos.length ? avisos.join(" · ") : "conferido ✓"}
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


