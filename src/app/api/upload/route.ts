import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let payload: { contentType?: string; size?: number };
        try {
          payload = JSON.parse(clientPayload ?? "{}") as { contentType?: string; size?: number };
        } catch {
          throw new Error("Los datos del archivo no son válidos.");
        }

        if (!payload.contentType || !allowedTypes.includes(payload.contentType)) {
          throw new Error("Formato no permitido. Usa JPG, PNG, WebP, GIF o AVIF.");
        }
        if (!payload.size || payload.size > 10 * 1024 * 1024) {
          throw new Error("La imagen no puede superar los 10 MB.");
        }

        return {
          allowedContentTypes: allowedTypes,
          maximumSizeInBytes: 10 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ contentType: payload.contentType }),
        };
      },
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    console.error("No se pudo autorizar la carga en Vercel Blob:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo cargar el archivo." },
      { status: 400 },
    );
  }
}
