"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ImagePlus, Images, LoaderCircle, Pencil, Search, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageModal } from "@/components/image-modal";

export type GalleryImage = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
};

type ApiError = { error?: string; warning?: string };

export function Gallery() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingImage, setEditingImage] = useState<GalleryImage | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchImages = useCallback(async () => {
    const response = await fetch("/api/images", { cache: "no-store" });
    const result = (await response.json()) as { images?: GalleryImage[]; error?: string };
    if (!response.ok) throw new Error(result.error ?? "No se pudo cargar la galería.");
    return result.images ?? [];
  }, []);

  useEffect(() => {
    let active = true;
    fetchImages()
      .then((loadedImages) => {
        if (active) setImages(loadedImages);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : "No se pudo cargar la galería.";
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [fetchImages]);

  const filteredImages = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    if (!query) return images;
    return images.filter((image) => image.title.toLocaleLowerCase("es").includes(query));
  }, [images, search]);

  function openCreateModal() {
    setEditingImage(null);
    setIsModalOpen(true);
  }

  function retryLoading() {
    setIsLoading(true);
    setLoadError("");
    fetchImages()
      .then(setImages)
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "No se pudo cargar la galería.";
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setIsLoading(false));
  }

  function openEditModal(image: GalleryImage) {
    setEditingImage(image);
    setIsModalOpen(true);
  }

  async function deleteImage(image: GalleryImage) {
    if (!window.confirm(`¿Eliminar “${image.title}” de la galería? Esta acción no se puede deshacer.`)) return;

    try {
      const response = await fetch(`/api/images/${image.id}`, { method: "DELETE" });
      const result = (await response.json()) as ApiError & { deleted?: boolean };
      if (!response.ok) throw new Error(result.error ?? "No se pudo eliminar la imagen.");
      setImages((current) => current.filter((item) => item.id !== image.id));
      if (result.warning) toast.warning(result.warning);
      else toast.success("Imagen eliminada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar la imagen.");
    }
  }

  return (
    <main className="min-h-screen">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Lumen, inicio">
          <span className="brand-mark"><Sparkles size={18} strokeWidth={1.8} /></span>
          <span>lumen<span className="brand-period">.</span></span>
        </Link>
        <div className="header-note"><span className="status-dot" /> Tu espacio visual</div>
      </header>

      <section className="page-shell">
        <div className="intro">
          <div className="eyebrow"><span /> COLECCIÓN PERSONAL</div>
          <div className="intro-row">
            <div>
              <h1>Imágenes que<br className="mobile-break" /> <span>cuentan historias.</span></h1>
              <p>Un rincón para guardar las cosas que te inspiran.</p>
            </div>
            <button className="primary-button add-button" onClick={openCreateModal}>
              <ImagePlus size={18} strokeWidth={1.9} />
              <span>Añadir imagen</span>
            </button>
          </div>
        </div>

        <div className="gallery-toolbar">
          <div className="collection-count">
            <Images size={17} strokeWidth={1.8} />
            <span>Tu colección</span>
            <span className="count-pill">{images.length}</span>
          </div>
          <label className="search-field">
            <Search size={17} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por título..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar imágenes por título"
            />
            {search && <button className="clear-search" onClick={() => setSearch("")} aria-label="Limpiar búsqueda">×</button>}
          </label>
        </div>

        {isLoading ? (
          <div className="loading-state" role="status">
            <LoaderCircle className="loading-spinner" size={28} />
            <span>Preparando tu galería…</span>
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <div className="empty-icon"><Images size={25} /></div>
            <h2>No pudimos abrir la galería</h2>
            <p>{loadError}</p>
            <button className="secondary-button" onClick={retryLoading}>Intentar de nuevo</button>
          </div>
        ) : filteredImages.length > 0 ? (
          <div className="image-grid">
            {filteredImages.map((image, index) => (
              <article className="image-card" key={image.id} style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}>
                <div className="card-image-wrap">
                  {/* The URL is provided by Vercel Blob, so a native image keeps the upload flow simple. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="card-image" src={image.imageUrl} alt={image.title} loading="lazy" />
                  <div className="card-actions">
                    <button className="icon-action" onClick={() => openEditModal(image)} aria-label={`Editar ${image.title}`} title="Editar">
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button className="icon-action delete-action" onClick={() => void deleteImage(image)} aria-label={`Eliminar ${image.title}`} title="Eliminar">
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="card-copy">
                  <h2 title={image.title}>{image.title}</h2>
                  {image.description ? <p>{image.description}</p> : <p className="no-description">Sin descripción</p>}
                </div>
              </article>
            ))}
          </div>
        ) : search ? (
          <div className="empty-state">
            <div className="empty-icon"><Search size={24} /></div>
            <h2>No encontramos resultados</h2>
            <p>Prueba con otro título o limpia la búsqueda.</p>
            <button className="secondary-button" onClick={() => setSearch("")}>Limpiar búsqueda</button>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon"><ImagePlus size={25} /></div>
            <h2>Tu galería empieza aquí</h2>
            <p>Sube esa imagen que no quieres olvidar. Puedes añadirle título y una pequeña historia.</p>
            <button className="primary-button" onClick={openCreateModal}>Subir primera imagen <ImagePlus size={17} /></button>
          </div>
        )}

        <footer className="page-footer">
          <span>Lumen Gallery</span>
          <span>Hecho para coleccionar momentos <span className="footer-heart">✳</span></span>
        </footer>
      </section>

      {isModalOpen && (
        <ImageModal
          key={editingImage?.id ?? "new-image"}
          image={editingImage}
          onClose={() => setIsModalOpen(false)}
          onSaved={(savedImage) => {
            setImages((current) => editingImage
              ? current.map((item) => item.id === savedImage.id ? savedImage : item)
              : [savedImage, ...current]);
            setIsModalOpen(false);
            toast.success(editingImage ? "Cambios guardados." : "Imagen añadida a tu galería.");
          }}
        />
      )}
    </main>
  );
}
