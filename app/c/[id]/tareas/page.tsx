import { completeTaskAction, createTaskAction } from "@/app/actions";
import { Feedback } from "@/components/Feedback";
import { requireHouseMember } from "@/lib/auth";
import { formatDate, getHouseMembers, getTasks } from "@/lib/data";

export default async function TasksPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { house } = await requireHouseMember(id);
  const query = await searchParams;
  const members = getHouseMembers(id);
  const tasks = getTasks(id);
  return <div className="grid gap-7">
    <Feedback message={query.error} />
    <section className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"><div><span className="badge bg-[#1ccfc0]">QUEHACERES</span><h1 className="mt-2 text-4xl font-black">Tareas de la casa</h1><p className="mt-2 max-w-2xl text-lg font-bold">Cada cosa tiene dueño. Y si es rotativa, la pelota pasa sola al siguiente.</p></div><div className="card-tight bg-[#ffd43d] px-4 py-3 font-black">{tasks.filter(t => !t.hecha).length} pendientes</div></section>
    <section className="card p-5 sm:p-7">
      <h2 className="text-2xl font-black">Cargar tarea</h2>
      <form action={createTaskAction} className="mt-5 grid gap-4 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-end">
        <input type="hidden" name="casaId" value={id} />
        <div className="field"><label htmlFor="task-title">Qué hay que hacer</label><input id="task-title" name="titulo" placeholder="Ej: Sacar la basura" required /></div>
        <div className="field"><label htmlFor="task-owner">Responsable</label><select id="task-owner" name="responsable" defaultValue={members[0]?.id}><option value="" disabled>Elegí una persona</option>{members.map(m => <option key={m.id} value={m.id}>{m.usuario}</option>)}</select></div>
        <div className="field"><label htmlFor="task-frequency">Frecuencia</label><select id="task-frequency" name="frecuencia" defaultValue="una_vez"><option value="una_vez">Una vez</option><option value="semanal">Semanal</option><option value="rotativa">Rotativa</option></select></div>
        <button className="btn btn-turq" type="submit">Sumar tarea</button>
      </form>
      <p className="mt-3 text-sm font-semibold">Si elegís rotativa, empieza con la primera persona de la lista y después va pasando.</p>
    </section>

    <section className="grid gap-4">
      {tasks.map(task => <article key={task.id} className={`card p-5 ${task.hecha ? "bg-[#e8eadf]" : "bg-[#fffdf4]"}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><div className="flex flex-wrap gap-2"><span className={`badge ${task.hecha ? "bg-[#9af0c1]" : "bg-[#ffd43d]"}`}>{task.hecha ? "Hecha" : "Pendiente"}</span><span className="badge bg-white">{task.frecuencia === "rotativa" ? "Rotativa" : task.frecuencia === "semanal" ? "Semanal" : "Una vez"}</span></div><h2 className="mt-3 text-xl font-black">{task.titulo}</h2><p className="mt-1 font-semibold">Responsable: <strong>{task.responsable ?? "sin asignar"}</strong></p>{task.ultima_completada_en && <p className="mt-1 text-sm font-semibold">Última vez: {task.ultima_completada_por} · {formatDate(task.ultima_completada_en)}</p>}</div>
          {!task.hecha && <form action={completeTaskAction}><input type="hidden" name="casaId" value={id} /><input type="hidden" name="taskId" value={task.id} /><button className="btn btn-yellow" type="submit">Marcar hecha</button></form>}
        </div>
      </article>)}
      {!tasks.length && <div className="card p-8 text-center font-bold">Todavía no hay tareas. Alguien tiene que romper el hielo.</div>}
    </section>
  </div>;
}
