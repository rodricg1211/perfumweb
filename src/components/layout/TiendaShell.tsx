import { SiteHeader, type NavActiva } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

/** Marco común de las páginas públicas: cabecera + contenido + pie. */
export function TiendaShell({
  activa,
  children,
}: {
  activa?: NavActiva;
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader activa={activa} />
      <main id="contenido">{children}</main>
      <SiteFooter />
    </>
  );
}
