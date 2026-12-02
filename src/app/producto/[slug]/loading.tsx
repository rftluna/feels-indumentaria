export default function CargandoProducto() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2" role="status" aria-label="Cargando producto">
      <div className="aspect-[3/4] animate-pulse bg-neutral-200" />
      <div className="space-y-4">
        <div className="h-7 w-3/4 animate-pulse bg-neutral-200" />
        <div className="h-5 w-1/3 animate-pulse bg-neutral-200" />
        <div className="h-24 w-full animate-pulse bg-neutral-200" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-10 w-12 animate-pulse bg-neutral-200" />
          ))}
        </div>
        <div className="h-12 w-full animate-pulse bg-neutral-200" />
      </div>
    </div>
  );
}
