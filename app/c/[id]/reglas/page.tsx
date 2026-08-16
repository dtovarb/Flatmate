import { createRuleAction } from "@/app/actions";
import { Feedback } from "@/components/Feedback";
import { requireHouseMember } from "@/lib/auth";
import { formatDate, getRules } from "@/lib/data";

export default async function RulesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { house } = await requireHouseMember(id);
  const query = await searchParams;
  const rules = getRules(id);
  return <div className="grid gap-7">
    <Feedback message={query.error} />
    <section><span className="badge bg-[#9b7cff]">CONVIVENCIA</span><h1 className="mt-2 text-4xl font-black">Reglas de la casa</h1><p className="mt-2 max-w-2xl text-lg font-bold">Acuerdos simples para que nadie tenga que adivinar cómo se hacen las cosas acá.</p></section>
    <section className="card p-5 sm:p-7">
      <h2 className="text-2xl font-black">Proponer una regla</h2>
      <form action={createRuleAction} className="mt-5 grid gap-4"><input type="hidden" name="casaId" value={id} /><div className="field"><label htmlFor="rule-title">Título</label><input id="rule-title" name="titulo" placeholder="Ej: Silencio después de las 23" required /></div><div className="field"><label htmlFor="rule-detail">Detalle</label><textarea id="rule-detail" name="detalle" placeholder="Contá la versión corta del acuerdo." required /></div><button className="btn btn-violet w-fit" type="submit">Proponer regla</button></form>
    </section>
    <section className="grid gap-4">{rules.map(rule => <article key={rule.id} className="card p-5 sm:p-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-xl font-black">{rule.titulo}</h2><p className="mt-2 text-base font-semibold">{rule.detalle}</p></div><span className="badge bg-[#ffd43d] whitespace-nowrap">Propuesta por {rule.propuesta_por}</span></div><p className="mt-4 text-sm font-semibold">{formatDate(rule.creada_en)}</p></article>)}{!rules.length && <div className="card p-8 text-center font-bold">Todavía no hay reglas. Momento ideal para ponerse de acuerdo.</div>}</section>
  </div>;
}
