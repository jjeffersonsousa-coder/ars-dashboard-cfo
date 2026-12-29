"use client"

// Capítulo Moradia em linguagem de conversa. Os valores ligados ao FPE se atualizam sozinhos.
import { useState } from "react"
import { manual, parametros } from "@/data/manual"

const COR = "#0F6E56"
const rs = (n: number) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const AGUA = parametros.fpe * 0.04, MIN = parametros.fpe * 0.06, MAX = parametros.fpe * 0.17

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
      <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4">{titulo}</h2>
      {children}
    </section>
  )
}

function Passos({ itens }: { itens: [string, string][] }) {
  return (
    <ol className="grid md:grid-cols-3 gap-3">
      {itens.map(([t, d], i) => (
        <li key={t} className="rounded-xl bg-emerald-50 p-4">
          <span className="flex w-9 h-9 items-center justify-center rounded-full text-white font-bold" style={{ background: COR }}>{i + 1}</span>
          <p className="font-bold text-slate-900 mt-3">{t}</p>
          <p className="text-sm text-slate-600">{d}</p>
        </li>
      ))}
    </ol>
  )
}

function Escolha({ opcoes, valor, mudar }: { opcoes: string[]; valor: number; mudar: (i: number) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((o, i) => (
        <button key={o} onClick={() => mudar(i)} aria-pressed={i === valor}
          className={`rounded-full border px-4 py-2 text-sm transition hover:scale-105 ${i === valor ? "text-white border-transparent" : "bg-white text-slate-700 border-slate-200"}`}
          style={i === valor ? { background: COR } : undefined}>{o}</button>
      ))}
    </div>
  )
}

const Aviso = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">{children}</p>
)

const CONSERTOS = [
  ["Lâmpada queimou", 2], ["Torneira ou chuveiro estragou com o uso", 2], ["Vidro quebrou", 2], ["Fechadura ou porta danificada", 2],
  ["Rachadura na parede", 0], ["Infiltração estrutural", 0], ["Problema no telhado ou na laje", 0], ["Fiação embutida com defeito de origem", 0],
  ["Entregar a casa pintada e revisada", 1], ["Conserto de sofá, geladeira ou fogão do imóvel", 2],
] as const
const QUEM = [
  ["O proprietário resolve", "É desgaste da estrutura do imóvel, não do seu uso."],
  ["A Associação resolve", "Você recebe a casa em boas condições, pintada e revisada."],
  ["Fica com você", "É desgaste do dia a dia ou mau uso de quem mora."],
]

