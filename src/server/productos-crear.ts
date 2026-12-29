/**
 * Crear un perfume nuevo (solo Admin), con sus presentaciones y el stock inicial de cada tamaño de frasco.
 * Queda visible solo si ingresas al menos 1 unidad; si no, nace oculto.
 */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { armarFrascos, armarPresentaciones, codigoLoteAuto, slugify, type ProductoValido } from "@/lib/producto-validacion";
import { FAMILIA_SIN_CLASIFICAR } from "@/lib/familia";

export type ResultadoCrearProducto = { ok: true; id: number } | { ok: false; mensaje: string };

export async function crearProducto(d: ProductoValido, usuarioId: number): Promise<ResultadoCrearProducto> {
  try {
    return await db.$transaction(
      async (tx): Promise<ResultadoCrearProducto> => {
        // Ya no se pide la familia olfativa: se usa una familia comodín que no se muestra en la tienda
        const familia = await tx.familiaOlfativa.upsert({
          where: { slug: FAMILIA_SIN_CLASIFICAR.slug },
          update: {},
          create: { nombre: FAMILIA_SIN_CLASIFICAR.nombre, slug: FAMILIA_SIN_CLASIFICAR.slug },
          select: { id: true },
        });

        // Marca: la elegida, o la nueva (si ya existe con ese nombre, se reutiliza)
        let marcaId: number;
        let marcaNombre: string;
        if (d.marcaId != null) {
          const m = await tx.marca.findUnique({ where: { id: d.marcaId }, select: { id: true, nombre: true } });
          if (!m) return { ok: false, mensaje: "La marca no existe." };
          marcaId = m.id;
          marcaNombre = m.nombre;
        } else {
          const slugMarca = slugify(d.marcaNueva);
          const existente = await tx.marca.findFirst({
            where: { OR: [{ slug: slugMarca }, { nombre: d.marcaNueva }] },
            select: { id: true, nombre: true },
          });
          const marca = existente ?? (await tx.marca.create({ data: { nombre: d.marcaNueva, slug: slugMarca }, select: { id: true, nombre: true } }));
          marcaId = marca.id;
          marcaNombre = marca.nombre;
        }

        // Slug único: oud-satin-mood-edp, oud-satin-mood-edp-2, ...
        const base = slugify(d.nombre);
        let slug = "";
        for (let i = 1; i <= 20 && !slug; i++) {
          const candidato = i === 1 ? base : `${base}-${i}`.slice(0, 160);
          const existe = await tx.producto.findUnique({ where: { slug: candidato }, select: { id: true } });
          if (!existe) slug = candidato;
        }
        if (!slug) return { ok: false, mensaje: "Ya hay demasiados perfumes con ese nombre. Usa un nombre distinto." };

        const frascos = armarFrascos(d);
        const hayStock = frascos.some((f) => f.unidades > 0);

        const producto = await tx.producto.create({
          data: {
            slug,
            nombre: d.nombre,
            marcaId,
            familiaId: familia.id,
            genero: d.genero,
            categoria: d.categoria,
            descripcion: d.descripcion || null,
            etiqueta: d.etiqueta || null,
            acordes: d.acordes || null,
            activo: hayStock,
            momentos: { create: d.momentos.map((momento) => ({ momento })) },
          },
          select: { id: true },
        });

        await tx.presentacion.createMany({
          data: armarPresentaciones(d).map((p) => ({
            productoId: producto.id,
            tipo: p.tipo,
            ml: p.ml,
            nombre: p.nombre,
            sku: `MN${producto.id}-${p.sufijoSku}`,
            precio: p.precio.toFixed(2),
          })),
        });

        // Stock inicial: un lote por cada tamaño con unidades (código automático, único)
        const codigos: string[] = [];
        for (const f of frascos.filter((x) => x.unidades > 0)) {
          const base = codigoLoteAuto(marcaNombre, f.ml);
          let codigo = "";
          for (let i = 1; i <= 50 && !codigo; i++) {
            const candidato = i === 1 ? base : `${base}-${i}`;
            const existe = await tx.lote.findUnique({ where: { codigo: candidato }, select: { id: true } });
            if (!existe) codigo = candidato;
          }
          if (!codigo) return { ok: false, mensaje: "No se pudo generar el código del lote. Inténtalo de nuevo." };

          const lote = await tx.lote.create({
            data: { productoId: producto.id, codigo, mlPorFrasco: f.ml, unidadesSelladas: f.unidades },
            select: { id: true },
          });
          await tx.movimientoInventario.create({
            data: { loteId: lote.id, tipo: "INGRESO", unidades: f.unidades, ml: 0, motivo: `Stock inicial del perfume (lote ${codigo})`, usuarioId },
          });
          codigos.push(codigo);
        }

        await tx.auditoria.create({
          data: {
            usuarioId,
            accion: "producto.crear",
            entidad: "producto",
            entidadId: String(producto.id),
            detalle: { nombre: d.nombre, slug, lotes: codigos },
          },
        });
        return { ok: true, id: producto.id };
      },
      { maxWait: 5000, timeout: 15000 },
    );
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, mensaje: "Ya existe un perfume o una marca con datos muy parecidos. Revisa el nombre." };
    }
    console.error("crearProducto falló", e);
    return { ok: false, mensaje: "No se pudo crear el perfume. Inténtalo de nuevo." };
  }
}