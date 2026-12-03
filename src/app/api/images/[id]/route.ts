import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { ensureImagesTable, getDb } from "@/lib/db";
import { imageIdSchema, imageInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!imageIdSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Identificador de imagen inválido." }, { status: 400 });
    }

    const parsed = imageInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos." }, { status: 400 });
    }

    await ensureImagesTable();
    const [image] = await getDb()`
      UPDATE gallery_images
      SET title = ${parsed.data.title},
          description = ${parsed.data.description},
          image_url = ${parsed.data.imageUrl},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, title, description, image_url AS "imageUrl",
                created_at AS "createdAt", updated_at AS "updatedAt"
    `;

    if (!image) {
      return NextResponse.json({ error: "La imagen ya no existe." }, { status: 404 });
    }

    return NextResponse.json({ image });
  } catch (error) {
    console.error("No se pudo actualizar la imagen:", error);
    return NextResponse.json({ error: "No se pudo actualizar la imagen." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!imageIdSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Identificador de imagen inválido." }, { status: 400 });
    }

    await ensureImagesTable();
    const [image] = await getDb()`
      DELETE FROM gallery_images
      WHERE id = ${id}
      RETURNING image_url AS "imageUrl"
    `;

    if (!image) {
      return NextResponse.json({ error: "La imagen ya no existe." }, { status: 404 });
    }

    try {
      await del(image.imageUrl);
    } catch (error) {
      console.error("La imagen se eliminó de la galería, pero no de Vercel Blob:", error);
      return NextResponse.json({
        deleted: true,
        warning: "La imagen se eliminó de la galería, pero no se pudo borrar el archivo de Vercel Blob.",
      });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("No se pudo eliminar la imagen:", error);
    return NextResponse.json({ error: "No se pudo eliminar la imagen." }, { status: 500 });
  }
}
