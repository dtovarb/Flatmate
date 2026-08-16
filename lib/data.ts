import { randomBytes } from "node:crypto";
import { all, get, run, transaction } from "./db";

export type Member = { id: number; casa_id: string; usuario: string; unido_en: string };
export type House = { id: string; nombre: string; creada_en: string };
export type Task = {
  id: number; casa_id: string; titulo: string; responsable_id: number | null;
  responsable: string | null; frecuencia: "una_vez" | "semanal" | "rotativa";
  hecha: number; rotacion_posicion: number; ultima_completada_en: string | null;
  ultima_completada_por: string | null;
};
export type Expense = {
  id: number; descripcion: string; monto_centavos: number; pagado_por: number;
  pagador: string; creado_en: string; participantes: { id: number; usuario: string }[];
};
export type Rule = { id: number; titulo: string; detalle: string; propuesta_por: string; creada_en: string };
export type Notice = { id: number; texto: string; publicado_por: string; creado_en: string; resuelto_por: string | null; resuelto_en: string | null };

const now = () => new Date().toISOString();
const clean = (value: string) => value.trim().replace(/\s+/g, " ");

export function makeHouseId() {
  return randomBytes(6).toString("base64url");
}

export function findHouseById(id: string) {
  return get<House>("SELECT * FROM casas WHERE id = ?", [id]);
}

export function findHouseByName(nombre: string) {
  return get<House>("SELECT * FROM casas WHERE nombre = ?", [clean(nombre)]);
}

export function findMember(casaId: string, usuario: string) {
  return get<Member>("SELECT * FROM miembros WHERE casa_id = ? AND usuario = ?", [casaId, clean(usuario)]);
}

export function findMemberById(id: number) {
  return get<Member>("SELECT * FROM miembros WHERE id = ?", [id]);
}

export function getHouseMembers(casaId: string) {
  return all<Member>("SELECT * FROM miembros WHERE casa_id = ? ORDER BY usuario COLLATE NOCASE", [casaId]);
}

export function createHouse(nombre: string, usuario: string) {
  const id = makeHouseId();
  const timestamp = now();
  transaction(() => {
    run("INSERT INTO casas (id, nombre, creada_en) VALUES (?, ?, ?)", [id, clean(nombre), timestamp]);
    run("INSERT INTO miembros (casa_id, usuario, unido_en) VALUES (?, ?, ?)", [id, clean(usuario), timestamp]);
  });
  return { houseId: id, member: findMember(id, usuario)! };
}

export function addMember(casaId: string, usuario: string) {
  run("INSERT INTO miembros (casa_id, usuario, unido_en) VALUES (?, ?, ?)", [casaId, clean(usuario), now()]);
  return findMember(casaId, usuario)!;
}

export function getHouse(casaId: string) {
  return findHouseById(casaId);
}

export function getTasks(casaId: string): Task[] {
  return all<Task>(`
    SELECT t.*, m.usuario AS responsable,
      tc.completada_en AS ultima_completada_en,
      cm.usuario AS ultima_completada_por
    FROM tareas t
    LEFT JOIN miembros m ON m.id = t.responsable_id
    LEFT JOIN tareas_completadas tc ON tc.id = (
      SELECT id FROM tareas_completadas WHERE tarea_id = t.id ORDER BY completada_en DESC LIMIT 1
    )
    LEFT JOIN miembros cm ON cm.id = tc.miembro_id
    WHERE t.casa_id = ?
    ORDER BY t.hecha ASC, t.id DESC
  `, [casaId]);
}

export function createTask(casaId: string, titulo: string, responsable: string, frecuencia: Task["frecuencia"]) {
  const members = getHouseMembers(casaId);
  if (!members.length) throw new Error("La casa no tiene miembros.");
  let responsibleId: number | null = null;
  let position = 0;
  if (frecuencia === "rotativa") {
    responsibleId = members[0].id;
  } else {
    const selected = members.find((m) => m.id === Number(responsable));
    if (!selected) throw new Error("Elegí un responsable válido.");
    responsibleId = selected.id;
  }
  if (frecuencia === "rotativa") position = members.findIndex((m) => m.id === responsibleId);
  run("INSERT INTO tareas (casa_id, titulo, responsable_id, frecuencia, rotacion_posicion, hecha, creada_en) VALUES (?, ?, ?, ?, ?, 0, ?)", [casaId, clean(titulo), responsibleId, frecuencia, position, now()]);
}

export function completeTask(casaId: string, taskId: number, memberId: number) {
  const task = get<{ id: number; responsable_id: number | null; frecuencia: Task["frecuencia"]; rotacion_posicion: number; hecha: number }>(
    "SELECT id, responsable_id, frecuencia, rotacion_posicion, hecha FROM tareas WHERE id = ? AND casa_id = ?", [taskId, casaId]);
  if (!task) throw new Error("La tarea no existe.");
  transaction(() => {
    run("INSERT INTO tareas_completadas (tarea_id, miembro_id, completada_en) VALUES (?, ?, ?)", [taskId, memberId, now()]);
    if (task.frecuencia === "rotativa") {
      const members = getHouseMembers(casaId);
      if (members.length) {
        const nextPosition = (task.rotacion_posicion + 1) % members.length;
        run("UPDATE tareas SET responsable_id = ?, rotacion_posicion = ?, hecha = 0 WHERE id = ?", [members[nextPosition].id, nextPosition, taskId]);
      }
    } else {
      run("UPDATE tareas SET hecha = 1 WHERE id = ?", [taskId]);
    }
  });
}

