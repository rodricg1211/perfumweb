import { TiendaShell } from "@/components/layout/TiendaShell";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <TiendaShell>
      <section className="bg-surface">
        <div className="container flex flex-col items-center gap-gutter-lg py-24 text-center">
          <p className="eyebrow text-on-surface-variant">Error 404</p>
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Esta fragancia se ha evaporado
          </h1>
          <p className="max-w-md text-body-lg text-on-surface-variant">
            No encontramos la página que buscas. Explora el catálogo y descubre otras firmas.
          </p>
          <ButtonLink href="/catalogo">Ver catálogo</ButtonLink>
        </div>
      </section>
    </TiendaShell>
  );
}
