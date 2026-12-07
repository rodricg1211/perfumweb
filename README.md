# MAISON NOIR — UI base (Next.js + TypeScript + Tailwind 3)

Tokens de la guía "Luxury Modern" + componentes base (Button, Card, Chip/Badge, Input).

## Instalación en tu proyecto

```bash
npx create-next-app@latest maison-noir --typescript --eslint --app --src-dir --import-alias "@/*" --no-tailwind
cd maison-noir
npm i -D tailwindcss@3 postcss autoprefixer
npm i clsx tailwind-merge
```

Copia encima los archivos de este paquete (tailwind.config.ts, postcss.config.mjs, src/...).
Abre `/ui` en `npm run dev` para ver la hoja de componentes.

## Reglas de uso

- Usa SIEMPRE los tokens (`bg-primary`, `text-on-surface`, `rounded-md`), nunca hex sueltos.
- Tipografía responsive: `text-display-lg-mobile md:text-display-lg`.
- Precios: `formatSoles()` + atributo `data-price` (cifras tabulares).
- Dorado solo en acciones primarias, precios, íconos clave y divisores de 1px.
- Sin sombras pesadas ni degradados: jerarquía con bordes de 1px y capas tonales.

## Tailwind 4

Si prefieres Tailwind 4, los mismos tokens pasan a un bloque `@theme` en `globals.css`
(ya no existe `tailwind.config.ts`). Avísame y lo convierto.
