export function Feedback({ message }: { message?: string }) {
  if (!message) return null;
  return <div className="card bg-[#ff8fce] p-4 font-black" role="alert" aria-live="polite">{message}</div>;
}
