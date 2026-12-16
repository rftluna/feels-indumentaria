import { SkeletonGrilla } from "@/components/skeletons";

export default function CargandoProductos() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10" role="status" aria-label="Cargando productos">
      <div className="mx-auto h-6 w-56 animate-pulse bg-neutral-200" />
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-7 w-20 animate-pulse bg-neutral-200" />
        ))}
      </div>
      <SkeletonGrilla />
    </div>
  );
}
