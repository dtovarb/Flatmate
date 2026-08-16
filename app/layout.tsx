import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Flatmate — centro de comando de tu casa",
  description: "Tareas, gastos, reglas y avisos para casas compartidas.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
