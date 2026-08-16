import { createNoticeAction, toggleNoticeAction } from "@/app/actions";
import { Feedback } from "@/components/Feedback";
import { requireHouseMember } from "@/lib/auth";
import { formatDate, getNotices } from "@/lib/data";

export default async function NoticesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  await requireHouseMember(id);
  const query = await searchParams;
  const notices = getNotices(id);
  return <div className="grid gap-7">
    <Feedback message={query.error} />
    <section><span className="badge bg-[#ff8fce]">CARTELERA</span><h1 className="mt-2 text-4xl font-black">Avisos de la casa</h1><p className="mt-2 max-w-2xl text-lg font-bold">Cosas cortitas que conviene que todo el mundo vea. Cuando se resuelven, se marcan.</p></section>
    <section className="card p-5 sm:p-7"><h2 className="text-2xl font-black">Publicar aviso</h2><form action={createNoticeAction} className="mt-5 grid gap-4"><input type="hidden" name="casaId" value={id} /><div className="field"><label htmlFor="notice-text">Aviso</label><textarea id="notice-text" name="texto" placeholder="Ej: El lunes viene el gasista a las 10." required /></div><button className="btn btn-pink w-fit" type="submit">Publicar</button></form></section>
    <section className="grid gap-4">{notices.map(notice => <article key={notice.id} className={`card p-5 sm:p-6 ${notice.resuelto_en ? "bg-[#e8eadf]" : "bg-[#fffdf4]"}`}><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="max-w-3xl"><div className="flex flex-wrap gap-2"><span className={`badge ${notice.resuelto_en ? "bg-[#9af0c1]" : "bg-[#ffd43d]"}`}>{notice.resuelto_en ? "Resuelto" : "Pendiente"}</span></div><p className={`mt-3 text-xl font-black ${notice.resuelto_en ? "line-through decoration-2" : ""}`}>{notice.texto}</p><p className="mt-2 text-sm font-semibold">Publicado por {notice.publicado_por} · {formatDate(notice.creado_en)}</p>{notice.resuelto_por && <p className="mt-1 text-sm font-semibold">Marcado como resuelto por {notice.resuelto_por} · {notice.resuelto_en ? formatDate(notice.resuelto_en) : ""}</p>}</div><form action={toggleNoticeAction}><input type="hidden" name="casaId" value={id} /><input type="hidden" name="noticeId" value={notice.id} /><button className="btn btn-white" type="submit">{notice.resuelto_en ? "Reabrir" : "Marcar resuelto"}</button></form></div></article>)}{!notices.length && <div className="card p-8 text-center font-bold">No hay avisos todavía.</div>}</section>
  </div>;
}
