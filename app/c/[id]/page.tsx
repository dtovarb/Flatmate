import Link from "next/link";
import { inviteMemberAction } from "@/app/actions";
import { Feedback } from "@/components/Feedback";
import { StatCard } from "@/components/StatCard";
import { requireHouseMember } from "@/lib/auth";
import { calculateBalances, calculateSettlements, formatMoney, getHouseMembers, getNotices, getTasks } from "@/lib/data";

export default async function HousePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { house, member } = await requireHouseMember(id);
  const query = await searchParams;
  const members = getHouseMembers(id);
  const tasks = getTasks(id).filter((task) => !task.hecha && task.responsable_id === member.id).slice(0, 3);
  const notices = getNotices(id).filter((notice) => !notice.resuelto_en);
  const balances = calculateBalances(id);
  const myBalance = balances.find((balance) => balance.memberId === member.id)?.neto_centavos ?? 0;
  const settlements = calculateSettlements(id).filter((s) => s.deudorId === member.id || s.acreedorId === member.id).slice(0, 3);
  const balanceText = myBalance > 0 ? `Te deben ${formatMoney(myBalance)}` : myBalance < 0 ? `Debés ${formatMoney(-myBalance)}` : "Estás a mano";

  return <div className="grid gap-7">
    <Feedback message={query.error} />
    <section className="card overflow-hidden">
      <div className="grid gap-6 bg-[#9af0c1] p-6 sm:grid-cols-[1fr_auto] sm:p-8">
        <div><span className="badge bg-white">CASA {house.id}</span><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">{house.nombre}</h1><p className="mt-3 max-w-2xl text-lg font-bold">Bienvenido al panel de mando. Acá se ve lo importante sin tener que preguntar tres veces en el grupo.</p></div>
        <div className="flex items-end"><div className="card-tight bg-[#ffd43d] p-4"><p className="text-xs font-black uppercase">Habitantes</p><p className="text-4xl font-black">{members.length}</p><p className="font-bold">{members.length === 1 ? "persona" : "personas"} adentro</p></div></div>
      </div>
    </section>

    <section className="grid gap-5 md:grid-cols-3">
      <StatCard title="Tus tareas" value={String(tasks.length)} detail={tasks.length ? "Hay cosas esperando que las hagas." : "Por ahora estás bastante libre."} className="bg-[#ffd43d]" />
      <StatCard title="Tu saldo" value={balanceText} detail="Se calcula en vivo con todos los gastos." className="bg-[#1ccfc0]" />
      <StatCard title="Avisos" value={String(notices.length)} detail={notices.length ? "Hay cosas para mirar o resolver." : "No hay avisos pendientes."} className="bg-[#ff8fce]" />
    </section>

    <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="card p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3"><div><span className="badge bg-[#1ccfc0]">TAREAS</span><h2 className="mt-2 text-2xl font-black">Lo que te toca</h2></div><Link className="btn btn-white min-h-9 px-3 py-1 text-sm" href={`/c/${id}/tareas`}>Ver todas</Link></div>
        <div className="mt-5 grid gap-3">{tasks.length ? tasks.map((task) => <div key={task.id} className="card-tight flex items-center justify-between gap-3 p-4"><div><p className="font-black">{task.titulo}</p><p className="text-sm font-semibold">{task.frecuencia === "rotativa" ? "Rotativa" : task.frecuencia === "semanal" ? "Semanal" : "Una vez"}</p></div><span className="badge bg-[#fff4d6]">Pendiente</span></div>) : <p className="font-semibold">No tenés tareas pendientes asignadas.</p>}</div>
      </div>
      <div className="card p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3"><div><span className="badge bg-[#ff8fce]">AVISOS</span><h2 className="mt-2 text-2xl font-black">Cartelera</h2></div><Link className="btn btn-white min-h-9 px-3 py-1 text-sm" href={`/c/${id}/avisos`}>Ver avisos</Link></div>
        <div className="mt-5 grid gap-3">{notices.slice(0, 3).map((notice) => <div key={notice.id} className="card-tight p-4"><p className="font-black">{notice.texto}</p><p className="mt-1 text-sm font-semibold">Publicado por {notice.publicado_por}</p></div>)}{!notices.length && <p className="font-semibold">Todo tranquilo por acá.</p>}</div>
      </div>
    </section>

    <section className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
      <div className="card p-5 sm:p-7">
        <span className="badge bg-[#9b7cff]">INVITACIONES</span><h2 className="mt-2 text-2xl font-black">Sumar a alguien</h2><p className="mt-1 font-semibold">Solo necesitás su usuario. Después esa persona entra con el nombre de esta casa.</p>
        <form action={inviteMemberAction} className="mt-5 flex flex-col gap-3 sm:flex-row"><input type="hidden" name="casaId" value={id} /><div className="field flex-1"><label htmlFor="invite-user">Usuario</label><input id="invite-user" name="usuario" placeholder="Ej: nacho" required /></div><button className="btn btn-violet self-end" type="submit">Invitar</button></form>
      </div>
      <div className="card p-5 sm:p-7">
        <span className="badge bg-[#ffd43d]">EQUIPO</span><h2 className="mt-2 text-2xl font-black">Quiénes viven acá</h2>
        <div className="mt-5 flex flex-wrap gap-2">{members.map((m) => <span className={`badge ${m.id === member.id ? "bg-[#1ccfc0]" : "bg-white"}`} key={m.id}>{m.usuario}{m.id === member.id ? " — vos" : ""}</span>)}</div>
        {settlements.length > 0 && <div className="mt-6 border-t-3 border-black pt-5"><p className="font-black">Tu parte de las cuentas</p><div className="mt-3 grid gap-2">{settlements.map((s, index) => <p key={index} className="font-semibold">{s.deudorId === member.id ? `Le debés ${formatMoney(s.monto_centavos)} a ${s.acreedor}` : `${s.deudor} te debe ${formatMoney(s.monto_centavos)}`}</p>)}</div></div>}
      </div>
    </section>
  </div>;
}