function Aluguel1() {
  const [c, setC] = useState(0)
  const dono = CONSERTOS[c][1]
  return (
    <>
      <Bloco titulo="Vai morar onde? Vamos combinar primeiro">
        <p className="text-slate-600 mb-4">O Campo autoriza o local, olhando a proximidade do seu distrito ou trabalho. O teto definido pela Comissão de Aluguéis já soma três coisas:</p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          {["Aluguel", "+", "Condomínio", "+", "IPTU", "=", "Seu teto"].map((v, i) => v.length === 1
            ? <span key={i} className="text-2xl text-slate-400">{v}</span>
            : <span key={i} className="rounded-2xl px-5 py-4 font-bold" style={i === 6 ? { background: COR, color: "#fff" } : { background: "#ecfdf5", color: COR }}>{v}</span>)}
        </div>
      </Bloco>
      <Bloco titulo="Quem paga o quê? (contrato em nome da ARS)">
        <div className="grid md:grid-cols-3 gap-3">
          {[["Aluguel e condomínio", "O Campo paga", "Direto, até o limite estabelecido."],
            ["Água e esgoto", "Você paga e recebe de volta", `Reembolso pelo DRACMA, até ${rs(AGUA)}.`],
            ["IPTU", "Envie o boleto", "Para pagar em cota única. O desconto pode chegar a 25%."]].map(([a, b, d]) => (
            <div key={a} className="rounded-xl border-t-4 bg-slate-50 p-4" style={{ borderColor: COR }}>
              <p className="text-sm text-slate-500">{a}</p>
              <p className="font-bold text-slate-900 text-lg leading-tight my-1">{b}</p>
              <p className="text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Quebrou alguma coisa? Descubra quem resolve">
        <Escolha opcoes={CONSERTOS.map(x => x[0])} valor={c} mudar={setC} />
        <div aria-live="polite" className="mt-4 rounded-2xl p-6 text-white text-center" style={{ background: ["#185FA5", COR, "#993C1D"][dono] }}>
          <p className="text-2xl font-bold">{QUEM[dono][0]}</p>
          <p className="text-white/85 mt-1">{QUEM[dono][1]}</p>
        </div>
      </Bloco>
      <Aviso>Evite alugar imóvel mobiliado. Se houver móveis ou eletrodomésticos, os reparos são por sua conta.</Aviso>
    </>
  )
}

const FUNCOES = [["Administrador", 160, 80], ["Departamental ou assistente", 140, 80], ["Distrital ou capelão", 140, 80], ["Assistente de tesouraria", 140, 80], ["Assessor da administração", 140, 80], ["Gerente de setor", 130, 60], ["Diretor / tesoureiro escolar", 130, 60]] as const

function Telefone() {
  const [f, setF] = useState(2)
  return (
    <>
      <Bloco titulo="Qual é a sua função?">
        <Escolha opcoes={FUNCOES.map(x => x[0])} valor={f} mudar={setF} />
        <div aria-live="polite" className="grid grid-cols-2 gap-3 mt-4">
          {[["Internet", FUNCOES[f][1]], ["Celular", FUNCOES[f][2]]].map(([n, v]) => (
            <div key={n} className="rounded-2xl p-6 text-center text-white" style={{ background: COR }}>
              <p className="text-white/80">{n}</p>
              <p className="text-2xl md:text-4xl font-bold">{rs(Number(v))}</p>
              <p className="text-xs text-white/70">por mês, até</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-500 mt-3">Funcionários autorizados: R$ 50,00. O chip corporativo é cedido e pago pela Associação.</p>
      </Bloco>
      <Bloco titulo="Para receber, são três passos">
        <Passos itens={[["Pague a fatura", "Telefone fixo e internet em seu nome."], ["Lance no relatório fixo", "Vale o comprovante pago até o mês anterior."], ["Anexe no SIGA", "Se o arquivo tiver senha, retire-a ou informe no campo do sistema."]]} />
      </Bloco>
      <Aviso>O campo oferece o plano TIM Corporativo: 100 GB e ligações ilimitadas (com o código da operadora) por R$ 55,00.</Aviso>
    </>
  )
}

function Energia() {
  const [conta, setConta] = useState(900)
  const base = Math.max(0, Math.min(conta, MAX) - MIN), volta = base * 0.75
  const teto = 2000, pct = (n: number) => `${(n / teto) * 100}%`
  return (
    <>
      <Bloco titulo="Quanto volta para você? Arraste e veja">
        <label htmlFor="conta" className="text-slate-600">Valor da sua conta de energia</label>
        <p className="text-4xl font-bold text-slate-900">{rs(conta)}</p>
        <input id="conta" type="range" min={0} max={teto} step={10} value={conta} onChange={e => setConta(+e.target.value)} className="w-full my-3 accent-emerald-700" />
        <div className="relative h-10 rounded-lg overflow-hidden bg-slate-200" aria-hidden="true">
          <div className="absolute inset-y-0 bg-emerald-200" style={{ left: pct(MIN), width: pct(MAX - MIN) }} />
          <div className="absolute inset-y-0" style={{ left: pct(MIN), width: pct(base), background: COR }} />
          <div className="absolute inset-y-0 w-1 bg-slate-900" style={{ left: pct(conta) }} />
        </div>
        <p className="text-xs text-slate-500 mt-1">A faixa verde é a parte que conta: de {rs(MIN)} a {rs(MAX)}.</p>
        <div aria-live="polite" className="grid grid-cols-2 gap-3 mt-4">
          <div className="rounded-2xl p-5 text-white" style={{ background: COR }}><p className="text-white/80 text-sm">A Associação devolve</p><p className="text-2xl md:text-3xl font-bold">{rs(volta)}</p></div>
          <div className="rounded-2xl p-5 bg-slate-100"><p className="text-slate-500 text-sm">Fica por sua conta</p><p className="text-2xl md:text-3xl font-bold text-slate-900">{rs(conta - volta)}</p></div>
        </div>
      </Bloco>
      <Bloco titulo="A conta, sem complicação">
        <Passos itens={[["Tire o mínimo", `Os primeiros ${rs(MIN)} (6% do FPE) são seus.`], ["Respeite o teto", `O que passar de ${rs(MAX)} (17% do FPE) também é seu.`], ["Calcule 75%", "Sobre o que ficou no meio. Esse é o seu auxílio."]]} />
      </Bloco>
      <Aviso>Vale para regiões onde a climatização é necessária. O auxílio é mensal.</Aviso>
    </>
  )
}

const TETOS = manual.topicos.find(t => t.id === "aluguel")!.texto
  .map(l => l.match(/^• (.+?): R\$ ([\d.,]+) · asp/))
  .filter(m => m !== null)
  .map(m => ({ nome: m[1], teto: Number(m[2].replace(/\./g, "").replace(",", ".")) }))
const PERFIS = [["Ordenado com filho", 1], ["Ordenado sem filho", .9], ["Aspirante com filhos", .8], ["Aspirante sem filhos", .7]] as const

function Teto() {
  const [local, setLocal] = useState(0)
  const [p, setP] = useState(0)
  return (
    <>
      <Bloco titulo="Descubra o seu teto em dois toques">
        <label htmlFor="local" className="block text-slate-600 mb-1">1. Seu distrito ou função</label>
        <select id="local" value={local} onChange={e => setLocal(+e.target.value)} className="w-full h-12 rounded-xl border border-slate-300 px-3 bg-white text-base mb-4">
          {TETOS.map((t, i) => <option key={t.nome} value={i}>{t.nome}</option>)}
        </select>
        <p className="text-slate-600 mb-2">2. Sua situação</p>
        <Escolha opcoes={PERFIS.map(x => x[0])} valor={p} mudar={setP} />
        <div aria-live="polite" className="mt-4 rounded-2xl p-7 text-white text-center" style={{ background: COR }}>
          <p className="text-white/80">Aluguel + condomínio + IPTU de até</p>
          <p className="text-4xl md:text-5xl font-bold my-1">{rs(TETOS[local].teto * PERFIS[p][1])}</p>
          <p className="text-white/70 text-sm">{PERFIS[p][1] * 100}% do teto de {rs(TETOS[local].teto)}</p>
        </div>
      </Bloco>
      <Aviso>O reajuste de cada contrato segue o mês de aniversário ou da renovação. Antes de fechar um imóvel, fale com o Campo.</Aviso>
    </>
  )
}

const PAGINAS: Record<string, () => React.ReactNode> = { am1: Aluguel1, aluguel: Teto, am2: Telefone, am3: Energia }

export function Pagina({ id }: { id: string }) {
  const Conteudo = PAGINAS[id]
  return <Conteudo />
}
