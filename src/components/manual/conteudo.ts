// Conteúdo conversado de cada página. Valores ligados ao FPE se atualizam sozinhos.
import { parametros, manual } from "@/data/manual"

export const rs = (n: number) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const F = parametros.fpe
const p = (x: number) => rs(F * x)

export type Item = [string, string, string?]
export type Bloco =
  | { t: "texto"; h: string; x: string }
  | { t: "cards"; h: string; itens: Item[] }
  | { t: "passos"; h: string; itens: Item[] }
  | { t: "escolha"; h: string; itens: Item[] }
  | { t: "simnao"; h: string; sim: string[]; nao: string[]; titulos?: [string, string] }
  | { t: "barras"; h: string; itens: [string, number, string?, { linhas: Item[]; nota?: string }?][] }
  | { t: "calc"; h: string; rotulo: string; pct: number; max: number; inicial: number; nota?: string; orcamentos?: boolean }
  | { t: "tabela"; h: string; itens: Item[] }
  | { t: "aviso"; x: string }
  | { t: "mudanca" }

export type Pagina = { chamada: string; blocos: Bloco[] }

const texto = (id: string) => manual.topicos.find(t => t.id === id)!.texto

// Mensalidades: uma escolha por unidade, a partir da tabela do manual.
const unidades: Item[] = []
for (const l of texto("mensalidades")) {
  if (l.startsWith("Unidade ")) unidades.push([l.slice(8), "Manhã / tarde", ""])
  else if (l.startsWith("• ") && unidades.length) unidades[unidades.length - 1][2] += l.slice(2) + "\n"
}

