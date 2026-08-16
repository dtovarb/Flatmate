export function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className={small ? "flex items-center gap-2" : "flex flex-col items-center gap-2"} aria-label="Flatmate">
      <svg width={small ? 44 : 92} height={small ? 44 : 92} viewBox="0 0 92 92" role="img" aria-hidden="true">
        <circle cx="46" cy="46" r="40" fill="#ffd43d" stroke="#111" strokeWidth="6" />
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * Math.PI) / 6;
          const x1 = 46 + Math.cos(angle) * 43;
          const y1 = 46 + Math.sin(angle) * 43;
          const x2 = 46 + Math.cos(angle) * 48;
          const y2 = 46 + Math.sin(angle) * 48;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#111" strokeWidth="5" strokeLinecap="round" />;
        })}
        <path d="M25 48 46 29l21 19v20H25Z" fill="#ff5c62" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
        <path d="M39 68V53h14v15" fill="#1ccfc0" stroke="#111" strokeWidth="5" />
        <circle cx="61" cy="38" r="5" fill="#9b7cff" stroke="#111" strokeWidth="3" />
      </svg>
      <strong className={small ? "text-2xl tracking-tight" : "text-4xl tracking-tight"}>Flatmate</strong>
    </div>
  );
}
