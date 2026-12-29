// Renderiza o texto de um tópico: parágrafos, tabelas de valores e fonte.
export function Texto({ linhas }: { linhas: string[] }) {
  const blocos: (string | [string, string][])[] = []
  for (const l of linhas) {
    const m = l.match(/^• (.{2,70}?): (.*(R\$|km).*)$/)
    if (!m) { blocos.push(l); continue }
    const ultimo = blocos[blocos.length - 1]
    if (Array.isArray(ultimo)) ultimo.push([m[1], m[2]])
    else blocos.push([[m[1], m[2]]])
  }
  return (
    <div className="space-y-3 text-[15px] leading-7 text-slate-700">
      {blocos.map((b, i) => {
        if (Array.isArray(b)) return (
          <dl key={i} className="rounded-xl border border-slate-200 overflow-hidden">
            {b.map(([k, v], j) => (
              <div key={j} className="flex flex-col sm:flex-row sm:justify-between gap-x-4 px-4 py-2 odd:bg-slate-50">
                <dt className="text-slate-600">{k}</dt>
                <dd className="font-semibold text-slate-900 sm:text-right">{v}</dd>
              </div>
            ))}
          </dl>
        )
        if (b.startsWith("FONTE")) return <p key={i} className="text-xs text-slate-500 border-t pt-3">{b}</p>
        const item = /^(•|[a-z]\)|\d{1,2}[.)])\s/.test(b)
        return <p key={i} className={item ? "pl-5 -indent-5" : ""}>{b}</p>
      })}
    </div>
  )
}
