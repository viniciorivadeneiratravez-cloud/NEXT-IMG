import { NextResponse } from "next/server";
import { ensureImagesTable, getDb } from "@/lib/db";
import { imageInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureImagesTable();
    const images = await getDb()`
      SELECT id, title, description, image_url AS "imageUrl",
             created_at AS "createdAt", updated_at AS "updatedAt"
      FROM gallery_images
      ORDER BY created_at DESC
    `;

    return NextResponse.json({ images });
  } catch (error) {
    console.error("No se pudieron cargar las imágenes:", error);
    return NextResponse.json({ error: "No se pudo conectar con la galería. Revisa DATABASE_URL." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = imageInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos." }, { status: 400 });
    }

    await ensureImagesTable();
    const [image] = await getDb()`
      INSERT INTO gallery_images (title, description, image_url)
      VALUES (${parsed.data.title}, ${parsed.data.description}, ${parsed.data.imageUrl})
      RETURNING id, title, description, image_url AS "imageUrl",
                created_at AS "createdAt", updated_at AS "updatedAt"
    `;

    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error("No se pudo crear la imagen:", error);
    return NextResponse.json({ error: "No se pudo guardar la imagen." }, { status: 500 });
  }
}
