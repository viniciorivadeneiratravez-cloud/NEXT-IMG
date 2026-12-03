"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { ImagePlus, LoaderCircle, Upload, X } from "lucide-react";
import { toast } from "sonner";
import type { GalleryImage } from "@/components/gallery";

type ImageModalProps = {
  image: GalleryImage | null;
  onClose: () => void;
  onSaved: (image: GalleryImage) => void;
};

const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export function ImageModal({ image, onClose, onSaved }: ImageModalProps) {
  const [title, setTitle] = useState(image?.title ?? "");
  const [description, setDescription] = useState(image?.description ?? "");
  const [imageUrl, setImageUrl] = useState(image?.imageUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState(image?.imageUrl ?? "");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving && !isUploading) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isSaving, isUploading, onClose]);

  async function uploadFile(file: File) {
    if (!acceptedTypes.includes(file.type)) {
      toast.error("Formato no permitido. Usa JPG, PNG, WebP, GIF o AVIF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("La imagen no puede superar los 10 MB.");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl((previous) => {
      if (previous.startsWith("blob:")) URL.revokeObjectURL(previous);
      return localPreview;
    });
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        clientPayload: JSON.stringify({ contentType: file.type, size: file.size }),
        onUploadProgress: ({ percentage }) => setUploadProgress(Math.round(percentage)),
      });
      setImageUrl(blob.url);
      setPreviewUrl(blob.url);
      URL.revokeObjectURL(localPreview);
      toast.success("Imagen cargada correctamente.");
    } catch (error) {
      URL.revokeObjectURL(localPreview);
      setPreviewUrl(image?.imageUrl ?? "");
      toast.error(error instanceof Error ? error.message : "No se pudo cargar la imagen.");
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void uploadFile(file);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!imageUrl) {
      toast.error("Selecciona una imagen antes de guardar.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(image ? `/api/images/${image.id}` : "/api/images", {
        method: image ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, imageUrl }),
      });
      const result = (await response.json()) as { image?: GalleryImage; error?: string };
      if (!response.ok || !result.image) throw new Error(result.error ?? "No se pudieron guardar los cambios.");
      onSaved(result.image);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron guardar los cambios.");
    } finally {
      setIsSaving(false);
    }
  }

  function closeModal() {
    if (isSaving || isUploading) return;
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <div className="modal-kicker">{image ? "ACTUALIZA TU COLECCIÓN" : "UN NUEVO RECUERDO"}</div>
            <h2 id="modal-title">{image ? "Editar imagen" : "Añadir imagen"}</h2>
          </div>
          <button className="modal-close" onClick={closeModal} disabled={isSaving || isUploading} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <button
            type="button"
            className={`upload-zone${previewUrl ? " has-preview" : ""}${isDragging ? " is-dragging" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void uploadFile(file);
            }}
            disabled={isUploading || isSaving}
            aria-label="Seleccionar imagen del ordenador"
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Vista previa de la imagen" className="upload-preview" />
            ) : (
              <span className="upload-placeholder">
                <span className="upload-icon"><Upload size={20} /></span>
                <strong>Arrastra una imagen o haz clic para elegir</strong>
                <span>JPG, PNG, WebP, GIF o AVIF · Máximo 10 MB</span>
              </span>
            )}
            {isUploading && (
              <span className="upload-overlay">
                <LoaderCircle className="loading-spinner" size={26} />
                <span>Subiendo… {uploadProgress}%</span>
                <span className="progress-track"><span style={{ width: `${uploadProgress}%` }} /></span>
              </span>
            )}
            {previewUrl && !isUploading && (
              <span className="replace-photo"><ImagePlus size={15} /> Cambiar imagen</span>
            )}
          </button>
          <input ref={inputRef} className="visually-hidden" type="file" accept={acceptedTypes.join(",")} onChange={handleFileChange} />

          <label className="form-label" htmlFor="image-title">Título <span>OBLIGATORIO</span></label>
          <input
            id="image-title"
            className="form-input"
            type="text"
            placeholder="Dale un nombre a tu imagen"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
            autoFocus
          />

          <label className="form-label description-label" htmlFor="image-description">Descripción <span>OPCIONAL</span></label>
          <textarea
            id="image-description"
            className="form-input form-textarea"
            placeholder="¿Qué historia hay detrás de esta imagen?"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            rows={3}
          />
          <div className="character-count">{description.length}/1000</div>

          <div className="modal-footer">
            <button type="button" className="cancel-button" onClick={closeModal} disabled={isSaving || isUploading}>Cancelar</button>
            <button type="submit" className="primary-button save-button" disabled={isSaving || isUploading}>
              {isSaving ? <><LoaderCircle className="loading-spinner" size={16} /> Guardando…</> : image ? "Guardar cambios" : "Añadir a la galería"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
