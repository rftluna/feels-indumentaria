/**
 * Fotos de la presentación de inicio (componente IntroPortada).
 *
 * Feels muestra solo fotos de mujer con ropa urbana. Hasta 6 tarjetas, al azar en cada visita.
 * Las rutas son archivos de /public/intro (WebP, 1200 x 1600 px, recorte 3:4).
 * Origen y licencias: src/lib/creditos.ts ("Presentación de inicio").
 * Si hay menos de 3 fotos, la presentación no se muestra (ver HAY_PRESENTACION).
 */
export const FOTOS_INTRO: { mujer: string[] } = {
  mujer: [
    "/intro/mujer-01.webp",
    "/intro/mujer-02.webp",
    "/intro/mujer-03.webp",
    "/intro/mujer-04.webp",
    "/intro/mujer-05.webp",
    "/intro/mujer-06.webp",
    "/intro/mujer-07.webp",
    "/intro/mujer-08.webp",
    "/intro/mujer-09.webp",
  ],
};

/** La presentación solo se muestra si hay al menos 3 fotos para las tarjetas. */
export const HAY_PRESENTACION = FOTOS_INTRO.mujer.length >= 3;