export const PAGINAS: Record<string, Pagina> = {
  mensagem: { chamada: "Que bom ter você aqui. Comece por estas datas e valores.", blocos: [
    { t: "texto", h: "Do tesoureiro para você", x: "“Tudo, porém, seja feito com decência e ordem” (1 Coríntios 14.40). Este manual ajuda você a usar corretamente os recursos sagrados, conhecer seus direitos e deveres e receber o suporte necessário para o ministério. — Pr. Lucas Rodrigues, Tesoureiro CFO da ARS" },
    { t: "cards", h: "Os números do ano", itens: [["FPE", p(1), "Fator Padrão de Escala"], ["Diária", p(.023), "2,3% do FPE"], ["Diária do escritório", p(.02), "2% do FPE"], ["Diária do obreiro bíblico", p(.015), "1,5% do FPE"]] },
    { t: "passos", h: "Seu mês em datas", itens: [["Até dia 10", "Envie o relatório fixo."], ["Até dia 15", "Envie os relatórios de viagem. Depois disso, ficam para o mês seguinte."], ["Quintas, até dia 20", "Pagamento das viagens."], ["Dia 30 ou 31", "Pagamento do relatório fixo."], ["Último dia útil", "Subsistência (salário)."], ["Em até 30 dias", "Acerte adiantamentos, ou o valor é debitado na sua conta."]] },
    { t: "escolha", h: "Comeu em viagem autorizada? Veja o que relatar", itens: [["1 refeição paga", "½ diária"], ["2 ou mais refeições", "1 diária"], ["Refeição oferecida pelo hotel ou organização", "Não relata"]] },
    { t: "aviso", x: "Pastor não é autônomo perante a lei: não use Livro Caixa no Imposto de Renda. As notas de adiantamento não devem ter CPF, e sim o CNPJ das Igrejas: 30.097.554/0169-70." },
  ] },

  ae1: { chamada: "Seu filho estuda em escola adventista? É mais simples do que parece.", blocos: [
    { t: "passos", h: "Como funciona na escola adventista", itens: [["A escola dá a bolsa", "Bolsa institucional, desde 01/2025."], ["Você não paga boleto", "Nem lança no relatório de ajuda de custo."], ["Acerto interno", "Entre a instituição de ensino e o Campo onde você trabalha."]] },
    { t: "simnao", h: "O que entra e o que não entra", titulos: ["Pode receber", "Não há bolsa para"], sim: ["Filhos dependentes em instituições adventistas", "Escola não adventista, se não houver adventista na cidade onde vivem os pais"], nao: ["Pós-graduação", "Computação, academia, ginástica, natação", "Dança, pintura, artes marciais", "Idiomas e reforço particular", "Matérias extras com custo à parte"] },
    { t: "aviso", x: "Com a bolsa da instituição adventista, a entidade onde você serve não concede outro benefício educacional." },
  ] },
  ae2: { chamada: "Sem escola adventista por perto? Veja o caminho.", blocos: [
    { t: "passos", h: "Passo a passo", itens: [["O Campo estuda a região", "Compara ensino e preços das escolas."], ["A Comissão vota o limite", "Pode variar de uma região para outra."], ["Contrato em nome da ARS", "A ARS é a responsável financeira; boletos e notas saem em nome dela."], ["Boleto pelo DRACMA", "Você envia e a entidade paga."], ["Passou do limite?", "A diferença é descontada da sua subsistência ou salário."], ["Sem relatório", "Não lance reembolso na ajuda de custo."]] },
  ] },
  ae3: { chamada: "As regras de ouro da educação básica.", blocos: [
    { t: "cards", h: "Guarde isto", itens: [["Idade limite", "20 anos", "Bolsa até o mês em que completar"], ["Escolha da escola", "Adventista primeiro", "Se houver na cidade dos pais, não há bolsa para outra"]] },
    { t: "aviso", x: "Exceção: curso técnico de nível médio que nenhuma instituição da União ofereça. O limite da bolsa é definido pela Comissão Interna." },
  ] },
  ae4: { chamada: "Preparando para o vestibular? A ajuda começa aqui.", blocos: [
    { t: "cards", h: "Os limites", itens: [["A bolsa vai até", "75%", "do valor pago"], ["Por no máximo", "4 semestres", "contam no total de semestres da bolsa"], ["Valor-base", "R$ 1.584,17", "curso de enfermagem (voto DSA 2025-017)"], ["Hospedagem e alimentação", "R$ 2.645,85", "só se não houver curso na cidade, com aprovação prévia"]] },
    { t: "aviso", x: "No SIGA, use a verba 72610 – Aux. Educ. Superior e Cursinho." },
  ] },
  ae5: { chamada: "Faculdade adventista: a maior bolsa.", blocos: [
    { t: "escolha", h: "Seu filho é interno ou externo?", itens: [["Interno", "Até 75%", "De matrícula, ensino e pensionato na habitação mais econômica."], ["Externo", "Até 75%", "De matrícula e ensino. Não há bolsa para pensão e alojamento."]] },
    { t: "calc", h: "Simule a bolsa", rotulo: "Custo que entra na bolsa", pct: .75, max: 8000, inicial: 2000, nota: "Simulação pelo percentual máximo." },
    { t: "aviso", x: "No SIGA, use a verba 72610 – Aux. Educ. Superior e Cursinho." },
  ] },
  ae6: { chamada: "Faculdade fora da rede: veja em qual caso você está.", blocos: [
    { t: "escolha", h: "Onde fica a faculdade adventista que tem o curso?", itens: [["Perto (até 1.500 km)", "Até 50%", "Do valor real pago ou o teto da DSA, o que for menor. Exige voto da Comissão Diretiva."], ["A mais de 1.500 km e é mais barata", "Até 75%", "Do valor real de matrícula e ensino, enquanto o aluno morar com os pais."], ["A mais de 1.500 km e é mais cara que o teto", "Auxílio especial de até 75%", `Base limitada a ${p(1.2)} sem pensionato e ${p(1.5)} com pensionato.`]] },
    { t: "cards", h: "Valores de referência", itens: [["Curso equivalente", "R$ 1.681,31", "matrícula e ensino"], ["Pensionato", "R$ 2.892,40"], ["Vai até", "25 anos", "renovação semestral"], ["Medicina", "12 semestres", "14 em universidade adventista na DSA; Odontologia na UAP: 11"]] },
    { t: "simnao", h: "A bolsa para quando", titulos: ["Contam nos semestres", "Cessa automaticamente"], sim: ["Cursinho com bolsa", "Repetições por reprovação", "Curso anterior trocado por vocação"], nao: ["Terminar o curso ou usar todas as bolsas", "Completar 25 anos (pode estender até 2 semestres, se foi voluntário)", "Deixar de ser dependente", "Deixar de ser membro da igreja"] },
    { t: "aviso", x: "Não há bolsa para um segundo curso. Em universidade gratuita, apresente declaração de matrícula a cada semestre." },
  ] },
  ae7: { chamada: "Sonhando com Medicina? Entenda os caminhos.", blocos: [
    { t: "escolha", h: "Onde o seu filho vai estudar?", itens: [["Medicina no UNASP", "Até 75%", "De matrícula e mensalidade. Pensionato: até 75%, com voto, se não morar com os pais nem na cidade deles."], ["Não passou no UNASP e foi para outra", "Até 75%", "Com análise e voto, limitado ao valor do curso no UNASP (R$ 10.949,00)."], ["Curso em instituição não adventista", "Até 75%", "Limitado a R$ 10.949,00. Pensionato de referência: R$ 2.899,00."]] },
    { t: "aviso", x: "Valores de referência da agenda COF 2027." },
  ] },
  ae8: { chamada: "Um instrumento ou canto: a gente ajuda a desenvolver o talento.", blocos: [
    { t: "cards", h: "O auxílio", itens: [["Reembolso", "50%"], ["Por até", "20 semestres"], ["Idade mínima", "4 anos", "e matriculado em uma escola"], ["Por vez", "1 instrumento", "ou canto"]] },
    { t: "passos", h: "Onde estudar, nesta ordem", itens: [["Instituição adventista", "É a primeira opção."], ["Professor adventista", "Se não houver instituição."], ["Instituição não adventista", "Só se não houver as anteriores. Limite: a mensalidade da Escola de Música do IPAE (R$ 325,00 em 2026)."]] },
    { t: "calc", h: "Simule na Escola de Música", rotulo: "Valor pago na aula", pct: .5, max: 800, inicial: 300 },
    { t: "aviso", x: "Verba 72580 no SIGA. Vale enquanto o filho for dependente e receber auxílio educacional. Não se aplica a aspirantes." },
  ] },
  mensalidades: { chamada: "Quanto custa em cada colégio da ARS.", blocos: [
    { t: "escolha", h: "Escolha a unidade", itens: unidades },
    { t: "aviso", x: "Cidade sem colégio adventista: o limite é a mensalidade do mesmo segmento na unidade mais próxima da sua casa." },
  ] },

  atl1: { chamada: "Seu carro a serviço da missão.", blocos: [
    { t: "escolha", h: "Qual é a sua função?", itens: texto("atl1").map(l => l.match(/^• (.+?): ([\d.]+ km) – (R\$ [\d.,]+)$/)).filter(m => m !== null).map(m => [m[1], m[3], `Pacote de ${m[2]} por mês`] as Item) },
    { t: "cards", h: "O que o valor cobre", itens: [["Depreciação", "100 meses", "de um veículo médio"], ["Uso", "Combustível", "óleo, pneus e pequenas manutenções"], ["Documentos", "IPVA", "e licenciamento"]] },
    { t: "simnao", h: "Regras do veículo", titulos: ["Precisa", "Atenção"], sim: ["Ser de sua propriedade legal", "Você estar habilitado"], nao: ["Pode ficar sem veículo por até 10 dias", "Mais de 30 dias sem veículo: a km é proporcional aos dias com o carro"] },
    { t: "aviso", x: "Litro de referência: R$ 6,38, sujeito a variação mensal. Parte vai no relatório de ajuda de custo e parte no cartão de benefícios." },
  ] },
  atl2: { chamada: "Vai viajar a serviço? Vá tranquilo.", blocos: [
    { t: "escolha", h: "Quantas pessoas no carro?", itens: [["Só eu (autorizado)", "R$ 0,99 por km"], ["Eu + 1 colega", "R$ 1,14 por km"], ["Eu + 2 ou mais", "R$ 1,29 por km"]] },
    { t: "passos", h: "Para relatar", itens: [["Peça autorização", "Relatório de viagem só com autorização do Campo."], ["Guarde as notas", "Combustível de 5 dias antes até 5 dias depois."], ["Envie pelo SIGA", "Com todos os anexos. Diárias não exigem comprovação."]] },
    { t: "simnao", h: "Precisa de autorização prévia?", titulos: ["Já autorizado", "Não use sem autorização"], sim: ["Visitação: até 4 diárias por mês, não cumulativas", "Concílio Pastoral", "Convocações do Campo"], nao: ["Ajudar em outro distrito a pedido de colegas ou membros", "Buscar materiais na Associação ou ir por motivo particular", "Encontros e treinamentos de departamentos"] },
    { t: "aviso", x: "Em eventos do Campo, siga a caravana definida. Combustível de referência no manual: R$ 6,01." },
  ] },
  atl3: { chamada: "Férias especiais para rever os seus.", blocos: [
    { t: "cards", h: "Você tem direito se", itens: [["Status", "Outra união", "servindo na ARS"], ["Distância mínima", "2.800 km", "ou 1.400 km, como exceção"]] },
    { t: "escolha", h: "Escolha o plano", itens: [["Anual (12 meses)", "80%"], ["A cada 2 anos (24 meses)", "100%"]] },
    { t: "texto", h: "Menos de 2.800 km?", x: "Aplica-se regra de três. Exemplo: 2.100 km no plano anual dá (2.100 × 80) ÷ 2.800 = 60%. Indo de carro, o limite é o orçamento da passagem aérea." },
    { t: "aviso", x: "Procure a tesouraria com pelo menos 3 meses de antecedência, para orçamento e voto." },
  ] },
  atl4: { chamada: "Na hora da perda, você não está sozinho.", blocos: [
    { t: "cards", h: "Despesas do funeral", itens: [["Reembolso", "até 75%", "das despesas líquidas"], ["Limite", p(2.5), "2,5 FPE"], ["Para", "você, cônjuge e filhos", "menores de 18, solteiros e dependentes"]] },
    { t: "escolha", h: "Viagem para o funeral (pai, mãe, filho ou irmão): qual a distância?", itens: [["Até 1.400 km", "Até 75%"], ["De 1.400 a 2.799 km", "Proporcional", "Regra de três direta."], ["2.800 km ou mais", "Até 100%", "Dentro do território da DSA."]] },
    { t: "aviso", x: "Na ARS há seguro de vida pela SPA: acione a seguradora imediatamente." },
  ] },
  atl5: { chamada: "Mudando de casa? Organize-se com este roteiro.", blocos: [
    { t: "cards", h: "O que você recebe", itens: [["Viagens", "2 idas", "para definir a casa e a definitiva"], ["Hotel", "até 10 diárias", "para a família"], ["Depreciação", "pela distância", "da mudança"]] },
    { t: "barras", h: "Alimentação: até 10 dias", itens: [["Obreiro", 100, "1 diária"], ["Cônjuge", 50, "½ diária"], ["Cada filho dependente", 25, "¼ de diária"]] },
    { t: "passos", h: "Não esqueça", itens: [["Liste os itens", "Planilha do Campo com valores, para o seguro."], ["Guarde os comprovantes", "Hotel e alimentação com seu CPF."], ["Confira na entrega", "Depois não dá para comprovar danos do trajeto."]] },
  ] },

  mudanca: { chamada: "Quanto vou receber na mudança? Faça a conta.", blocos: [{ t: "mudanca" }] },

  adp1: { chamada: "Livros e equipamentos para servir melhor.", blocos: [
    { t: "cards", h: "Seu limite no ano", itens: [["Limite anual", p(.85), "85% do FPE"], ["Computador ou tablet", p(1.1), "fora do limite anual, a cada 4 anos"]] },
    { t: "escolha", h: "O que você quer comprar?", itens: texto("adp1").map(l => l.match(/^• (.+?): (R\$ [\d.,]+)(?: · (.+))?$/)).filter(m => m !== null).map(m => [m[1], m[2], m[3] ? `Permanece com você por ${m[3]}` : ""] as Item) },
    { t: "simnao", h: "Vale e não vale", sim: ["Itens novos, comprados no país onde você serve", "Livros e revistas profissionais, inclusive digitais", "Uniforme de gala do MJ e Desbravadores (distritais, a cada 36 meses)"], nao: ["Lições, meditações e materiais devocionais", "Viagens, eventos e congressos", "Manutenção do equipamento"] },
    { t: "aviso", x: "Proteja o equipamento na SPA. Se comprar computador com esta ajuda, reserve ao menos 10% do limite anual para livros." },
  ] },
  uniforme: { chamada: "Bem vestido para representar a Igreja.", blocos: [
    { t: "escolha", h: "Sua função", itens: [["Administração", p(.3), "por ano"], ["Departamentais e tesoureiros assistentes", p(.25), "por ano"]] },
    { t: "cards", h: "O que pode comprar", itens: [["Traje", "Costume ou blazer"], ["Peças", "Camisa e calça", "social ou sarja"], ["Calçado", "Sapato", "social ou sport fino"]] },
  ] },

  ams1: { chamada: "Sorriso em dia para você e sua família.", blocos: [
    { t: "escolha", h: "Qual é o tratamento?", itens: [["Tratamentos e próteses", "75%", `Limite de ${p(2)} por pessoa/ano.`], ["Aparelho ortodôntico", "50%", `Manutenção: 75%. Limite de ${p(1.5)} por família/ano.`], ["Implante", "75%", `Limite de ${p(2)} por pessoa/ano.`]] },
    { t: "calc", h: "Simule tratamento, prótese ou implante", orcamentos: true, rotulo: "Valor do tratamento", pct: .75, max: 10000, inicial: 1000 },
    { t: "aviso", x: "Aspirantes ao ministério têm metade dos limites (agenda COF)." },
  ] },
  ams2: { chamada: "Enxergar bem faz parte do ministério.", blocos: [
    { t: "cards", h: "O auxílio", itens: [["Reembolso", "75%", "armação e lentes"], ["Limite anual por pessoa", p(.65), "65% do FPE"], ["Exige", "Receita atual"]] },
    { t: "calc", h: "Simule seus óculos", orcamentos: true, rotulo: "Armação + lentes", pct: .75, max: 5000, inicial: 800 },
    { t: "passos", h: "Para receber", itens: [["Pegue a nota", "Com o CPF de quem vai usar."], ["Lance no relatório", "Verba 72421."], ["Anexe", "Nota ou cupom e a receita."]] },
    { t: "aviso", x: "Aspirantes: reembolso de 75% a partir do 25º mês, com metade do limite anual (32,5% do FPE)." },
  ] },
  ams3: { chamada: "Precisou de remédio? Veja como ser reembolsado.", blocos: [
    { t: "cards", h: "O essencial", itens: [["Reembolso", "até 75%"], ["Sem receita nem autorização", "até " + p(.05), "5% do FPE"], ["Prazo do comprovante", "6 meses", "no máximo"], ["Receita contínua", "renovar em 12 meses"]] },
    { t: "calc", h: "Simule o reembolso", rotulo: "Gasto na farmácia", pct: .75, max: 3000, inicial: 300 },
    { t: "simnao", h: "Entra ou não entra?", sim: ["Medicamentos em geral", "Vitaminas, minerais e ácido fólico (com receita)", "Terapia hormonal", "Vacinas não oferecidas na rede pública", "Órteses e peças ortopédicas", "Medidor de pressão, glicose, nebulizador"], nao: ["Estética, cremes, protetor solar, higiene", "Homeopatia, acupuntura e alternativos", "Polivitamínicos, dietéticos, adoçantes", "Contraceptivos e tratamento de infertilidade", "Fraldas e materiais de curativo"] },
    { t: "passos", h: "A receita precisa ter", itens: [["Data e prazo", "Data da consulta e tempo de uso."], ["Assinatura", "Pode ser digital."], ["Registro", "Número no conselho profissional."]] },
  ] },
  ams4: { chamada: "Precisou se tratar longe de casa?", blocos: [
    { t: "cards", h: "Quando vale", itens: [["Distância", "mais de 50 km"], ["Motivo", "sem cobertura", "não vale preferência pessoal"]] },
    { t: "passos", h: "Siga a ordem", itens: [["Ligue para o PROASA", "(61) 3701-1800, para saber se há cobertura do deslocamento."], ["Sem cobertura?", "Peça autorização prévia à administração."], ["Lance no mensal", "Verba 72832, com comprovantes."]] },
    { t: "escolha", h: "Como você vai?", itens: [["Carro próprio", "10% do litro por km", "Reembolsa até 75%. Leve cupom fiscal e declaração do médico."], ["Outro transporte", "até 75%", "Do valor gasto. Avião: bilhete e embarque."], ["Com acompanhante", "Só com laudo", "Não se aplica em carro próprio."]] },
  ] },

  sfm1: { chamada: "Proteção para quem você ama.", blocos: [
    { t: "simnao", h: "O que está coberto, 24 horas", titulos: ["Coberto", "Atenção"], sim: ["Morte natural ou acidental", "Invalidez permanente ou parcial", "Perda de membro ou mutilação"], nao: ["Cônjuge e filhos fora da apólice precisam ser contratados à parte", "Filhos são dependentes até 18 anos"] },
    { t: "escolha", h: "Capital segurado por função", itens: texto("sfm1").map(l => l.match(/^• (.+?): (R\$ .+|10%.+)$/)).filter(m => m !== null).map(m => [m[1], m[2]] as Item) },
    { t: "aviso", x: "Filho maior de 18 com bolsa: peça a ele que preencha a proposta enviada pelo RH. O custo é da organização." },
  ] },
  sfm2: { chamada: "Sua casa protegida, da organização ou alugada.", blocos: [
    { t: "cards", h: "Coberturas", itens: [["Incêndio", "R$ 450.000,00", "também raio e explosão"], ["Roubo e furto", "R$ 10.000,00", "qualificado, dentro de casa"], ["Vendaval", "R$ 10.000,00"], ["Danos elétricos", "R$ 7.500,00"], ["Vidros", "R$ 5.000,00"], ["Resp. civil", "R$ 3.000,00", "danos a terceiros"]] },
    { t: "passos", h: "Aconteceu um sinistro?", itens: [["Registre no aplicativo", "Imediatamente, com os documentos."], ["Faça o B.O.", "Em seu nome, descrevendo bens e valores."], ["Avise a tesouraria", "Para acompanhar."]] },
    { t: "aviso", x: "Mudou de endereço? Avise o DP e envie o comprovante. Guarde notas e fotos dos seus bens." },
  ] },
  sfm3: { chamada: "Vai para fora do país? Embarque protegido.", blocos: [
    { t: "passos", h: "Antes de viajar", itens: [["Voto de saída", "Toda saída do país precisa de voto da Comissão Diretiva."], ["E-mail 10 dias antes", "suzana.santos@adventistas.org, com data e trecho."], ["Seguro SPA", "Obrigatório para obreiros, funcionários e dependentes."]] },
    { t: "escolha", h: "Quem paga o seguro? Escolha o tipo de viagem", itens: [["Trabalho", "100% organização"], ["Particular (obreiro e família)", "50% / 50%", "Metade organização, metade obreiro."], ["Férias especiais", "80% ou 100%", "Conforme o plano de 12 ou 24 meses."], ["Particular (funcionário)", "100% funcionário"], ["Estudo autorizado", "100% organização"], ["Filhos estudando fora", "100% obreiro"]] },
    { t: "aviso", x: "Viaja com frequência? Contrate o Executive Travel (anual). EUA e Canadá exigem seguro separado." },
  ] },
  sfm4: { chamada: "Notebook e celular de trabalho sempre segurados.", blocos: [
    { t: "escolha", h: "Compare os planos", itens: [["Básico", "Essencial", "Roubo e furto, incêndio, explosão, danos elétricos e queda."], ["Completo (a organização paga)", "Recomendado", "O básico + defeitos fora da garantia, líquidos, bateria e outros riscos. Até 5 anos de uso."], ["Franquia Zero", "Sem franquia", "Completo sem franquia na maioria dos casos. Você paga a diferença. Até 5 anos de uso."]] },
    { t: "cards", h: "A organização segura até", itens: [["Smartphone", "R$ 5.775,00"], ["Notebook", "R$ 8.470,00"]] },
    { t: "passos", h: "Deu problema?", itens: [["Abra no app SPA DSA", "Fotos, dois orçamentos e descrição."], ["Roubo ou furto", "Anexe o B.O."], ["Espere autorizar", "Conserto antes da autorização não é reembolsado."]] },
    { t: "aviso", x: "Comprou? Inclua o equipamento no seguro na hora, pelo aplicativo." },
  ] },
  sfm5: { chamada: "Antes de sair da concessionária, segure o carro.", blocos: [
    { t: "cards", h: "Prazos", itens: [["Abrir sinistro", "15 dias"], ["Concluir", "6 meses"], ["Permanência mínima", "6 meses"], ["Sinistros por ano", "3", "o 4º é todo seu"]] },
    { t: "escolha", h: "Qual sinistro é este no período de 12 meses?", itens: [["1º", "10% da cobertura", "ou 3 parcelas mensais de franquia"], ["2º", "15% da cobertura", "ou 4,5 parcelas"], ["3º", "20% da cobertura", "ou 6 parcelas"], ["4º em diante", "Toda a despesa"]] },
    { t: "passos", h: "Bateu o carro?", itens: [["Ligue", "4062-0771 (capitais) ou 0800-727-0771. WhatsApp: (61) 98277-4300."], ["Abra a ocorrência", "Aguarde a autorização, em geral 48h."], ["Conserte e envie as notas", "O pagamento é por reembolso."]] },
    { t: "simnao", h: "Cobre ou não cobre?", sim: ["Guincho até 500 km, 5 vezes em 12 meses", "Assistência 24h: 0800-701-4028"], nao: ["Falha mecânica ou elétrica", "Pneus e suspensão por buraco", "Uso comercial ou aplicativo", "Condutor não habilitado"] },
    { t: "aviso", x: "Nunca conserte antes da autorização nem negocie por fora com terceiros." },
  ] },

  oa1: { chamada: "Uma ajuda que acompanha seu filho crescer.", blocos: [
    { t: "escolha", h: "Qual a situação do seu filho?", itens: [["Até 9 anos", p(.03), "3% do FPE"], ["De 9 a 18 anos", p(.05), "5% do FPE"], ["Até 9, com bolsa em escola da Igreja", p(.01), "1% do FPE"], ["9 a 18, com bolsa em escola da Igreja", p(.03), "3% do FPE"]] },
    { t: "cards", h: "Bom saber", itens: [["Pagamentos", "13 por ano"], ["Começa", "com a certidão", "entregue ao RH"], ["Casal de obreiros", "1 benefício", "para o de maior função"]] },
    { t: "aviso", x: "O salário-família legal é descontado desta ajuda. Filho solteiro com deficiência reconhecida antes dos 18 continua recebendo." },
  ] },

  rh1: { chamada: "Cuidando hoje da sua aposentadoria.", blocos: [
    { t: "escolha", h: "Conheça os planos", itens: [["BETA", "Solteiro 7,68% · casado 10,48%", "A patrocinadora contribui com 2,65% do salário."], ["GAMA", "Você: 2% a 14%", "A patrocinadora dá 1%. Ajuda na casa própria; resgate após 15 anos."], ["ALPHA (fechado)", "5,48% + 17,19%", "Você e a patrocinadora. Sem novas adesões."]] },
    { t: "passos", h: "Empréstimo consignado IAJA", itens: [["Simule", "No RH ou no aplicativo."], ["Formalize", "E-mail à Tesouraria, com valor, parcelas e plano."], ["Assine digitalmente", "Até dia 10: depósito dia 15. Até dia 20: último dia útil."]] },
    { t: "cards", h: "Regras do empréstimo", itens: [["Parcela máxima", "30%", "do salário"], ["Contribuição", "5 anos"], ["Ativos", "1 por vez"]] },
    { t: "texto", h: "Resgate do GAMA", x: "Envie e-mail ao DP informando se renova ou cancela o plano. Pedidos até dia 20 são depositados no último dia útil. Extrato: iaja.adventistas.org ou app IAJA." },
  ] },
  rh2: { chamada: "Sua saúde e a da família em boas mãos.", blocos: [
    { t: "passos", h: "Quer reembolso? Comece pelo protocolo", itens: [["Peça autorização", "reembolso@proasa.org.br ou (61) 3701-0955."], ["Guarde o protocolo", "Sem ele não há reembolso."], ["Envie os documentos", "Formulário do site, recibo ou nota, em até 12 meses."], ["Receba", "Em até 30 dias, na conta do titular."]] },
    { t: "cards", h: "Emergência, feriado ou fim de semana", itens: [["TIM", "(61) 98104-1318"], ["VIVO", "(61) 99942-3291"]] },
    { t: "simnao", h: "Tem direito quem", titulos: ["Precisa", "Lembre-se"], sim: ["Ter protocolo e estar sem carência", "Não ter rede a até 70 km, ou ser urgência comprovada", "Procedimento do Rol da ANS"], nao: ["Terapias: informar número e datas das sessões", "Exames: anexar pedido ou laudo", "No IR, declarar só o que não foi reembolsado"] },
    { t: "texto", h: "Acesso", x: "Site: proasa.org.br/beneficiarios ou app PROASA Saúde. Troque a senha inicial assim que entrar." },
  ] },
  rh3: { chamada: "É aqui que você envia seus relatórios.", blocos: [{ t: "passos", h: "Como entrar no SIGA", itens: [["Acesse", "siga.sdasystems.org"], ["Entre", "E-mail do cadastro e a senha recebida."], ["Esqueceu?", "Clique em “Esqueci minha senha” e em LEMBRAR."]] }] },
  rh4: { chamada: "Contracheque e dados na sua mão.", blocos: [{ t: "passos", h: "Primeiro acesso ao RH On Line", itens: [["Informe o CPF", "Na tela de entrada."], ["Clique em esqueci a senha", "Uma senha chega no seu e-mail."], ["Dificuldade?", "Fale com o RH."]] }] },
  rh5: { chamada: "Antes de pegar empréstimo, compare.", blocos: [
    { t: "cards", h: "Consignado Santander", itens: [["Desconto em folha", "Não há"], ["Juros", "costumam ser maiores", "que os do IAJA"], ["Parcela máxima", "30%", "somando IAJA e seguros"], ["Ativos", "1 por vez"]] },
    { t: "aviso", x: "Simule primeiro no IAJA. Empréstimo é para investimento, não para a manutenção do mês." },
  ] },

  oig1: { chamada: "Compras da igreja sem dor de cabeça.", blocos: [
    { t: "passos", h: "O caminho certo", itens: [["Orçamento", "Análise prévia pelo site da tesouraria de igrejas."], ["Voto", "Investimentos precisam da Comissão Diretiva."], ["Compra", "Pela tesouraria ou pessoa autorizada."], ["Reembolso", "Prefira reembolso a adiantamento."]] },
    { t: "aviso", x: "Precisou de adiantamento? Assine a saída de caixa e acerte em no máximo 15 dias." },
  ] },
  oig2: { chamada: "O pastor ao lado da administração da igreja.", blocos: [
    { t: "passos", h: "Rotina", itens: [["Toda semana", "Feche remessas e deposite."], ["1º sábado do mês", "Prazo para encerrar o mês anterior."], ["Todo mês", "Preste contas (no máximo a cada 2 meses)."]] },
    { t: "simnao", h: "Faça e evite", titulos: ["Faça", "Evite"], sim: ["Orçamento equilibrado, com fundo de reserva", "Contagem com dois diáconos e o tesoureiro", "Compras no CNPJ 30.097.554/0169-70", "Incentivar o app 7me", "Acompanhar o seguro e o relatório de auditoria"], nao: ["Dinheiro em caixa além do pequeno fixo", "Receber ou pagar sem registrar", "Direcionamento de ofertas"] },
    { t: "aviso", x: "Subvenções só são liberadas a igrejas com remessas e débitos em dia." },
  ] },
  oig3: { chamada: "Comprar, construir ou reformar: planeje antes.", blocos: [{ t: "passos", h: "Antes de qualquer obra ou compra", itens: [["Planejamento financeiro", "Antes de comprar terreno, construir ou reformar."], ["Jurídico e Patrimônio", "Analisam a documentação do imóvel."], ["Arquitetura e Tesouraria", "Aprovam o projeto."], ["Prefeitura", "Aprovação e licenças antes de começar."]] }] },
  oig4: { chamada: "Chegou IPTU na igreja? Não pague ainda.", blocos: [
    { t: "escolha", h: "O que chegou?", itens: [["Boleto de IPTU", "Não pague", "Igreja escriturada tem imunidade. Encaminhe ao Campo para o requerimento."], ["Taxa de lixo ou limpeza", "Precisa pagar", "Salvo isenção da Prefeitura."]] },
  ] },
  oig5: { chamada: "Zelador registrado: cuidado com quem cuida.", blocos: [
    { t: "cards", h: "Jornada parcial", itens: [["Salário", "proporcional", "à jornada"], ["Hora (2025)", "R$ 11,09", "acordo coletivo"]] },
    { t: "simnao", h: "Por que registrar", titulos: ["Garante ao zelador", "INSS complementar"], sim: ["FGTS, seguro-desemprego, salário-família", "Licença maternidade e aposentadoria", "Seguro contra acidentes de trabalho"], nao: ["A igreja não é obrigada a pagar o complemento", "Quem recebe menos que o salário mínimo deve complementar para ter os benefícios"] },
  ] },
  oig6: { chamada: "Ninguém começa antes da carteira assinada.", blocos: [
    { t: "passos", h: "Como contratar", itens: [["Peça os documentos", "dp.ars@adventistas.org, antes de começar."], ["Envie ao Campo", "Com a ata do voto, dias e horas por semana."], ["Todo mês", "No 1º dia útil: folha de ponto e ficha de EPI."]] },
    { t: "aviso", x: "Sem registro, um acidente não tem cobertura do INSS e a despesa fica com a igreja local." },
  ] },
  oig7: { chamada: "Obreiro bíblico: comece do jeito certo.", blocos: [
    { t: "passos", h: "Passo a passo", itens: [["Autorização", "Peça à administração o custeio pela igreja ou distrito."], ["Documentos", "Ao DP, com subsistência e auxílios."], ["Desligamento", "Avise o RH por escrito, imediatamente."]] },
    { t: "aviso", x: "Além do salário base há encargos. Peça a simulação ao DP antes de votar." },
  ] },
  oig8: { chamada: "Vai contratar um serviço? Consulte antes.", blocos: [
    { t: "escolha", h: "Quem vai fazer o serviço?", itens: [["Empresa (CNPJ)", "Exija nota fiscal", "Mão de obra de terceiros deve ser por pessoa jurídica habilitada."], ["Pessoa física", "Há retenções", "Desconte 11% de INSS e o IR pela tabela; a igreja recolhe 20% patronal. Nota avulsa com ISS (geralmente 5%)."], ["MEI (hidráulica, elétrica, pintura, alvenaria, carpintaria, manutenção, veículos)", "RPS + 20%", "A igreja recolhe 20% de INSS patronal."]] },
    { t: "passos", h: "Documentos (pessoa física e MEI)", itens: [["Até dia 20", "Nota fiscal do prestador."], ["Até dia 25", "Formulário de RPS, RG, CPF, PIS/NIT e comprovante de pagamento."], ["Pagamento", "Transferência só na conta do próprio prestador, salvo autorização de próprio punho."]] },
    { t: "aviso", x: "Antes de contratar, peça a análise fiscal em tesourariadeigrejas.org.br." },
  ] },
  oig9: { chamada: "Calendário de revisão das igrejas.", blocos: [{ t: "aviso", x: "A tabela de 2026 não pôde ser lida no PDF. Envie o calendário de 2027 em planilha para aparecer aqui." }] },

  jur1: { chamada: "Contrato? Primeiro o Jurídico.", blocos: [{ t: "passos", h: "Sempre assim", itens: [["Envie ao Jurídico", "Para análise e parecer."], ["Aguarde", "Não assine antes."], ["Assinatura", "Somente a Administração do Campo."]] }] },
  jur2: { chamada: "Compra, venda ou doação de imóvel.", blocos: [
    { t: "passos", h: "Roteiro", itens: [["Avise a Administração", "Nenhuma negociação sem ciência dela."], ["Reúna documentos", "Inteiro teor, ônus e ações, débitos municipais e documentos dos vendedores."], ["Consulte a Prefeitura", "Veja se o local permite uma igreja."], ["Jurídico e autorização", "Antes de fechar."]] },
    { t: "aviso", x: "Dê preferência a imóveis registrados em cartório." },
  ] },
  jur3: { chamada: "Alugando? Fotografe tudo antes de entrar.", blocos: [{ t: "passos", h: "Na locação", itens: [["Contrato ao Jurídico", "Com os termos negociados."], ["Vistoria de entrada", "Confira o laudo e conteste na hora, com fotos."], ["Sem vistoria?", "Fotografe e filme antes de usar e envie ao Jurídico."]] }, { t: "aviso", x: "Igreja que paga aluguel precisa de contrato registrado pelo Jurídico." }] },
  jur4: { chamada: "O que a igreja paga e o que não paga.", blocos: [{ t: "escolha", h: "Qual é a cobrança?", itens: [["IPTU", "Imune", "Inclusive em imóveis alugados pela instituição. Se pagou ou recebeu boleto, avise o Jurídico."], ["Taxa de lixo (TCRS)", "Pagar", "Taxas não entram na imunidade."]] }] },
  jur5: { chamada: "As contas da igreja no nome da igreja.", blocos: [{ t: "passos", h: "Como resolver", itens: [["Confira o titular", "Energia, água, internet e outras."], ["Outro nome?", "Procure o Jurídico para regularizar."], ["Segunda via", "Peça à Tesouraria de Igrejas."]] }] },
  jur6: { chamada: "Vai fazer um evento? Planeje com antecedência.", blocos: [{ t: "cards", h: "Cuidados", itens: [["Antecedência", "30 dias", "para eventos que exigem autorização"], ["Alvará", "consulte-nos", "o ofício é assinado pelo pastor distrital"], ["Vizinhança", "barulho e segurança", "respeite os limites"]] }] },
  jur7: { chamada: "Sua fé é um direito garantido.", blocos: [{ t: "passos", h: "Sofreu intolerância?", itens: [["Proteja as pessoas", "Segurança em primeiro lugar."], ["Registre a ocorrência", "Com o máximo de informações."], ["Busque o Jurídico", "Para o apoio necessário."]] }] },
  jur8: { chamada: "Cuidar dos dados e da imagem é cuidar das pessoas.", blocos: [{ t: "simnao", h: "Na prática", titulos: ["Faça", "Cuidado"], sim: ["Termo de adesão assinado pelos membros, com a secretaria", "Peça autorização antes de compartilhar fotos, inclusive de batismos"], nao: ["Publicar imagem sem consentimento", "Se alguém se recusar a assinar, fale com o Jurídico"] }] },
  jur9: { chamada: "Proteger vem antes de tudo.", blocos: [{ t: "aviso", x: "Em casos de abuso, contate imediatamente a Administração do Campo e o setor jurídico. Se houver risco imediato, ligue 190; para denunciar, Disque 100." }] },

  oin1: { chamada: "Imposto de Renda sem susto.", blocos: [
    { t: "simnao", h: "O que fazer e o que não fazer", titulos: ["Faça", "Nunca faça"], sim: ["Atualize a declaração de dependentes com o DP no começo do ano", "Declare como contribuinte individual, na condição de pastor"], nao: ["Usar Livro Caixa", "Equiparar o pastor a autônomo", "Omitir rendimentos tributáveis"] },
    { t: "aviso", x: "Base: REA E 12 15 S 9 b. O ministério pastoral não é atividade econômica ou comercial." },
  ] },
  oin2: { chamada: "Os dados que você sempre precisa.", blocos: [
    { t: "cards", h: "Associação Rio Sul", itens: [["CNPJ da ARS e chave PIX", "30.097.554/0276-62"], ["CNPJ das Igrejas", "30.097.554/0169-70", "exclusivo para igrejas locais"], ["Telefone", "(21) 2199-3500"], ["Bradesco", "Ag. 552 · C/C 102024-2"], ["Santander", "Ag. 1534 · C/C 13.000.994-7"], ["Inscrição municipal", "3157091", "estadual: isento"]] },
    { t: "texto", h: "Endereço", x: "Rua Sacramento Blake, 325 · Campo Grande · Rio de Janeiro-RJ · CEP 23.052-160" },
  ] },
  oin3: { chamada: "Áreas e contatos.", blocos: [{ t: "aviso", x: "A lista de contatos do PDF não pôde ser lida. Envie em planilha para aparecer aqui. Enquanto isso, veja “A quem devo procurar?”." }] },
  contatos: { chamada: "Tem uma dúvida? Toque no assunto.", blocos: [{ t: "escolha", h: "Sobre o que é?", itens: [["Relatórios, admissões, contracheque, zeladores, equipamentos (reembolso)", "Departamento Pessoal"], ["Seguros, igrejas, veículos, equipamentos", "Secretaria da Tesouraria"], ["Compra, venda e contratos de aluguel", "Departamento Jurídico"], ["Igreja local, 7me, voluntariado, contabilidade, DRACMA, descontos", "Tesouraria de Igrejas"], ["Manutenção e reajuste de aluguéis, hospedagem, translado", "Tesoureiro Assistente"]] }] },
  final: { chamada: "Ficou alguma dúvida? Fale com a gente.", blocos: [
    { t: "aviso", x: "Este manual é um resumo, de uso exclusivo da organização e de seus servidores, e pode mudar durante o ano por votos e decisões. Na dúvida, procure a tesouraria." },
    { t: "cards", h: "Administração", itens: [["Presidente", "Pr. Geovane Felix de Souza"], ["Secretário Executivo", "Pr. Jonas José Aguiar de Souza"], ["Tesoureiro/CFO", "Pr. Lucas Junio Rodrigues"]] },
  ] },
}

// Faixas de orçamento e voto da saúde (odontológico e oftalmológico): 20% e 30% do FPE.
export function orcamentos(valor: number) {
  if (valor <= F * .2) return { qtd: "1 orçamento", voto: "Sem voto prévio", faixa: `até ${p(.2)}` }
  if (valor <= F * .3) return { qtd: "2 orçamentos", voto: "Com voto prévio", faixa: `acima de ${p(.2)} até ${p(.3)}` }
  return { qtd: "3 orçamentos", voto: "Com voto prévio", faixa: `acima de ${p(.3)}` }
}
