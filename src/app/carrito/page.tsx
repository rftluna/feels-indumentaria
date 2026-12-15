"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart-provider";
import { cartTotals } from "@/lib/cart-math";
import { formatPrice, shortPrice, STORE } from "@/lib/config";
import { getSupabase } from "@/lib/supabase";
import { clean, EMAIL_RE, LIMITS, PHONE_RE } from "@/lib/security";
import { Honeypot } from "@/components/honeypot";
import { useSesion } from "@/lib/use-sesion";

export default function CartPage() {
  const { items, loaded, setQty, remove, clear } = useCart();
  const router = useRouter();
  const t = cartTotals(items);
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", website: "" });
  const [loading, setLoading] = useState(false);
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState("");
  const { user, datos } = useSesion();

  // Con la sesión iniciada, completamos con los datos guardados en la cuenta (sin pisar lo que ya escribió)
  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- completar el formulario con los datos de la cuenta
    setForm((f) => ({
      ...f,
      name: f.name || datos.nombre || "",
      email: user.email ?? f.email,
      phone: f.phone || datos.telefono || "",
      address: f.address || datos.direccion || "",
    }));
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // evita doble envío
    setError("");
    if (form.website) return; // honeypot: lo completó un bot, se descarta en silencio

    // Validación en el navegador (la base vuelve a validar todo igual)
    const fields = {
      name: clean(form.name, LIMITS.name),
      // Con cuenta, el pedido va con el email de la cuenta
      email: clean(user?.email ?? form.email, LIMITS.email).toLowerCase(),
      phone: clean(form.phone, LIMITS.phone),
      address: clean(form.address, LIMITS.address),
    };
    if (fields.name.length < 2) return setError("Ingresá tu nombre.");
    if (!EMAIL_RE.test(fields.email)) return setError("Ingresá un email válido.");
    if (fields.phone && !PHONE_RE.test(fields.phone)) return setError("El teléfono solo puede tener números, espacios, +, - y paréntesis.");
    if (fields.address.length < 5) return setError("Ingresá una dirección de envío.");
    if (!acepta) return setError("Para finalizar la compra tenés que aceptar los términos y la política de privacidad.");
    const totals = cartTotals(items);
    if (totals.subtotal - totals.discount < STORE.minOrder)
      return setError(`La compra mínima para envíos es de ${shortPrice(STORE.minOrder)}.`);

    setLoading(true);
    const sb = getSupabase();
    let orderId: number;

    if (!sb) {
      orderId = Math.floor(Math.random() * 9000) + 1000; // modo demo
    } else {
      const { data, error } = await sb.rpc("create_order", {
        p_name: fields.name,
        p_email: fields.email,
        p_phone: fields.phone,
        p_address: fields.address,
        p_items: items.map((i) => ({ product_id: i.productId, size: i.size, quantity: i.quantity })),
      });
      if (error) {
        // Solo mostramos los mensajes propios de create_order (código P0001);
        // cualquier otro error interno se muestra genérico para no filtrar detalles.
        setError(error.code === "P0001" ? error.message : "No pudimos procesar el pedido. Probá de nuevo.");
        setLoading(false);
        return;
      }
      orderId = data as number;
      // Guardamos en la cuenta los datos que todavía no tenía (para la próxima compra)
      if (user && (!datos.nombre || !datos.telefono || !datos.direccion)) {
        await sb.auth.updateUser({
          data: { nombre: datos.nombre || fields.name, telefono: datos.telefono || fields.phone, direccion: datos.direccion || fields.address },
        });
      }
    }
    clear();
    router.push(`/gracias?orden=${orderId}`);
  };

  if (!loaded) return <p className="py-24 text-center text-neutral-500">Cargando carrito...</p>;

  if (items.length === 0)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold uppercase">Tu carrito está vacío</h1>
        <Link href="/productos" className="mt-6 inline-block bg-black px-8 py-3 text-xs font-bold tracking-widest text-white uppercase">
          Ver productos
        </Link>
      </div>
    );

  const missing = STORE.minOrder - (t.subtotal - t.discount);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1fr_380px]">
      <section>
        <h1 className="mb-6 text-2xl font-bold tracking-widest uppercase">Carrito</h1>
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {items.map((i) => (
            <li key={`${i.productId}-${i.size}`} className="flex gap-4 py-4">
              <div className="relative h-28 w-20 shrink-0 bg-neutral-100">
                {i.image && <Image src={i.image} alt={i.name} fill sizes="80px" className="object-cover" />}
              </div>
              <div className="flex flex-1 flex-col">
                <Link href={`/producto/${i.slug}`} className="font-semibold uppercase hover:underline">{i.name}</Link>
                <span className="text-sm text-neutral-500">Talle {i.size}</span>
                <div className="mt-auto flex items-center gap-3">
                  <div className="flex items-center border border-neutral-300 text-sm">
                    <button className="px-2 py-1" aria-label={`Restar una unidad de ${i.name}`} onClick={() => setQty(i.productId, i.size, i.quantity - 1)}>−</button>
                    <span className="w-6 text-center" aria-live="polite" aria-label={`Cantidad: ${i.quantity}`}>{i.quantity}</span>
                    <button className="px-2 py-1" aria-label={`Sumar una unidad de ${i.name}`} onClick={() => setQty(i.productId, i.size, i.quantity + 1)}>+</button>
                  </div>
                  <button onClick={() => remove(i.productId, i.size)} aria-label={`Quitar ${i.name} del carrito`} className="text-xs text-neutral-500 underline">Quitar</button>
                </div>
              </div>
              <span className="font-semibold">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {missing > 0 && (
          <p className="mt-4 text-sm">
            La compra mínima para envíos es de <b>{shortPrice(STORE.minOrder)}</b>. Te faltan <b>{formatPrice(missing)}</b>.
          </p>
        )}
      </section>

      <aside className="h-fit border border-neutral-200 p-6">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(t.subtotal)}</dd></div>
          {t.discount > 0 && (
            <div className="flex justify-between text-green-700"><dt>Descuento promo</dt><dd>−{formatPrice(t.discount)}</dd></div>
          )}
          <div className="flex justify-between"><dt>Envío</dt><dd className="text-right text-neutral-600">Lo pagás al transporte</dd></div>
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatPrice(t.total)}</dd></div>
        </dl>

        <form onSubmit={checkout} noValidate className="relative mt-6 space-y-3">
          <Honeypot value={form.website} onChange={(v) => setForm({ ...form, website: v })} />
          <h2 className="text-xs font-bold tracking-wider uppercase">Tus datos</h2>
          {user ? (
            <p className="text-xs text-neutral-600">Comprás con tu cuenta: el pedido va a aparecer en <Link href="/mi-cuenta" className="underline">Mi cuenta</Link>.</p>
          ) : (
            <p className="text-xs text-neutral-600">
              ¿Tenés cuenta? <Link href="/mi-cuenta?volver=/carrito" className="underline">Ingresá</Link> para seguir tu pedido desde Mi cuenta. También podés comprar sin cuenta.
            </p>
          )}
          {([
            ["name", "Nombre y apellido", "text", true],
            ["email", "Email", "email", true],
            ["phone", "Teléfono", "tel", false],
            ["address", "Dirección de envío", "text", true],
          ] as const).map(([k, label, type, req]) => (
            <input
              key={k}
              type={type}
              required={req}
              placeholder={label}
              aria-label={label}
              maxLength={LIMITS[k]}
              autoComplete={{ name: "name", email: "email", phone: "tel", address: "street-address" }[k]}
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              readOnly={k === "email" && Boolean(user)}
              className="w-full border border-neutral-300 px-3 py-2 text-sm outline-none read-only:bg-neutral-50 read-only:text-neutral-500 focus:border-black"
            />
          ))}
          <label className="flex items-start gap-2 text-xs text-neutral-600">
            <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5" />
            <span>
              Acepto los <Link href="/info#terminos" target="_blank" className="underline">términos y condiciones</Link> y la{" "}
              <Link href="/info#privacidad" target="_blank" className="underline">política de privacidad</Link>.
            </span>
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button disabled={loading} className="w-full bg-black py-3 text-sm font-bold tracking-widest text-white uppercase disabled:bg-neutral-400">
            {loading ? "Procesando..." : "Finalizar compra"}
          </button>
          <p className="text-center text-[11px] text-neutral-500">No se cobra nada ahora: te contactamos por WhatsApp para coordinar el pago ({STORE.payments.toLowerCase()}) y el envío por {STORE.shippingCarriers}.</p>
        </form>
      </aside>
    </div>
  );
}
