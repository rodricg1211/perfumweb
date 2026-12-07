import { Badge, Button, Card, CardMedia, Chip, Input } from "@/components/ui";
import { formatSoles } from "@/lib/format";

// Sticker sheet para revisar los componentes contra el diseño.
// Bórrala o protégela antes de publicar (ruta: /ui).
export const metadata = { title: "UI", robots: { index: false } };

export default function UiPage() {
  return (
    <main className="container space-y-section py-section">
      <section className="space-y-gutter-lg">
        <p className="eyebrow">Alta perfumería · Cajamarca & todo el Perú</p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg">
          La firma invisible que define tu presencia
        </h1>
        <div className="flex flex-wrap gap-gutter-md">
          <Button>Descubrir fragancias</Button>
          <Button variant="outline">Ver detalle</Button>
          <Button size="sm">Añadir</Button>
          <Button loading>Confirmar pedido</Button>
          <Button variant="icon" aria-label="Buscar">
            ⌕
          </Button>
        </div>
        <div className="flex gap-gutter-md rounded-md bg-surface-dark p-gutter-lg">
          <Button variant="outline-dark">Consultar por WhatsApp</Button>
        </div>
      </section>

      <section className="grid gap-gutter-lg md:grid-cols-2">
        <Card interactive className="space-y-gutter-md">
          <CardMedia />
          <Badge>Nicho · Best seller</Badge>
          <p className="font-sans text-label-sm uppercase text-on-surface-variant">
            Maison Francis Kurkdjian · Unisex
          </p>
          <h2 className="font-display text-title-lg">Oud Satin Mood EDP</h2>
          <div className="flex gap-gutter-sm">
            <Chip selected>100 ml</Chip>
            <Chip>Decant 10 ml</Chip>
            <Chip>Decant 5 ml</Chip>
          </div>
          <p data-price className="font-sans text-title-md">
            {formatSoles(980)}
          </p>
        </Card>

        <Card tone="dark" className="space-y-gutter-md">
          <Badge tone="gold">#1 Más vendido</Badge>
          <h2 className="font-display text-title-lg">Perfil de rendimiento</h2>
          <p className="font-mono text-mono-md text-on-surface-dark-muted">Lote #MFK-2604</p>
        </Card>
      </section>

      <section className="max-w-md">
        <Input label="Buscador rápido" placeholder="Oud, Vainilla, Xerjoff..." icon={<span>⌕</span>} />
        <div className="mt-gutter-lg">
          <Input label="Teléfono" error="Ingresa un número válido de 9 dígitos" defaultValue="94821" />
        </div>
      </section>
    </main>
  );
}
