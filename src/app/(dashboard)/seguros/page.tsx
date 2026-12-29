"use client"

import Link from "next/link"
import { useState } from "react"
import { ShieldCheck, HeartPulse, Home, Plane, Laptop, Car, Phone, MessageCircle, Mail, ChevronDown } from "lucide-react"
import { manual } from "@/data/manual"
import { Texto } from "@/components/manual/texto"

// Resumo das perguntas mais comuns. A regra completa vem do manual (SFM 1 a 5).
const SEGUROS = [
  { id: "sfm5", nome: "Veículos", icon: Car, cor: "#E67E22", resumo: [
    ["Comprou carro?", "Inclua pelo aplicativo antes de sair da concessionária. Evite comprar na sexta-feira."],
    ["Bateu?", "Abra a ocorrência em até 15 dias e espere a autorização da SPA antes de consertar."],
    ["Pagamento", "A indenização é por reembolso, com as notas fiscais."],
    ["Permanência mínima", "6 meses, salvo perda total, roubo ou autorização."],
  ] },
  { id: "sfm4", nome: "Equipamentos", icon: Laptop, cor: "#9B59B6", resumo: [
    ["O que segurar", "Todo equipamento portátil usado no trabalho."],
    ["Quem paga", "A organização paga o Plano Completo. Em outro plano, você paga a diferença."],
    ["Planos", "Básico, Completo e Franquia Zero (os dois últimos para equipamentos com até 5 anos)."],
    ["Sinistro", "Pelo app SPA DSA: fotos, dois orçamentos, descrição e B.O. em roubo ou furto. Não conserte antes da autorização."],
  ] },
  { id: "sfm2", nome: "Imóveis", icon: Home, cor: "#16A085", resumo: [
    ["Quem tem", "A organização providencia o seguro da residência do obreiro, própria da organização ou alugada."],
    ["Mudou de endereço?", "Avise o DP do Campo e envie o novo comprovante."],
    ["Sinistro", "Registre no aplicativo, avise a tesouraria e faça o B.O."],
  ] },
  { id: "sfm3", nome: "Viagem internacional", icon: Plane, cor: "#1B98E0", resumo: [
    ["Obrigatório", "Para obreiros, funcionários e dependentes, em viagem oficial, de férias ou de estudo."],
    ["Prazo", "Pedir com pelo menos 10 dias de antecedência."],
    ["Voto", "Toda saída do país precisa de voto da Comissão Diretiva."],
    ["Custo particular", "Obreiro e família: 50% obreiro e 50% organização. Funcionário: 100%."],
  ] },
  { id: "sfm1", nome: "Vida", icon: HeartPulse, cor: "#E74C3C", resumo: [
    ["Cobertura", "Morte natural ou acidental, invalidez total ou parcial e perda de membro, 24 horas por dia."],
    ["Filhos", "Dependentes até 18 anos. Maiores com bolsa: 10% a 20% do capital do obreiro."],
    ["Cônjuge e filhos", "Se não estiverem na apólice, contrate separadamente."],
  ] },
]

const CONTATOS = [
  { nome: "SPA · capitais", valor: "4062-0771", href: "tel:40620771", icon: Phone },
  { nome: "SPA · demais cidades", valor: "0800-727-0771", href: "tel:08007270771", icon: Phone },
  { nome: "Emergência e WhatsApp SPA", valor: "(61) 98277-4300", href: "https://wa.me/5561982774300", icon: MessageCircle },
  { nome: "Assistência 24h · seguradora", valor: "0800-701-4028", href: "tel:08007014028", icon: Phone },
  { nome: "Seguro viagem · Suzana Santos", valor: "Enviar e-mail", href: "mailto:suzana.santos@adventistas.org", icon: Mail },
]

export default function SegurosPage() {
  const [aberto, setAberto] = useState("sfm5")
  const s = SEGUROS.find(x => x.id === aberto)!
  const regra = manual.topicos.find(t => t.id === aberto)!

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="rounded-2xl p-5 md:p-7 text-white" style={{ background: "linear-gradient(135deg,#13293D,#006494)" }}>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 shrink-0" />
          <div>
            <h1 className="text-xl md:text-2xl font-bold">Seguros</h1>
            <p className="text-sm text-white/70">O essencial para consultar e o que fazer em caso de sinistro</p>
          </div>
        </div>
      </div>

      <section aria-label="Contatos de emergência" className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        {CONTATOS.map(c => (
          <a key={c.nome} href={c.href} className="bg-white rounded-xl border border-slate-200 p-3 hover:border-[#1B98E0]">
            <c.icon className="w-4 h-4 text-[#006494] mb-1.5" />
            <p className="text-sm font-bold text-[#13293D]">{c.valor}</p>
            <p className="text-xs text-slate-500">{c.nome}</p>
          </a>
        ))}
      </section>

      <nav className="grid grid-cols-3 md:grid-cols-5 gap-2" aria-label="Tipos de seguro">
        {SEGUROS.map(x => (
          <button key={x.id} onClick={() => setAberto(x.id)} aria-pressed={aberto === x.id}
            className="rounded-xl border-2 p-3 flex flex-col items-center gap-2 bg-white min-h-20"
            style={{ borderColor: aberto === x.id ? x.cor : "#e2e8f0", background: aberto === x.id ? x.cor + "14" : "#fff" }}>
            <x.icon className="w-6 h-6" style={{ color: x.cor }} />
            <span className="text-xs font-semibold text-slate-700 text-center">{x.nome}</span>
          </button>
        ))}
      </nav>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7">
        <h2 className="text-lg font-bold text-[#13293D] mb-3">{regra.titulo}</h2>
        <dl className="grid md:grid-cols-2 gap-3">
          {s.resumo.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-4" style={{ borderLeft: `4px solid ${s.cor}` }}>
              <dt className="text-sm font-bold text-slate-800">{k}</dt>
              <dd className="text-sm text-slate-600 mt-0.5">{v}</dd>
            </div>
          ))}
        </dl>
        {s.id === "sfm5" && (
          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-800 mb-2">Franquia por sinistro no período de 12 meses</h3>
            <table className="w-full text-sm border border-slate-200">
              <tbody>
                {[["1º", "3 parcelas mensais ou 10% da cobertura"], ["2º", "4,5 parcelas mensais ou 15% da cobertura"], ["3º", "6 parcelas mensais ou 20% da cobertura"], ["4º em diante", "toda a despesa é sua"]].map(([a, b]) => (
                  <tr key={a} className="border-t border-slate-200"><th scope="row" className="text-left p-2.5 whitespace-nowrap">{a}</th><td className="p-2.5 text-slate-600">{b}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <details className="mt-4 group">
          <summary className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-[#006494] h-10">
            Regra completa do manual <ChevronDown className="w-4 h-4 group-open:rotate-180" />
          </summary>
          <Texto linhas={regra.texto} />
          <Link href={`/orientacoes/${s.id}`} className="inline-block mt-3 text-sm text-[#006494] underline">Abrir no manual</Link>
        </details>
      </section>
    </div>
  )
}