export function createExpense(casaId: string, descripcion: string, montoCentavos: number, pagadoPor: number, participantes: number[]) {
  transaction(() => {
    const result = run("INSERT INTO gastos (casa_id, descripcion, monto_centavos, pagado_por, creado_en) VALUES (?, ?, ?, ?, ?)", [casaId, clean(descripcion), montoCentavos, pagadoPor, now()]);
    const expenseId = Number(result.lastInsertRowid);
    for (const participantId of participantes) {
      run("INSERT INTO gasto_participantes (gasto_id, miembro_id) VALUES (?, ?)", [expenseId, participantId]);
    }
  });
}

export function getExpenses(casaId: string): Expense[] {
  const expenses = all<Omit<Expense, "participantes">>(`
    SELECT g.*, m.usuario AS pagador
    FROM gastos g JOIN miembros m ON m.id = g.pagado_por
    WHERE g.casa_id = ? ORDER BY g.creado_en DESC
  `, [casaId]);
  return expenses.map((expense) => ({
    ...expense,
    participantes: all<{ id: number; usuario: string }>(`
      SELECT m.id, m.usuario FROM gasto_participantes gp
      JOIN miembros m ON m.id = gp.miembro_id WHERE gp.gasto_id = ? ORDER BY m.usuario COLLATE NOCASE
    `, [expense.id]),
  }));
}

export function getExpense(casaId: string, expenseId: number) {
  return getExpenses(casaId).find((expense) => expense.id === expenseId);
}

export type Balance = { memberId: number; usuario: string; neto_centavos: number };
export type Settlement = { deudorId: number; deudor: string; acreedorId: number; acreedor: string; monto_centavos: number };

export function calculateBalances(casaId: string): Balance[] {
  const members = getHouseMembers(casaId);
  const balances = new Map<number, number>(members.map((member) => [member.id, 0]));
  for (const expense of getExpenses(casaId)) {
    balances.set(expense.pagado_por, (balances.get(expense.pagado_por) ?? 0) + expense.monto_centavos);
    const share = Math.floor(expense.monto_centavos / expense.participantes.length);
    let remainder = expense.monto_centavos - share * expense.participantes.length;
    for (const participant of expense.participantes) {
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      balances.set(participant.id, (balances.get(participant.id) ?? 0) - (share + extra));
    }
  }
  return members.map((member) => ({ memberId: member.id, usuario: member.usuario, neto_centavos: balances.get(member.id) ?? 0 }));
}

export function calculateSettlements(casaId: string): Settlement[] {
  const balances = calculateBalances(casaId);
  const debtors = balances.filter((b) => b.neto_centavos < 0).map((b) => ({ ...b, amount: -b.neto_centavos }));
  const creditors = balances.filter((b) => b.neto_centavos > 0).map((b) => ({ ...b, amount: b.neto_centavos }));
  const settlements: Settlement[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    settlements.push({ deudorId: debtors[i].memberId, deudor: debtors[i].usuario, acreedorId: creditors[j].memberId, acreedor: creditors[j].usuario, monto_centavos: amount });
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }
  return settlements;
}

export function getRules(casaId: string) {
  return all<Rule>(`
    SELECT r.*, m.usuario AS propuesta_por FROM reglas r
    JOIN miembros m ON m.id = r.propuesta_por
    WHERE r.casa_id = ? ORDER BY r.creada_en DESC
  `, [casaId]);
}

export function addRule(casaId: string, memberId: number, titulo: string, detalle: string) {
  run("INSERT INTO reglas (casa_id, titulo, detalle, propuesta_por, creada_en) VALUES (?, ?, ?, ?, ?)", [casaId, clean(titulo), clean(detalle), memberId, now()]);
}

export function getNotices(casaId: string) {
  return all<Notice>(`
    SELECT a.*, p.usuario AS publicado_por, r.usuario AS resuelto_por
    FROM avisos a JOIN miembros p ON p.id = a.publicado_por
    LEFT JOIN miembros r ON r.id = a.resuelto_por
    WHERE a.casa_id = ? ORDER BY (a.resuelto_en IS NOT NULL) ASC, a.creado_en DESC
  `, [casaId]);
}

export function addNotice(casaId: string, memberId: number, texto: string) {
  run("INSERT INTO avisos (casa_id, texto, publicado_por, creado_en) VALUES (?, ?, ?, ?)", [casaId, clean(texto), memberId, now()]);
}

