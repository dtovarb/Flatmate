export function StatCard({ title, value, detail, className = "bg-white" }: { title: string; value: string; detail: string; className?: string }) {
  return <div className={`card p-5 ${className}`}><p className="text-xs font-black uppercase tracking-wider">{title}</p><p className="mt-2 text-3xl font-black leading-none">{value}</p><p className="mt-2 font-semibold">{detail}</p></div>;
}
