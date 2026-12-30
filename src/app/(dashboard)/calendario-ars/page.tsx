export const metadata = { title: "Calendário ARS" }

// O calendário é um site estático próprio, em public/agenda-ars
export default function CalendarioArsPage() {
  return <iframe src="/agenda-ars/index.html" title="Calendário ARS 2027" className="block w-full h-full border-0" />
}
