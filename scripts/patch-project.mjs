// Ajusta el proyecto generado por create-next-app. Es idempotente:
// se puede ejec varias veces sin duplicar nada.

import { readFileSync, writeFileSync, existsSync } from "node:fs";

// --- package.json: scripts de base de datos + seed ---
const pkg = JSON.parse(readFileSync("package.json", "utf8"));

pkg.scripts = {
  ...pkg.scripts,
  postinstall: "prisma generate",
  "db:up": "docker compose up -d",
  "db:down": "docker compose down",
  "db:migrate": "prisma migrate dev",
  "db:seed": "prisma db seed",
  "db:studio": "prisma studio",
  "db:reset": "prisma migrate reset",
  typecheck: "tsc --noEmit",
  test: 'tsx --test "src/**/*.test.ts"',
};
pkg.prisma = { ...pkg.prisma, seed: "tsx prisma/seed.ts" };

writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
console.log("✔ package.json actualizado");

// --- .gitignore: secretos fuera, .env.example dentro ---
const gi = existsSync(".gitignore") ? readFileSync(".gitignore", "utf8") : "";
const lines = gi.split(/\r?\n/);
const add = [];
if (!lines.includes(".env")) add.push(".env", ".env.local");
if (!lines.includes("!.env.example")) add.push("!.env.example");
if (add.length) {
  writeFileSync(".gitignore", gi.replace(/\s*$/, "\n") + "\n# MAISON NOIR\n" + add.join("\n") + "\n");
}
console.log("✔ .gitignore revisado");
