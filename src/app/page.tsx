import { TiendaShell } from "@/components/layout/TiendaShell";
import { ButtonLink } from "@/components/ui";
import { ScrollRow } from "@/components/catalog/ScrollRow";
import { FeaturedCard } from "@/components/catalog/FeaturedCard";
import { IconChat, IconLightbulb, IconShieldCheck, IconTruck } from "@/components/icons";
import { getDestacados, getTienda } from "@/server/catalog";
import { formatTelefono, whatsappUrl } from "@/lib/whatsapp";

export default function Inicio() {
  return (
    <TiendaShell activa="inicio">
      <Hero />
      <MasVendidos />
      <Estandar />
      <Contacto />
    </TiendaShell>
  );
}

async function Hero() {
  const tienda = await getTienda();

  return (
    <section className="bg-surface-dark text-on-surface-dark">
      <div className="container grid items-center gap-gutter-xl py-section lg:grid-cols-2 lg:py-24">
        <div className="space-y-gutter-lg">
          <p className="eyebrow inline-block border-b border-primary/60 pb-1">
            Alta perfumería · Cajamarca &amp; todo el Perú
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg">
            La firma invisible que define tu presencia
          </h1>
          <p className="max-w-lg text-body-lg text-on-surface-dark-muted">
            Fragancias originales seleccionadas con precisión para quienes valoran el detalle y la permanencia.
            Frascos sellados de colección y decants auténticos.
          </p>
          <div className="flex flex-wrap gap-gutter-md pt-gutter-sm">
            <ButtonLink href="/catalogo">Descubrir fragancias</ButtonLink>
            {tienda.whatsapp && (
              <ButtonLink
                href={whatsappUrl(tienda.whatsapp, "Hola, quisiera asesoría para elegir una fragancia.")}
                variant="outline-dark"
                leftIcon={<IconChat width={16} height={16} />}
              >
                Consultar por WhatsApp
              </ButtonLink>
            )}
          </div>
        </div>

        {/* Marco para la foto principal (se reemplaza con una imagen real) */}
        <div
          role="img"
          aria-label="Frasco de perfume MAISON NOIR"
          className="hidden aspect-[5/4] items-center justify-center rounded-lg border border-primary/70 bg-surface-dark-elevated lg:flex"
        >
          <span aria-hidden className="font-display text-display-lg text-outline/30">
            M
          </span>
        </div>
      </div>
    </section>
  );
}

async function MasVendidos() {
  const productos = await getDestacados();
  if (productos.length === 0) return null;

  return (
    <section className="border-t border-outline/20 bg-surface-dark text-on-surface-dark">
      <div className="container py-section">
        <ScrollRow
          heading={
            <div className="space-y-gutter-sm">
              <p className="eyebrow">Selección favorita</p>
              <h2 className="font-display text-headline-lg-mobile md:text-headline-lg">Los Más Vendidos</h2>
            </div>
          }
        >
          {productos.map((p, i) => (
            <div
              key={p.id}
              className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
            >
              <FeaturedCard producto={p} posicion={p.rankingVentas ?? i + 1} />
            </div>
          ))}
        </ScrollRow>
      </div>
    </section>
  );
}

const GARANTIAS = [
  {
    icono: IconShieldCheck,
    titulo: "100% Originalidad Verificable",
    texto: "Empaques íntegros, códigos de lote autenticables y conservación bajo temperatura controlada.",
  },
  {
    icono: IconLightbulb,
    titulo: "Asesoría Personalizada",
    texto: "Recomendaciones personalizadas según tu estilo, clima de ciudad y nivel de proyección buscado.",
  },
  {
    icono: IconTruck,
    titulo: "Logística Cuidada",
    texto: "Embalaje protector de doble capa, recojo en Lima y envíos asegurados a todo el Perú.",
  },
];

function Estandar() {
  return (
    <section id="nosotros" className="scroll-mt-20 border-t border-outline/20 bg-surface-dark text-on-surface-dark">
      <div className="container space-y-gutter-xl py-section">
        <div className="space-y-gutter-sm">
          <p className="eyebrow">Estándar Maison Noir</p>
          <h2 className="font-display text-headline-lg-mobile md:text-headline-lg">
            Autenticidad verificable en cada mililitro
          </h2>
        </div>

        <ul className="grid gap-gutter-lg md:grid-cols-3">
          {GARANTIAS.map(({ icono: Icono, titulo, texto }) => (
            <li
              key={titulo}
              className="space-y-gutter-md rounded-md border border-outline/20 bg-surface-dark-elevated p-gutter-lg"
            >
              <span className="text-primary">
                <Icono />
              </span>
              <h3 className="font-sans text-title-md">{titulo}</h3>
              <p className="text-body-md text-on-surface-dark-muted">{texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

async function Contacto() {
  const tienda = await getTienda();

  return (
    <section id="contacto" className="scroll-mt-20 border-t border-outline/20 bg-surface-dark text-on-surface-dark">
      <div className="container flex flex-col justify-between gap-gutter-xl py-section lg:flex-row lg:items-center">
        <div className="max-w-xl space-y-gutter-md">
          <p className="eyebrow">Atención personalizada</p>
          <h2 className="font-display text-headline-lg-mobile md:text-headline-lg">
            ¿Buscas una fragancia específica o un pedido especial?
          </h2>
          <p className="text-body-md text-on-surface-dark-muted">
            Conversa directamente con un asesor olfativo en Cajamarca para verificar stock de lotes, solicitar
            decants a medida o coordinar tu envío nacional.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-stretch">
          {tienda.puntoEntrega && (
            <div className="rounded-md border border-outline/40 p-gutter-md">
              <p className="font-sans text-label-sm uppercase text-on-surface-dark-muted">Punto de entrega</p>
              <p className="mt-1 text-body-md">{tienda.puntoEntrega}</p>
            </div>
          )}
          {tienda.whatsapp && (
            <ButtonLink
              href={whatsappUrl(tienda.whatsapp, "Hola, quisiera consultar por una fragancia.")}
              leftIcon={<IconChat width={16} height={16} />}
              className="h-auto min-h-14 sm:px-8"
            >
              WhatsApp {formatTelefono(tienda.whatsapp)}
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}
