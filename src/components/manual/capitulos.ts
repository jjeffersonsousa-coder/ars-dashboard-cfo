import { Home, School, Car, Laptop, HeartPulse, ShieldCheck, Gift, Users, Church, Gavel, Info, Sparkles } from "lucide-react"

// As três cores aprovadas, intercaladas entre os capítulos.
const AZUL = "#185FA5", VERDE = "#0F6E56", CORAL = "#993C1D"

export const CAPITULOS: Record<string, { icon: typeof Home; cor: string; sobre: string }> = {
  inicio: { icon: Sparkles, cor: AZUL, sobre: "Mensagem e prazos" },
  moradia: { icon: Home, cor: VERDE, sobre: "Aluguel, internet, energia" },
  educacao: { icon: School, cor: CORAL, sobre: "Bolsas e mensalidades" },
  transporte: { icon: Car, cor: AZUL, sobre: "Quilometragem, viagens, férias" },
  profissional: { icon: Laptop, cor: VERDE, sobre: "Livros, equipamentos, uniforme" },
  saude: { icon: HeartPulse, cor: CORAL, sobre: "Dentista, óculos, medicamentos" },
  seguros: { icon: ShieldCheck, cor: AZUL, sobre: "Vida, casa, carro, viagem" },
  outros: { icon: Gift, cor: VERDE, sobre: "Quota pais" },
  rh: { icon: Users, cor: CORAL, sobre: "IAJA, PROASA, empréstimo" },
  igrejas: { icon: Church, cor: AZUL, sobre: "Tesouraria e patrimônio" },
  juridico: { icon: Gavel, cor: VERDE, sobre: "Orientações legais" },
  info: { icon: Info, cor: CORAL, sobre: "Contatos e avisos" },
}
