import Link from "next/link";
import { requireHouseMember } from "@/lib/auth";
import { formatDate, formatMoney, getExpense } from "@/lib/data";

export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string; gastoId: string }> }) {
  const { id, gastoId } = await params;
  const { house } = await requireHouseMember(id);
  const expense = getExpense(id, Number(gastoId));
  if (!expense) return <div className="card p-8"><h1 className="text-2xl font-black">Ese gasto no existe.</h1><Link className="btn btn-white mt-5" href={`/c/${id}/gastos`}>Volver a gastos</Link></div>;
  const base = Math.floor(expense.monto_centavos / expense.participantes.length);
  const remainder = expense.monto_centavos - base * expense.participantes.length;
  return <div className="mx-auto grid max-w-3xl gap-6"><Link href={`/c/${id}/gastos`} className="font-black underline">Volver a gastos</Link><section className="card overflow-hidden"><div className="bg-[#ff5c62] p-6 sm:p-8"><span className="badge bg-white">DETALLE DE GASTO</span><h1 className="mt-3 text-4xl font-black">{expense.descripcion}</h1><p className="mt-2 text-xl font-black">{formatMoney(expense.monto_centavos)}</p></div><div className="p-6 sm:p-8"><p className="font-bold">Pagó <strong>{expense.pagador}</strong> · {formatDate(expense.creado_en)}</p><h2 className="mt-7 text-2xl font-black">Se divide entre</h2><div className="mt-4 grid gap-3">{expense.participantes.map((p, i) => <div key={p.id} className="card-tight flex items-center justify-between p-4"><strong>{p.usuario}</strong><span className="font-black">{formatMoney(base + (i < remainder ? 1 : 0))}</span></div>)}</div></div></section></div>;
}
