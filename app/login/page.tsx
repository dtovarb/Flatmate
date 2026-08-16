import { createHouseAction, joinHouseAction } from "@/app/actions";
import { Logo } from "@/components/Logo";

const errors: Record<string, string> = {
  session: "Tu sesión ya no está activa. Entrá de nuevo.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const error = params.error ? decodeURIComponent(params.error) : "";
  const message = errors[error] ?? error;
  return (
    <main className="min-h-screen py-10 sm:py-16">
      <div className="shell max-w-5xl">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr] items-center">
          <section className="px-2 sm:px-6">
            <Logo />
            <p className="mx-auto mt-5 max-w-xl text-center text-lg font-bold sm:text-xl">El centro de comando de tu casa compartida. Menos "¿quién hacía esto?" y más convivencia.</p>
            <div className="mt-7 card p-5 sm:p-7">
              <p className="font-black uppercase tracking-wider text-sm">Casa demo sembrada</p>
              <p className="mt-2 text-lg">Probá con <strong>La Casa Pixel</strong> y el usuario <strong>dani</strong>.</p>
              <p className="mt-1 text-sm font-semibold">También podés entrar como mora, lucho, sofi o tomi.</p>
            </div>
          </section>

          <section className="grid gap-6">
            {message && <div className="card bg-[#ff8fce] p-4 font-black" role="alert" aria-live="polite">{message}</div>}
            <div className="card p-5 sm:p-7">
              <div className="mb-5"><span className="badge bg-[#ffd43d]">PRIMER PASO</span><h1 className="mt-2 text-2xl font-black">Armá una casa</h1><p className="mt-1 font-semibold">Poné un nombre y tu usuario. Listo, ya vivís ahí.</p></div>
              <form action={createHouseAction} className="grid gap-4">
                <div className="field"><label htmlFor="create-house">Nombre de la casa</label><input id="create-house" name="nombre" placeholder="Ej: Los del 3B" required /></div>
                <div className="field"><label htmlFor="create-user">Tu usuario</label><input id="create-user" name="usuario" placeholder="Ej: juli" required /></div>
                <button className="btn btn-coral" type="submit">Armar casa y entrar</button>
              </form>
            </div>
            <div className="card p-5 sm:p-7">
              <div className="mb-5"><span className="badge bg-[#9af0c1]">YA EXISTE</span><h2 className="mt-2 text-2xl font-black">Entrá a una casa</h2><p className="mt-1 font-semibold">Usá exactamente el nombre y el usuario con el que te invitaron.</p></div>
              <form action={joinHouseAction} className="grid gap-4">
                <div className="field"><label htmlFor="join-house">Nombre de la casa</label><input id="join-house" name="nombre" placeholder="Ej: La Casa Pixel" required /></div>
                <div className="field"><label htmlFor="join-user">Tu usuario</label><input id="join-user" name="usuario" placeholder="Ej: mora" required /></div>
                <button className="btn btn-turq" type="submit">Entrar</button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
