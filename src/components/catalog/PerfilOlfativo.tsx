import { Badge } from "@/components/ui";
import {
  NOTA_LABEL,
  type NotaDTO,
  type ProductoDetalleDTO,
  type TipoNotaKey,
} from "@/lib/catalog-types";

const ORDEN: TipoNotaKey[] = ["SALIDA", "CORAZON", "FONDO"];

const PROYECCION_TEXTO: Record<number, string> = {
  1: "Íntima",
  2: "Suave",
  3: "Moderada",
  4: "Alta · envolvente",
  5: "Muy alta",
};

/** Pirámide olfativa (salida, corazón, fondo). */
export function Piramide({ notas }: { notas: NotaDTO[] }) {
  const grupos = ORDEN.map((tipo) => ({ tipo, notas: notas.filter((n) => n.tipo === tipo) })).filter(
    (g) => g.notas.length > 0,
  );
  if (grupos.length === 0) return null;

  return (
    <section aria-labelledby="piramide" className="rounded-md border border-outline-subtle bg-surface-container p-gutter-lg">
      <p className="font-sans text-label-sm uppercase text-on-surface-variant">Arquitectura aromática</p>
      <h2 id="piramide" className="mt-1 font-display text-headline-md text-on-surface">
        Pirámide Olfativa
      </h2>

      <ul className="mt-gutter-lg grid gap-gutter-md sm:grid-cols-3">
        {grupos.map(({ tipo, notas: ns }) => (
          <li key={tipo} className="space-y-gutter-sm rounded-md border border-outline-subtle bg-surface p-gutter-md">
            <Badge>{NOTA_LABEL[tipo]}</Badge>
            {ns.map((n) => (
              <div key={n.nombre} className="space-y-1">
                <p className="font-display text-title-lg text-on-surface">{n.nombre}</p>
                {n.descripcion && <p className="text-body-md text-on-surface-variant">{n.descripcion}</p>}
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Barra({ etiqueta, valor, porcentaje }: { etiqueta: string; valor: string; porcentaje: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-gutter-md">
        <span className="text-body-md text-on-surface-dark-muted">{etiqueta}</span>
        <span className="font-sans text-label-sm uppercase text-primary">{valor}</span>
      </div>
      <div
        role="progressbar"
        aria-label={etiqueta}
        aria-valuenow={Math.round(porcentaje)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1 rounded-full bg-outline/30"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${porcentaje}%` }} />
      </div>
    </div>
  );
}

/** Perfil de rendimiento: proyección, duración y temporada. */
export function Rendimiento({ rendimiento }: { rendimiento: NonNullable<ProductoDetalleDTO["rendimiento"]> }) {
  const { proyeccion, duracionMinHoras, duracionMaxHoras, temporada } = rendimiento;

  return (
    <section
      aria-labelledby="rendimiento"
      className="space-y-gutter-lg rounded-md border border-primary/40 bg-surface-dark p-gutter-lg text-on-surface-dark"
    >
      <div>
        <p className="eyebrow">Desempeño en piel</p>
        <h2 id="rendimiento" className="mt-1 font-display text-headline-md">
          Perfil de Rendimiento
        </h2>
      </div>

      {proyeccion != null && (
        <Barra
          etiqueta="Estela / Proyección"
          valor={PROYECCION_TEXTO[proyeccion] ?? `${proyeccion}/5`}
          porcentaje={Math.min(100, Math.max(0, (proyeccion / 5) * 100))}
        />
      )}

      {duracionMaxHoras != null && (
        <Barra
          etiqueta="Duración en piel"
          valor={
            duracionMinHoras != null
              ? `${duracionMinHoras} - ${duracionMaxHoras}${duracionMaxHoras >= 12 ? "+" : ""} horas`
              : `${duracionMaxHoras} horas`
          }
          porcentaje={Math.min(100, (duracionMaxHoras / 12) * 100)}
        />
      )}

      {temporada && (
        <div className="flex items-baseline justify-between gap-gutter-md">
          <span className="text-body-md text-on-surface-dark-muted">Temporada y ocasión</span>
          <span className="text-right font-sans text-label-sm uppercase text-primary">{temporada}</span>
        </div>
      )}
    </section>
  );
}