export function toggleNoticeResolved(casaId: string, noticeId: number, memberId: number) {
  const notice = get<{ id: number; resuelto_en: string | null }>("SELECT id, resuelto_en FROM avisos WHERE id = ? AND casa_id = ?", [noticeId, casaId]);
  if (!notice) throw new Error("El aviso no existe.");
  if (notice.resuelto_en) {
    run("UPDATE avisos SET resuelto_por = NULL, resuelto_en = NULL WHERE id = ?", [noticeId]);
  } else {
    run("UPDATE avisos SET resuelto_por = ?, resuelto_en = ? WHERE id = ?", [memberId, now(), noticeId]);
  }
}

export function seedIfEmpty() {
  const existing = get<{ total: number }>("SELECT COUNT(*) AS total FROM casas");
  if ((existing?.total ?? 0) > 0) return;
  const houseId = makeHouseId();
  const timestamp = now();
  transaction(() => {
    run("INSERT INTO casas (id, nombre, creada_en) VALUES (?, ?, ?)", [houseId, "La Casa Pixel", timestamp]);
    for (const username of ["dani", "mora", "lucho", "sofi", "tomi"]) {
      run("INSERT INTO miembros (casa_id, usuario, unido_en) VALUES (?, ?, ?)", [houseId, username, timestamp]);
    }
    const members = getHouseMembers(houseId);
    const byName = Object.fromEntries(members.map((m) => [m.usuario, m.id]));
    run("INSERT INTO tareas (casa_id, titulo, responsable_id, frecuencia, rotacion_posicion, hecha, creada_en) VALUES (?, ?, ?, ?, ?, 0, ?)", [houseId, "Sacar la basura", byName.dani, "rotativa", 0, timestamp]);
    run("INSERT INTO tareas (casa_id, titulo, responsable_id, frecuencia, rotacion_posicion, hecha, creada_en) VALUES (?, ?, ?, ?, ?, 1, ?)", [houseId, "Limpiar el baño", byName.mora, "semanal", 0, timestamp]);
    const task = get<{ id: number }>("SELECT id FROM tareas WHERE casa_id = ? AND titulo = ?", [houseId, "Limpiar el baño"]);
    run("INSERT INTO tareas_completadas (tarea_id, miembro_id, completada_en) VALUES (?, ?, ?)", [task!.id, byName.mora, timestamp]);
    run("INSERT INTO tareas (casa_id, titulo, responsable_id, frecuencia, rotacion_posicion, hecha, creada_en) VALUES (?, ?, ?, ?, ?, 0, ?)", [houseId, "Comprar productos de limpieza", byName.lucho, "una_vez", 0, timestamp]);

    const expense1 = run("INSERT INTO gastos (casa_id, descripcion, monto_centavos, pagado_por, creado_en) VALUES (?, ?, ?, ?, ?)", [houseId, "Supermercado", 420000, byName.dani, timestamp]).lastInsertRowid as number;
    for (const name of ["dani", "mora", "lucho", "sofi", "tomi"]) run("INSERT INTO gasto_participantes (gasto_id, miembro_id) VALUES (?, ?)", [expense1, byName[name]]);
    const expense2 = run("INSERT INTO gastos (casa_id, descripcion, monto_centavos, pagado_por, creado_en) VALUES (?, ?, ?, ?, ?)", [houseId, "Garrafón de agua", 180000, byName.sofi, timestamp]).lastInsertRowid as number;
    for (const name of ["dani", "mora", "sofi"]) run("INSERT INTO gasto_participantes (gasto_id, miembro_id) VALUES (?, ?)", [expense2, byName[name]]);
    const expense3 = run("INSERT INTO gastos (casa_id, descripcion, monto_centavos, pagado_por, creado_en) VALUES (?, ?, ?, ?, ?)", [houseId, "Pizza del viernes", 275000, byName.lucho, timestamp]).lastInsertRowid as number;
    for (const name of ["lucho", "sofi", "tomi"]) run("INSERT INTO gasto_participantes (gasto_id, miembro_id) VALUES (?, ?)", [expense3, byName[name]]);

    run("INSERT INTO reglas (casa_id, titulo, detalle, propuesta_por, creada_en) VALUES (?, ?, ?, ?, ?)", [houseId, "Silencio después de las 23", "Si llegamos tarde, volumen tranqui en los espacios comunes.", byName.mora, timestamp]);
    run("INSERT INTO reglas (casa_id, titulo, detalle, propuesta_por, creada_en) VALUES (?, ?, ?, ?, ?)", [houseId, "Avisar antes de traer visitas", "Mensaje al grupo y listo. Así nadie se encuentra una fiesta sorpresa.", byName.lucho, timestamp]);
    run("INSERT INTO avisos (casa_id, texto, publicado_por, creado_en) VALUES (?, ?, ?, ?)", [houseId, "Se acabó el papel higiénico. Alguien que pase por el súper.", byName.sofi, timestamp]);
    run("INSERT INTO avisos (casa_id, texto, publicado_por, creado_en, resuelto_por, resuelto_en) VALUES (?, ?, ?, ?, ?, ?)", [houseId, "El lunes viene el gasista a la mañana.", byName.dani, timestamp, byName.mora, timestamp]);
  });
}

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(cents / 100);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

seedIfEmpty();
