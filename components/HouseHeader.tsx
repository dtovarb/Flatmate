import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { Logo } from "@/components/Logo";
import type { House, Member } from "@/lib/data";

export function HouseHeader({ house, member }: { house: House; member: Member }) {
  return (
    <header className="border-b-4 border-black bg-[#fff4d6]/95">
      <div className="shell flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href={`/c/${house.id}`} className="w-fit"><Logo small /></Link>
        <div className="flex flex-wrap items-center gap-2 text-sm font-black">
          <span className="badge bg-[#ffd43d]">{house.nombre}</span>
          <span className="badge bg-[#9af0c1]">Sos {member.usuario}</span>
          <form action={logoutAction}><button className="btn btn-white min-h-9 px-3 py-1 text-sm" type="submit">Salir</button></form>
        </div>
      </div>
      <nav aria-label="Secciones de la casa" className="shell flex gap-2 overflow-x-auto pb-4">
        <Link className="btn btn-yellow whitespace-nowrap min-h-9 px-3 py-1 text-sm" href={`/c/${house.id}`}>Inicio</Link>
        <Link className="btn btn-turq whitespace-nowrap min-h-9 px-3 py-1 text-sm" href={`/c/${house.id}/tareas`}>Tareas</Link>
        <Link className="btn btn-coral whitespace-nowrap min-h-9 px-3 py-1 text-sm" href={`/c/${house.id}/gastos`}>Gastos</Link>
        <Link className="btn btn-violet whitespace-nowrap min-h-9 px-3 py-1 text-sm" href={`/c/${house.id}/reglas`}>Reglas</Link>
        <Link className="btn btn-pink whitespace-nowrap min-h-9 px-3 py-1 text-sm" href={`/c/${house.id}/avisos`}>Avisos</Link>
      </nav>
    </header>
  );
}
