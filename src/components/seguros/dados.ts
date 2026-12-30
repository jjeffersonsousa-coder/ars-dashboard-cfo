import { HeartPulse, Home, Plane, Laptop, Car, Phone, MessageCircle, Mail } from "lucide-react"

// Resumo das perguntas mais comuns. A regra completa vem do manual (SFM 1 a 5).
export const SEGUROS = [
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

export const CONTATOS = [
  { nome: "SPA · capitais", valor: "4062-0771", href: "tel:40620771", icon: Phone },
  { nome: "SPA · demais cidades", valor: "0800-727-0771", href: "tel:08007270771", icon: Phone },
  { nome: "Emergência e WhatsApp SPA", valor: "(61) 98277-4300", href: "https://wa.me/5561982774300", icon: MessageCircle },
  { nome: "Assistência 24h · seguradora", valor: "0800-701-4028", href: "tel:08007014028", icon: Phone },
  { nome: "Seguro viagem · Suzana Santos", valor: "Enviar e-mail", href: "mailto:suzana.santos@adventistas.org", icon: Mail },
]
