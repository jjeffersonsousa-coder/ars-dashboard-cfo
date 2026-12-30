import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { USUARIOS_BASE, type Usuario } from "../../src/data/usuarios"
import { MENUS_ACESSO, permissao } from "../../src/lib/regras-acesso"

// o que o serviço precisa do armazenamento (Netlify Blobs no site, memória nos testes)
export interface Guarda {
  ler(chave: string): Promise<unknown>
  gravar(chave: string, valor: unknown, soSeNovo?: boolean): Promise<void>
  apagar(chave: string): Promise<void>
  listar(prefixo: string): Promise<string[]>
}
interface Evento { id: string; t: string; i: string; f: string; l: string; r: number[] }

const DIAS_SESSAO = 30
const json = (dados: unknown, status = 200) => Response.json(dados, { status, headers: { "Cache-Control": "no-store" } })
const falha = (status: number, erro: string) => json({ erro }, status)
const digitos = (v: unknown) => String(v ?? "").replace(/\D/g, "")
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const idValido = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{3,60}$/.test(v)

async function segredo(g: Guarda) {
  const atual = await g.ler("config/segredo")
  if (typeof atual === "string") return atual
  await g.gravar("config/segredo", randomBytes(32).toString("hex"), true)
  return String(await g.ler("config/segredo"))
}
const assinar = (dado: string, s: string) => createHmac("sha256", s).update(dado).digest("base64url")

async function criarToken(g: Guarda, id: string) {
  const dado = Buffer.from(JSON.stringify({ id, ate: Date.now() + DIAS_SESSAO * 864e5 })).toString("base64url")
  return `${dado}.${assinar(dado, await segredo(g))}`
}

async function lerUsuario(g: Guarda, id: string): Promise<Usuario | undefined> {
  return ((await g.ler(`usuarios/${id}`)) as Usuario | null) ?? USUARIOS_BASE.find(u => u.id === id)
}
async function todos(g: Guarda): Promise<Usuario[]> {
  const salvos = (await Promise.all((await g.listar("usuarios/")).map(c => g.ler(c)))).filter(Boolean) as Usuario[]
  return [...USUARIOS_BASE.filter(b => !salvos.some(s => s.id === b.id)), ...salvos]
}

async function quem(g: Guarda, req: Request): Promise<Usuario | null> {
  const [dado, assinatura] = (req.headers.get("x-ars-sessao") ?? "").split(".")
  if (!dado || !assinatura) return null
  const certa = Buffer.from(assinar(dado, await segredo(g))), veio = Buffer.from(assinatura)
  if (certa.length !== veio.length || !timingSafeEqual(certa, veio)) return null
  const { id, ate } = JSON.parse(Buffer.from(dado, "base64url").toString())
  if (ate < Date.now()) return null
  const u = await lerUsuario(g, id)
  return u?.ativo ? u : null
}

const publico = (u: Usuario) => ({ id: u.id, nome: u.nome, nivel: u.nivel, menus: u.menus, edita: u.edita ?? [] })

function conferirUsuario(b: Record<string, unknown>): Usuario | string {
  const conhecidos = (v: unknown) => MENUS_ACESSO.filter(m => Array.isArray(v) && v.includes(m.href)).map(m => m.href)
  const cpf = digitos(b.cpf), nivel = Number(b.nivel), nome = texto(b.nome, 120), dataNascimento = texto(b.dataNascimento, 10)
  if (!idValido(b.id)) return "Cadastro inválido."
  if (!nome) return "Escreva o nome."
  if (cpf.length !== 11) return "CPF inválido."
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataNascimento)) return "Data de nascimento inválida."
  if (![1, 2, 3, 4, 5, 6].includes(nivel)) return "Nível inválido."
  const menus = conhecidos(b.menus)
  return { id: b.id, nome, email: texto(b.email, 120), cpf, dataNascimento, nivel: nivel as Usuario["nivel"], ativo: b.ativo !== false, menus, edita: conhecidos(b.edita).filter(m => menus.includes(m)) }
}

function conferirEvento(b: Record<string, unknown>): Evento | string {
  const dia = (v: unknown): v is string => typeof v === "string" && /^2027-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v)
  const t = texto(b.t, 120)
  if (!idValido(b.id) || !t || !dia(b.i) || !dia(b.f) || b.f < b.i) return "Confira o nome e as datas do evento."
  return { id: b.id, t, i: b.i, f: b.f, l: texto(b.l, 100), r: [1, 2, 3, 4, 5, 6, 7, 8].filter(n => Array.isArray(b.r) && b.r.includes(n)) }
}

export async function atender(req: Request, g: Guarda): Promise<Response> {
  const url = new URL(req.url), rota = url.pathname.replace(/^\/api\/ars\//, "").replace(/\/$/, ""), pedido = `${req.method} ${rota}`
  try {
    const corpo = ["POST", "PUT"].includes(req.method) ? ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown> : {}

    if (pedido === "POST entrar") {
      const u = (await todos(g)).find(x => x.ativo && digitos(x.cpf) === digitos(corpo.cpf) && x.dataNascimento === corpo.dataNascimento)
      return u ? json({ ...publico(u), token: await criarToken(g, u.id) }) : falha(401, "CPF ou data de nascimento incorretos, ou usuário não autorizado.")
    }

    const eu = await quem(g, req)
    if (!eu) return falha(401, "Entre novamente.")
    if (pedido === "GET eu") return json(publico(eu))

    if (rota === "usuarios") {
      if (eu.nivel !== 1) return falha(403, "Só o administrador pode mudar as permissões.")
      if (req.method === "GET") return json(await todos(g))
      if (req.method === "PUT") {
        const u = conferirUsuario(corpo)
        if (typeof u === "string") return falha(400, u)
        if (u.id === eu.id && (u.nivel !== 1 || !u.ativo)) return falha(400, "Você não pode tirar o seu próprio acesso.")
        if ((await todos(g)).some(x => x.id !== u.id && digitos(x.cpf) === u.cpf)) return falha(400, "Já existe um usuário com este CPF.")
        await g.gravar(`usuarios/${u.id}`, u)
        return json(u)
      }
      if (req.method === "DELETE") {
        const id = url.searchParams.get("id")
        if (!idValido(id) || id === eu.id || USUARIOS_BASE.some(b => b.id === id)) return falha(400, "Este usuário não pode ser excluído. Marque como inativo.")
        await g.apagar(`usuarios/${id}`)
        return json({ ok: true })
      }
    }

    if (rota === "eventos") {
      const p = permissao(eu, "/calendario-ars")
      if (p === "nenhum") return falha(403, "Você não tem acesso ao calendário.")
      if (req.method === "GET") return json((await Promise.all((await g.listar("eventos/")).map(c => g.ler(c)))).filter(Boolean))
      if (p !== "editar") return falha(403, "Você pode visualizar, mas não alterar o calendário.")
      if (req.method === "PUT") {
        const e = conferirEvento(corpo)
        if (typeof e === "string") return falha(400, e)
        await g.gravar(`eventos/${e.id}`, e)
        return json(e)
      }
      if (req.method === "DELETE") {
        const id = url.searchParams.get("id")
        if (!idValido(id)) return falha(400, "Evento inválido.")
        await g.apagar(`eventos/${id}`)
        return json({ ok: true })
      }
    }
    return falha(404, "Não encontrado.")
  } catch (e) {
    console.error(e)
    return falha(500, "Não foi possível concluir. Tente de novo.")
  }
}
