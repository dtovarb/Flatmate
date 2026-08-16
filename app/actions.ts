"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addMember,
  addNotice,
  addRule,
  completeTask,
  createHouse,
  createExpense,
  createTask,
  findHouseById,
  findHouseByName,
  findMember,
  findMemberById,
  toggleNoticeResolved,
} from "@/lib/data";
import { requireHouseMember } from "@/lib/auth";
import { clearSession, setSession } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function errorRedirect(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createHouseAction(formData: FormData) {
  const nombre = text(formData, "nombre");
  const usuario = text(formData, "usuario");
  if (!nombre || !usuario) errorRedirect("/login", "Completá el nombre de la casa y tu usuario.");
  if (nombre.length > 60 || usuario.length > 30) errorRedirect("/login", "La casa admite hasta 60 caracteres y el usuario hasta 30.");
  if (findHouseByName(nombre)) errorRedirect("/login", "Ya existe una casa con ese nombre. Probá entrar en vez de armar otra.");
  try {
    const { houseId, member } = createHouse(nombre, usuario);
    await setSession(member.id);
    redirect(`/c/${houseId}`);
  } catch {
    errorRedirect("/login", "No pude armar la casa. Revisá los datos e intentá de nuevo.");
  }
}

export async function joinHouseAction(formData: FormData) {
  const nombre = text(formData, "nombre");
  const usuario = text(formData, "usuario");
  if (!nombre || !usuario) errorRedirect("/login", "Completá el nombre de la casa y tu usuario.");
  const house = findHouseByName(nombre);
  if (!house) errorRedirect("/login", "Esa casa no existe. Revisá el nombre exacto.");
  const member = findMember(house.id, usuario);
  if (!member) errorRedirect("/login", "Ese usuario todavía no está anotado en esa casa. Pedile a alguien de adentro que te invite.");
  await setSession(member.id);
  redirect(`/c/${house.id}`);
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function inviteMemberAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const usuario = text(formData, "usuario");
  const { house } = await requireHouseMember(casaId);
  if (!usuario) errorRedirect(`/c/${house.id}`, "Escribí el usuario que querés invitar.");
  if (usuario.length > 30) errorRedirect(`/c/${house.id}`, "El usuario puede tener hasta 30 caracteres.");
  if (findMember(casaId, usuario)) errorRedirect(`/c/${house.id}`, "Ese usuario ya vive acá.");
  try {
    addMember(casaId, usuario);
    revalidatePath(`/c/${house.id}`);
  } catch {
    errorRedirect(`/c/${house.id}`, "No pude sumar a esa persona.");
  }
}

export async function createTaskAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const titulo = text(formData, "titulo");
  const responsable = text(formData, "responsable");
  const frecuencia = text(formData, "frecuencia") as "una_vez" | "semanal" | "rotativa";
  const { house } = await requireHouseMember(casaId);
  if (!titulo) errorRedirect(`/c/${house.id}/tareas`, "Poné un título para la tarea.");
  if (!['una_vez', 'semanal', 'rotativa'].includes(frecuencia)) errorRedirect(`/c/${house.id}/tareas`, "La frecuencia no es válida.");
  try {
    createTask(casaId, titulo, responsable, frecuencia);
    revalidatePath(`/c/${house.id}/tareas`);
    revalidatePath(`/c/${house.id}`);
  } catch (error) {
    errorRedirect(`/c/${house.id}/tareas`, error instanceof Error ? error.message : "No pude cargar la tarea.");
  }
}

export async function completeTaskAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const taskId = Number(text(formData, "taskId"));
  const { member, house } = await requireHouseMember(casaId);
  if (!Number.isInteger(taskId)) errorRedirect(`/c/${house.id}/tareas`, "La tarea no es válida.");
  try {
    completeTask(casaId, taskId, member.id);
    revalidatePath(`/c/${house.id}/tareas`);
    revalidatePath(`/c/${house.id}`);
  } catch (error) {
    errorRedirect(`/c/${house.id}/tareas`, error instanceof Error ? error.message : "No pude marcar la tarea.");
  }
}

export async function createExpenseAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const descripcion = text(formData, "descripcion");
  const monto = Number(String(formData.get("monto") ?? "").replace(",", "."));
  const pagadoPor = Number(text(formData, "pagadoPor"));
  const participantes = formData.getAll("participantes").map(Number).filter(Number.isInteger);
  const { house } = await requireHouseMember(casaId);
  const redirectPath = `/c/${house.id}/gastos`;
  if (!descripcion || !Number.isFinite(monto) || monto <= 0 || !Number.isInteger(pagadoPor)) errorRedirect(redirectPath, "Completá descripción, monto y quién pagó.");
  const payer = findMemberById(pagadoPor);
  if (!payer || payer.casa_id !== casaId) errorRedirect(redirectPath, "El pagador no pertenece a esta casa.");
  const validParticipants = [...new Set(participantes)].filter((id) => findMemberById(id)?.casa_id === casaId);
  if (!validParticipants.length) errorRedirect(redirectPath, "Elegí al menos una persona para dividir el gasto.");
  try {
    createExpense(casaId, descripcion, Math.round(monto * 100), pagadoPor, validParticipants);
    revalidatePath(redirectPath);
    revalidatePath(`/c/${house.id}`);
  } catch {
    errorRedirect(redirectPath, "No pude guardar el gasto.");
  }
}

export async function createRuleAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const titulo = text(formData, "titulo");
  const detalle = text(formData, "detalle");
  const { member, house } = await requireHouseMember(casaId);
  if (!titulo || !detalle) errorRedirect(`/c/${house.id}/reglas`, "Completá el título y el detalle de la regla.");
  try {
    addRule(casaId, member.id, titulo, detalle);
    revalidatePath(`/c/${house.id}/reglas`);
  } catch {
    errorRedirect(`/c/${house.id}/reglas`, "No pude guardar la regla.");
  }
}

export async function createNoticeAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const textoAviso = text(formData, "texto");
  const { member, house } = await requireHouseMember(casaId);
  if (!textoAviso) errorRedirect(`/c/${house.id}/avisos`, "Escribí el aviso antes de publicarlo.");
  try {
    addNotice(casaId, member.id, textoAviso);
    revalidatePath(`/c/${house.id}/avisos`);
    revalidatePath(`/c/${house.id}`);
  } catch {
    errorRedirect(`/c/${house.id}/avisos`, "No pude publicar el aviso.");
  }
}

export async function toggleNoticeAction(formData: FormData) {
  const casaId = text(formData, "casaId");
  const noticeId = Number(text(formData, "noticeId"));
  const { member, house } = await requireHouseMember(casaId);
  if (!Number.isInteger(noticeId)) errorRedirect(`/c/${house.id}/avisos`, "El aviso no es válido.");
  try {
    toggleNoticeResolved(casaId, noticeId, member.id);
    revalidatePath(`/c/${house.id}/avisos`);
    revalidatePath(`/c/${house.id}`);
  } catch (error) {
    errorRedirect(`/c/${house.id}/avisos`, error instanceof Error ? error.message : "No pude actualizar el aviso.");
  }
}
