import { requireHouseMember } from "@/lib/auth";
import { HouseHeader } from "@/components/HouseHeader";

export default async function HouseLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { house, member } = await requireHouseMember(id);
  return <><HouseHeader house={house} member={member} /><main className="shell py-7 sm:py-10">{children}</main></>;
}
