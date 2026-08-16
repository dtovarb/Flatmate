import Link from "next/link";
import { createExpenseAction } from "@/app/actions";
import { Feedback } from "@/components/Feedback";
import { requireHouseMember } from "@/lib/auth";
import { calculateBalances, calculateSettlements, formatDate, formatMoney, getExpenses, getHouseMembers } from "@/lib/data";

export default async function ExpensesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { house } = await requireHouseMember(id);
  const query = await searchParams;
  const members = getHouseMembers(id);
  const expenses = getExpenses(id);
  const balances = calculateBalances(id);
  const settlements = calculateSettlements(id);
  return <div className="grid gap-7">
    <Feedback message={query.error} />
    <section><span className="badge bg-[#ff5c62]">CUENTAS</span><h1 className="mt-2 text-4xl font-black">Gastos compartidos</h1><p className="mt-2 max-w-2xl text-lg font-bold">Cargá quién pagó y entre quiénes se reparte. Flatmate hace las cuentas por vos.</p></section>
    <section className="card p-5 sm:p-7">
      <h2 className="text-2xl font-black">Cargar gasto</h2>
      <form action={createExpenseAction} className="mt-5 grid gap-5">
        <input type="hidden" name="casaId" value={id} />
        <div className="grid gap-4 md:grid-cols-[1.4fr_.7fr_.9fr]"><div className="field"><label htmlFor="expense-description">Descripción</label><input id="expense-description" name="descripcion" placeholder="Ej: Compra del súper" required /></div><div className="field"><label htmlFor="expense-amount">Monto en pesos</label><input id="expense-amount" name="monto" type="number" min="0.01" step="0.01" placeholder="15000" required /></div><div className="field"><label htmlFor="expense-payer">Quién pagó</label><select id="expense-payer" name="pagadoPor" defaultValue={members[0]?.id}>{members.map(m => <option key={m.id} value={m.id}>{m.usuario}</option>)}</select></div></div>
        <fieldset><legend className="text-sm font-black">Se divide entre</legend><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{members.map(m => <label key={m.id} className="card-tight flex items-center gap-3 bg-white p-3 font-bold"><input className="h-5 w-5 accent-black" type="checkbox" name="participantes" value={m.id} defaultChecked />{m.usuario}</label>)}</div></fieldset>
        <button className="btn btn-coral w-fit" type="submit">Guardar gasto</button>
      </form>
    </section>

    <section className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <div className="card p-5 sm:p-7"><span className="badge bg-[#ffd43d]">SALDOS</span><h2 className="mt-2 text-2xl font-black">Cómo está la casa</h2><div className="mt-5 grid gap-3">{balances.map(b => <div key={b.memberId} className="card-tight flex items-center justify-between gap-3 p-4"><div><p className="font-black">{b.usuario}</p><p className="text-sm font-semibold">{b.neto_centavos > 0 ? "Le deben" : b.neto_centavos < 0 ? "Debe" : "A mano"}</p></div><strong className="text-lg">{formatMoney(Math.abs(b.neto_centavos))}</strong></div>)}</div></div>
      <div className="card p-5 sm:p-7"><span className="badge bg-[#9b7cff]">SALDAR</span><h2 className="mt-2 text-2xl font-black">Quién le paga a quién</h2><div className="mt-5 grid gap-3">{settlements.length ? settlements.map((s, i) => <div key={i} className="card-tight bg-[#9af0c1] p-4"><p className="font-black">{s.deudor} le paga a {s.acreedor}</p><p className="mt-1 text-2xl font-black">{formatMoney(s.monto_centavos)}</p></div>) : <p className="font-semibold">Están todos a mano.</p>}</div></div>
    </section>

    <section><div className="mb-4 flex items-end justify-between gap-3"><div><span className="badge bg-white">HISTORIAL</span><h2 className="mt-2 text-2xl font-black">Gastos cargados</h2></div></div><div className="grid gap-4">{expenses.map(expense => <Link href={`/c/${house.id}/gastos/${expense.id}`} key={expense.id} className="card block p-5 transition-transform hover:translate-x-1 hover:-translate-y-1"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="text-xl font-black">{expense.descripcion}</h3><p className="mt-1 font-semibold">Pagó {expense.pagador} · {expense.participantes.length} personas · {formatDate(expense.creado_en)}</p></div><strong className="text-2xl">{formatMoney(expense.monto_centavos)}</strong></div></Link>)}{!expenses.length && <div className="card p-8 text-center font-bold">Todavía no hay gastos.</div>}</div></section>
  </div>;
}
