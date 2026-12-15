/**
 * Fotos de la presentación de inicio (componente IntroPortada).
 *
 * En cada visita se eligen al azar 3 de `hombre` y 3 de `mujer`.
 * Las rutas son archivos de /public/intro (WebP, 1200 x 1600 px, recorte 3:4).
 * Origen y licencias: src/lib/creditos.ts ("Presentación de inicio").
 * Si hay menos de 3 fotos de algún grupo, la presentación no se muestra (ver HAY_PRESENTACION).
 */
export const FOTOS_INTRO: { hombre: string[]; mujer: string[] } = {
  hombre: [
    "/intro/hombre-01.webp",
    "/intro/hombre-02.webp",
    "/intro/hombre-03.webp",
    "/intro/hombre-04.webp",
  ],
  mujer: [
    "/intro/mujer-01.webp",
    "/intro/mujer-02.webp",
    "/intro/mujer-03.webp",
    "/intro/mujer-04.webp",
  ],
};

/** La presentación solo se muestra si hay fotos suficientes de cada grupo (3 para llenar las tarjetas). */
export const HAY_PRESENTACION = FOTOS_INTRO.hombre.length >= 3 && FOTOS_INTRO.mujer.length >= 3;
