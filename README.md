# Flatmate

Flatmate es una app local para casas compartidas: tareas, gastos, reglas y avisos, todo en una SQLite local.

## Requisitos

- Node.js 24 o superior.
- No hace falta configurar una base de datos, una cuenta, correo ni ningún servicio externo.
- Para instalar las dependencias del proyecto necesitás internet durante `npm install`; una vez instaladas, la app no descarga fuentes, imágenes ni datos externos al ejecutarse.

## Arranque

```bash
npm install
npm run dev
```

Abrí `http://localhost:3000`.

## Casa demo

En el primer arranque, si la base está vacía, se crea automáticamente una casa llamada **La Casa Pixel** con estos usuarios:

- dani
- mora
- lucho
- sofi
- tomi

No hay contraseñas. El usuario funciona como identidad dentro de esa casa.

## Reiniciar el seed

La base está en `data/flatmate.db`. Para borrar todos los datos y volver a sembrar la demo:

```bash
rm -rf data/
```

En Windows PowerShell:

```powershell
Remove-Item -Recurse -Force data
```

Después iniciá la app otra vez. La carpeta y el archivo SQLite se crean solos.

## Arquitectura

- Next.js App Router + React + TypeScript + Tailwind CSS v4.
- SQLite mediante `node:sqlite`, sin ORM ni otra base de datos.
- `lib/db.ts`: conexión, migración inicial y helpers genéricos.
- `lib/data.ts`: todas las consultas y escrituras SQL de la app y cálculo puro de saldos.
- `lib/session.ts`: cookie httpOnly de un año.
- `app/actions.ts`: Server Actions y validaciones de pertenencia a la casa.
- `app/c/[id]/...`: pantallas de cada casa.

## Nota sobre Node

El `package.json` declara `node >=24` porque el proyecto está pensado para la API estable de `node:sqlite` disponible en Node 24+.
