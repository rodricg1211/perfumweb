import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { requerirStaff } from "@/server/auth/sesion";
import { getResumenAdmin } from "@/server/dashboard";
import { formatSoles } from "@/lib/format";

export default function PanelPage() {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando…</p>}>
      <Resumen />
    </Suspense>
  );
}

async function Resumen() {
  await connection();
  const usuario = await requerirStaff();
  const ahora = new Date();

  const esAdmin = usuario.rol === "ADMIN";
  const [porEstado, pendientesVigentes, resumen] = await Promise.all([
    db.pedido.groupBy({ by: ["estado"], _count: { _all: true } }),
    db.pedido.count({ where: { estado: "PENDIENTE", expiraEn: { gt: ahora } } }),
    esAdmin ? getResumenAdmin(ahora) : null, // ventas y stock: solo Admin
  ]);
  const n = (estado: string) => porEstado.find((p) => p.estado === estado)?._count._all ?? 0;

  const tarjetas = [
    { titulo: "Esperando pago", valor: pendientesVigentes, nota: "El cliente aún no avisa" },
    { titulo: "Pago por verificar", valor: n("PAGO_ENVIADO"), nota: "Avisaron por WhatsApp" },
    { titulo: "Confirmados", valor: n("CONFIRMADO"), nota: "Pago verificado" },
    { titulo: "Preparando", valor: n("PREPARANDO"), nota: "En empaque o envío" },
  ];

  return (
    <div className="space-y-gutter-xl">
      <header className="space-y-gutter-sm">
        <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
          Hola, {usuario.nombre.split(" ")[0]}
        </h1>
        <p className="text-body-md text-on-surface-variant">Resumen de pedidos de la tienda.</p>
      </header>

      <div className="grid gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map((t) => (
          <Card key={t.titulo} className="space-y-1">
            <p className="font-sans text-label-sm uppercase text-on-surface-variant">{t.titulo}</p>
            <p data-testid="kpi" className="font-display text-headline-md">
              {t.valor}
            </p>
            <p className="text-body-md text-on-surface-variant">{t.nota}</p>
          </Card>
        ))}
      </div>

      {resumen && (
        <div className="grid gap-gutter-md lg:grid-cols-3">
          <Card className="space-y-1">
            <p className="font-sans text-label-sm uppercase text-on-surface-variant">Ventas del mes</p>
            <p data-testid="ventas-mes" className="font-display text-headline-md">
              {formatSoles(resumen.ventasMes.total)}
            </p>
            <p className="text-body-md text-on-surface-variant">
              {resumen.ventasMes.pedidos} {resumen.ventasMes.pedidos === 1 ? "pedido" : "pedidos"} con pago verificado
            </p>
          </Card>

          <Card className="space-y-gutter-sm">
            <p className="font-sans text-label-sm uppercase text-on-surface-variant">Más vendidos (30 días)</p>
            {resumen.masVendidos.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">Todavía no hay ventas.</p>
            ) : (
              <ol className="space-y-1 text-body-md">
                {resumen.masVendidos.map((m, i) => (
                  <li key={m.nombre} className="flex justify-between gap-gutter-md">
                    <span>
                      {i + 1}. {m.nombre}
                    </span>
                    <span className="text-on-surface-variant">{m.unidades} u.</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="space-y-gutter-sm">
            <p className="font-sans text-label-sm uppercase text-on-surface-variant">Stock por reponer</p>
            {resumen.stockBajo.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">Todo con stock suficiente.</p>
            ) : (
              <ul className="space-y-1 text-body-md" data-testid="stock-bajo">
                {resumen.stockBajo.slice(0, 8).map((p) => (
                  <li key={p.id} className="flex justify-between gap-gutter-md">
                    <Link href={`/admin/productos/${p.id}/editar#nuevo-lote`} className="underline hover:text-primary-foreground">
                      {p.marca} · {p.nombre}
                    </Link>
                    <span className={p.nivel === "agotado" ? "text-error" : "text-on-surface-variant"}>
                      {p.nivel === "agotado" ? "Agotado" : `${p.frascos} ${p.frascos === 1 ? "frasco" : "frascos"}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <Link href="/admin/pedidos" className="inline-block font-sans text-label-lg uppercase underline hover:text-primary-foreground">
        Ver todos los pedidos →
      </Link>
    </div>
  );
}