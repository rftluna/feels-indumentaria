/** Esqueletos de carga: muestran la forma de la página mientras llegan los datos. */

export function SkeletonTarjeta() {
  return (
    <div aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse bg-neutral-200" />
      <div className="mx-auto mt-3 h-3 w-3/4 animate-pulse bg-neutral-200" />
      <div className="mx-auto mt-2 h-3 w-1/3 animate-pulse bg-neutral-200" />
    </div>
  );
}

export function SkeletonGrilla({ cantidad = 8 }: { cantidad?: number }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
      {Array.from({ length: cantidad }, (_, i) => (
        <SkeletonTarjeta key={i} />
      ))}
    </div>
  );
}
