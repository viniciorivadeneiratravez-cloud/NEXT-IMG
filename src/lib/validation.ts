import { z } from "zod";

const blobUrlSchema = z
  .url()
  .refine((value) => new URL(value).hostname.endsWith(".public.blob.vercel-storage.com"), {
    message: "La imagen debe estar alojada en Vercel Blob.",
  });

export const imageInputSchema = z.object({
  title: z.string().trim().min(1, "Escribe un título.").max(120, "El título no puede superar 120 caracteres."),
  description: z.string().trim().max(1000, "La descripción no puede superar 1000 caracteres."),
  imageUrl: blobUrlSchema,
});

export const imageIdSchema = z.uuid();

export type ImageInput = z.infer<typeof imageInputSchema>;
