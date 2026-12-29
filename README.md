# MAISON NOIR — Next.js + TypeScript + Tailwind 3 + Prisma 6 + MySQL

Incluye la FASE 2 (catálogo público). Ver la sección "Fase 2" al final.

Este paquete se copia ENCIMA de un proyecto recién creado con `create-next-app`.
Incluye: tokens y componentes de la guía "Luxury Modern", esquema de base de datos,
seed con los 6 perfumes del diseño, MySQL en Docker y una ruta de salud.

## Puesta en marcha (npm)

```bash
# 1. Crear el proyecto base
npx create-next-app@latest maison-noir --typescript --eslint --app --src-dir --import-alias "@/*" --no-tailwind --use-npm
cd maison-noir

# 2. Copiar el contenido de este zip encima (acepta sobrescribir layout.tsx, page.tsx y globals.css)

# 3. Dependencias
npm i -D tailwindcss@3 postcss autoprefixer prisma@6 tsx
npm i clsx tailwind-merge @prisma/client@6 zod argon2

# 4. Ajustar package.json y .gitignore (scripts db:*, seed, .env fuera de Git)
node scripts/patch-project.mjs

# 5. Variables de entorno
cp .env.example .env        # en Windows: copy .env.example .env
# edita .env: cambia el password (en DB_ROOT_PASSWORD y en DATABASE_URL)
# y opcionalmente define SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD (mín. 12 caracteres)

# 6. Base de datos
npm run db:up               # levanta MySQL (espera ~15 s la primera vez)
npm run db:migrate -- --name init
npm run db:seed

# 7. Arrancar
npm run dev
```

Comprobaciones: `http://localhost:3000/ui` (componentes) y `http://localhost:3000/api/health`
(debe responder `{"ok":true,"db":"up"}`). Para ver los datos: `npm run db:studio`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run db:up` / `db:down` | Levanta / apaga MySQL en Docker |
| `npm run db:migrate` | Crea y aplica migraciones |
| `npm run db:seed` | Carga datos de ejemplo (se puede repetir sin duplicar) |
| `npm run db:studio` | Explorador visual de la base de datos |
| `npm run db:reset` | Borra todo y vuelve a migrar (solo desarrollo) |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm test` | Pruebas de la lógica de stock |

## Sobre el seed

- Los precios que salen en el diseño se respetan (por ejemplo Oud Satin Mood 100 ML S/ 980, decant 10 ML S/ 115, decant 5 ML S/ 65).
- Los precios de decants que NO salen en el diseño, el stock, los lotes y los datos de Yape son de ejemplo: cámbialos.
- `yape_numero` y `yape_titular` quedan en `CAMBIAR` dentro de la tabla `configuracion`.
- Si no defines `SEED_ADMIN_*`, no se crea ningún usuario (no hay contraseñas por defecto).

## Reglas de uso de la UI

- Usa SIEMPRE los tokens (`bg-primary`, `text-on-surface`, `rounded-md`), nunca hex sueltos.
- Tipografía responsive: `text-display-lg-mobile md:text-display-lg`.
- Precios: `formatSoles()` + atributo `data-price` (cifras tabulares).
- Dorado solo en acciones primarias, precios, íconos clave y divisores de 1px.

## Notas

- Prisma 6 muestra un aviso porque `package.json#prisma` quedará obsoleto en Prisma 7. No afecta; al migrar a Prisma 7 el seed pasa a `prisma.config.ts`.
- `/ui` es solo para desarrollo: bórrala o protégela antes de publicar.
- Si el esquema cambia, corre `npm run db:migrate -- --name <cambio>`.

## Fase 2 — Catálogo público

Páginas: `/` (inicio), `/catalogo` (filtros + búsqueda) y `/catalogo/[slug]` (detalle).

**Si actualizas un proyecto de la fase 0:** copia el zip encima (sobrescribe `src/app/page.tsx`),
corre `node scripts/patch-project.mjs` otra vez (agrega `npm test`) y reinicia `npm run dev`.

- Los datos salen de MySQL con caché (`src/server/catalog.ts`, Cache Components de Next 16).
  Un cambio hecho directo en la base puede tardar unos minutos en verse; el panel admin lo
  refrescará al instante con `revalidateTag("catalogo")` (fases 5-6).
- **El build necesita la base de datos encendida** (`npm run build` consulta el catálogo).
- Los filtros viven en la URL: `/catalogo?genero=hombre&familia=amaderada&momento=noche&q=oud`.
  "Hombre" y "Mujer" también muestran los perfumes unisex.
- "Agotado" se calcula con el stock de los lotes (`src/lib/stock.ts`, con pruebas).
- Los botones "Añadir" están visibles pero inactivos hasta la fase 3 (carrito).
- Sin fotos se muestra un marco con la "M" de la marca. Para agregar fotos:
  súbelas a `public/productos/` y registra la ruta (`/productos/oud-1.webp`) en la tabla
  `producto_imagenes`; para un dominio externo, agrégalo a `images.remotePatterns` en `next.config.ts`.
- Si cambias de gestor de paquetes, borra el lockfile anterior (`pnpm-lock.yaml`, `package-lock.json`)
  y usa solo uno.
