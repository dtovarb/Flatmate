import { redirect } from "next/navigation";
import { findHouseById, findMemberById, getHouse } from "./data";
import { getSessionMemberId } from "./session";

export async function getCurrentMember() {
  const memberId = await getSessionMemberId();
  if (!memberId) return null;
  return findMemberById(memberId) ?? null;
}

export async function requireHouseMember(casaId: string) {
  const member = await getCurrentMember();
  const house = findHouseById(casaId);
  if (!member || !house || member.casa_id !== casaId) redirect("/login?error=session");
  return { member: member!, house: house! };
}

export async function requireSession() {
  const member = await getCurrentMember();
  if (!member) redirect("/login?error=session");
  const house = getHouse(member.casa_id);
  if (!house) redirect("/login?error=session");
  return { member: member!, house: house! };
}
