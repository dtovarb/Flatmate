import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "flatmate.db");

let db: DatabaseSync | undefined;

function getDatabase() {
  if (!db) {
    mkdirSync(dataDir, { recursive: true });
    db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    migrate(db);
  }
  return db;
}

function migrate(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS casas (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL UNIQUE COLLATE NOCASE,
      creada_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS miembros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      casa_id TEXT NOT NULL REFERENCES casas(id) ON DELETE CASCADE,
      usuario TEXT NOT NULL COLLATE NOCASE,
      unido_en TEXT NOT NULL,
      UNIQUE(casa_id, usuario)
    );

    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      casa_id TEXT NOT NULL REFERENCES casas(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      responsable_id INTEGER REFERENCES miembros(id) ON DELETE SET NULL,
      frecuencia TEXT NOT NULL CHECK(frecuencia IN ('una_vez', 'semanal', 'rotativa')),
      rotacion_posicion INTEGER NOT NULL DEFAULT 0,
      hecha INTEGER NOT NULL DEFAULT 0,
      creada_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tareas_completadas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tarea_id INTEGER NOT NULL REFERENCES tareas(id) ON DELETE CASCADE,
      miembro_id INTEGER NOT NULL REFERENCES miembros(id) ON DELETE CASCADE,
      completada_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gastos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      casa_id TEXT NOT NULL REFERENCES casas(id) ON DELETE CASCADE,
      descripcion TEXT NOT NULL,
      monto_centavos INTEGER NOT NULL CHECK(monto_centavos > 0),
      pagado_por INTEGER NOT NULL REFERENCES miembros(id) ON DELETE RESTRICT,
      creado_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gasto_participantes (
      gasto_id INTEGER NOT NULL REFERENCES gastos(id) ON DELETE CASCADE,
      miembro_id INTEGER NOT NULL REFERENCES miembros(id) ON DELETE CASCADE,
      PRIMARY KEY(gasto_id, miembro_id)
    );

    CREATE TABLE IF NOT EXISTS reglas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      casa_id TEXT NOT NULL REFERENCES casas(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      detalle TEXT NOT NULL,
      propuesta_por INTEGER NOT NULL REFERENCES miembros(id) ON DELETE RESTRICT,
      creada_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS avisos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      casa_id TEXT NOT NULL REFERENCES casas(id) ON DELETE CASCADE,
      texto TEXT NOT NULL,
      publicado_por INTEGER NOT NULL REFERENCES miembros(id) ON DELETE RESTRICT,
      creado_en TEXT NOT NULL,
      resuelto_por INTEGER REFERENCES miembros(id) ON DELETE SET NULL,
      resuelto_en TEXT
    );
  `);
}

export function all<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  return getDatabase().prepare(sql).all(...params) as T[];
}

export function get<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): T | undefined {
  return getDatabase().prepare(sql).get(...params) as T | undefined;
}

export function run(sql: string, params: unknown[] = []) {
  return getDatabase().prepare(sql).run(...params);
}

export function transaction<T>(fn: () => T): T {
  const database = getDatabase();
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
