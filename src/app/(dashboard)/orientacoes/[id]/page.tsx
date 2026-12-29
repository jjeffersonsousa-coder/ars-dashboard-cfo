import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, Calculator } from "lucide-react"
import { manual } from "@/data/manual"
import { CAPITULOS } from "@/components/manual/capitulos"
import { DESTAQUES, EXEMPLOS } from "@/components/manual/destaques"
import { Pagina } from "@/components/manual/moradia"
import { CHAMADAS } from "@/components/manual/chamadas"
import { Blocos } from "@/components/manual/blocos"
import { PAGINAS } from "@/components/manual/conteudo"
import { Texto } from "@/components/manual/texto"

export function generateStaticParams() {
  return manual.topicos.map(t => ({ id: t.id }))
}

export default async function TopicoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const i = manual.topicos.findIndex(t => t.id === id)
  if (i < 0) notFound()
  const t = manual.topicos[i]
  const pagina = CHAMADAS[t.id] ?? PAGINAS[t.id]?.chamada
  const { icon: Icon, cor, sobre } = CAPITULOS[t.cat]
  const capitulo = manual.categorias.find(c => c.id === t.cat)!.nome
  const irmaos = manual.topicos.filter(x => x.cat === t.cat)

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <Link href="/orientacoes" className="inline-flex items-center gap-1 text-sm h-8" style={{ color: cor }}>
        <ArrowLeft className="w-4 h-4" /> Manual · {capitulo}
      </Link>

      <header className="rounded-2xl p-6 md:p-10 text-white" style={{ background: cor }}>
        <Icon className="w-9 h-9 mb-3" />
        <h1 className="text-2xl md:text-3xl font-bold leading-tight">{t.titulo}</h1>
        <p className="text-sm text-white/80 mt-2">{pagina ?? `${capitulo} · ${sobre}`}</p>
      </header>

      {!pagina && DESTAQUES[t.id] && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {DESTAQUES[t.id].map(([k, v]) => (
            <div key={k} className="bg-white rounded-xl border border-slate-200 border-t-4 p-4" style={{ borderTopColor: cor }}>
              <p className="text-xs text-slate-500">{k}</p>
              <p className="text-xl font-bold text-slate-900">{v}</p>
            </div>
          ))}
        </div>
      )}

      {!pagina && EXEMPLOS[t.id] && (
        <div className="flex gap-3 bg-white rounded-xl border border-slate-200 p-4">
          <Calculator className="w-5 h-5 shrink-0" style={{ color: cor }} />
          <p className="text-sm text-slate-700"><strong>Exemplo de cálculo.</strong> {EXEMPLOS[t.id]}</p>
        </div>
      )}

      {pagina ? (
        <>
          {CHAMADAS[t.id] ? <Pagina id={t.id} /> : <Blocos id={t.id} cor={cor} />}
          <details className="bg-white rounded-2xl border border-slate-200 p-5">
            <summary className="cursor-pointer font-semibold text-slate-700">Ler a regra completa do manual</summary>
            <div className="mt-4"><Texto linhas={t.texto} /></div>
          </details>
        </>
      ) : (
        <article className="bg-white rounded-2xl border border-slate-200 p-5 md:p-8">
          <Texto linhas={t.texto} />
        </article>
      )}

      <nav className="flex flex-wrap gap-2" aria-label="Outras páginas do capítulo">
        {irmaos.map(x => (
          <Link key={x.id} href={`/orientacoes/${x.id}`} aria-current={x.id === t.id ? "page" : undefined}
            style={{ "--cor": cor, background: x.id === t.id ? cor : undefined } as React.CSSProperties}
            className={`rounded-full border border-slate-200 px-4 py-2 text-sm transition hover:bg-[var(--cor)] hover:text-white hover:scale-105 ${x.id === t.id ? "text-white" : "bg-white text-slate-600"}`}>
            {x.titulo}
          </Link>
        ))}
      </nav>

      <div className="flex justify-between gap-4 text-sm pb-4" style={{ color: cor }}>
        {i > 0 ? <Link href={`/orientacoes/${manual.topicos[i - 1].id}`} className="flex items-center gap-1"><ArrowLeft className="w-4 h-4 shrink-0" />{manual.topicos[i - 1].titulo}</Link> : <span />}
        {i < manual.topicos.length - 1 && <Link href={`/orientacoes/${manual.topicos[i + 1].id}`} className="flex items-center gap-1 text-right">{manual.topicos[i + 1].titulo}<ArrowRight className="w-4 h-4 shrink-0" /></Link>}
      </div>
    </div>
  )
}
