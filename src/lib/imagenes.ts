import type { SupabaseClient } from "@supabase/supabase-js";

/** Bucket de Supabase Storage donde se guardan las fotos (ver supabase/fotos.sql) */
export const BUCKET = "fotos";

/** Portada que se muestra si todavía no se subió una desde el panel */
export const PORTADA_DEFAULT = "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=1600&q=70";

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MB = 1024 * 1024;
/** Límite del bucket (supabase/fotos.sql). Las fotos más pesadas se achican antes de subir. */
const MAX_MB = 5;
/** Fotos más pesadas que esto ni se intentan leer (no son fotos normales de celular o cámara). */
const MAX_ORIGINAL_MB = 50;
/** Lado mayor de la foto que se sube: alcanza para la portada a pantalla completa. */
const LADO_MAX = 2400;

/** Devuelve un mensaje de error si el archivo no sirve, o null si se puede intentar subir. */
export function validarImagen(file: File): string | null {
  if (file.type && !file.type.startsWith("image/")) return "Elegí un archivo de imagen (una foto).";
  if (file.size > MAX_ORIGINAL_MB * MB) return `La foto pesa más de ${MAX_ORIGINAL_MB} MB. Elegí otra.`;
  return null;
}

/**
 * Deja la foto lista para subir: si es grande, la achica en el navegador (lado mayor 2400 px,
 * WebP o JPG) para que entre en el límite de 5 MB y cargue rápido en la tienda. Así se puede
 * subir la foto tal como sale del celular. Si ya está bien, la devuelve sin tocarla.
 */
export async function prepararImagen(file: Blob): Promise<Blob> {
  if (file instanceof File) {
    const problema = validarImagen(file);
    if (problema) throw new Error(problema);
  }
  let foto: ImageBitmap;
  try {
    foto = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // El navegador no la pudo leer (por ejemplo, HEIC del iPhone en una compu con Windows)
    if (TIPOS[file.type] && file.size <= MAX_MB * MB) return file;
    throw new Error("No pudimos leer esa foto. Si es del iPhone (HEIC), guardala como JPG y probá de nuevo.");
  }
  const escala = Math.min(1, LADO_MAX / Math.max(foto.width, foto.height));
  if (escala === 1 && TIPOS[file.type] && file.size <= MAX_MB * MB) {
    foto.close();
    return file;
  }
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(foto.width * escala);
  lienzo.height = Math.round(foto.height * escala);
  lienzo.getContext("2d")?.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
  foto.close();
  const intentos: [string, number][] = [["image/webp", 0.85], ["image/jpeg", 0.85], ["image/jpeg", 0.7]];
  for (const [tipo, calidad] of intentos) {
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, tipo, calidad));
    // Safari viejo no genera WebP: devuelve PNG, así que se prueba con JPG
    if (blob && blob.type === tipo && blob.size <= MAX_MB * MB) return blob;
  }
  throw new Error("No pudimos achicar la foto. Probá con otra.");
}

/** Traduce los errores de Supabase a algo que la administradora pueda resolver. */
export function mensajeDeError(error: { message?: string; code?: string } | null | undefined, que: string): string {
  const m = (error?.message ?? "").toLowerCase();
  if (m.includes("bucket not found") || error?.code === "PGRST205" || error?.code === "42P01") {
    return "Falta activar las fotos en Supabase: hay que correr el archivo supabase/fotos.sql en el SQL Editor (se puede correr más de una vez).";
  }
  if (m.includes("row-level security") || m.includes("unauthorized") || error?.code === "42501") {
    return "Tu cuenta no tiene permiso para cambiar fotos: tiene que figurar como administradora en Supabase.";
  }
  if (m.includes("maximum allowed size")) return "La foto es demasiado pesada. Probá con otra.";
  if (m.includes("mime")) return "Ese formato de imagen no está permitido. Usá JPG, PNG o WebP.";
  return `No pudimos guardar ${que}. Revisá la conexión y probá de nuevo.`;
}

const MARCA = `/storage/v1/object/public/${BUCKET}/`;

/** Ruta dentro del bucket si la URL es una foto subida por el panel; null si es externa (ej. Unsplash). */
export function rutaDeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const i = url.indexOf(MARCA);
  return i === -1 ? null : decodeURIComponent(url.slice(i + MARCA.length));
}

/** Prepara la foto (ver prepararImagen), la sube a la carpeta indicada y devuelve su URL pública. */
export async function subirImagen(sb: SupabaseClient, file: Blob, carpeta: string): Promise<string> {
  const foto = await prepararImagen(file);
  const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${TIPOS[foto.type]}`;
  const { error } = await sb.storage.from(BUCKET).upload(ruta, foto, { contentType: foto.type, cacheControl: "31536000" });
  if (error) throw new Error(mensajeDeError(error, "la foto"));
  return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

/** Borra del bucket una foto subida por el panel. Las URLs externas no se tocan. */
export async function borrarImagen(sb: SupabaseClient, url: string | null | undefined): Promise<void> {
  const ruta = rutaDeUrl(url);
  if (ruta) await sb.storage.from(BUCKET).remove([ruta]);
}
