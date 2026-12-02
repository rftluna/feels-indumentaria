"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Estado =
  | { paso: "cargando" }
  | { paso: "listo" }
  | { paso: "pedir-codigo"; factorId: string }
  | { paso: "activar"; factorId: string; qr: string; secreto: string }
  | { paso: "error"; mensaje: string };

/**
 * Segundo factor (2FA) del panel: después de la contraseña se pide el código de 6 dígitos
 * de una app de autenticación (Google Authenticator, Microsoft Authenticator, 1Password...).
 * La primera vez muestra el QR para activarlo. Con supabase/2fa-admins.sql la base también
 * lo exige: sin el código, la cuenta no puede leer ni cambiar nada del panel.
 */
export function DosFactores({ sb, children }: { sb: SupabaseClient; children: React.ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ paso: "cargando" });
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const revisar = useCallback(async () => {
    const { data: nivel, error: e1 } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (e1) return setEstado({ paso: "error", mensaje: "No pudimos verificar la sesión. Recargá la página." });
    if (nivel.currentLevel === "aal2") return setEstado({ paso: "listo" });

    const { data: factores, error: e2 } = await sb.auth.mfa.listFactors();
    if (e2) return setEstado({ paso: "error", mensaje: "No pudimos verificar la sesión. Recargá la página." });

    const activo = factores.totp.find((f) => f.status === "verified");
    if (activo) return setEstado({ paso: "pedir-codigo", factorId: activo.id });

    // Primera vez: se descartan intentos de activación que quedaron a medias y se genera un QR nuevo
    for (const f of factores.all) {
      if (f.factor_type === "totp" && f.status === "unverified") await sb.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data: alta, error: e3 } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Panel ${new Date().toISOString().slice(0, 10)}` });
    if (e3 || !alta) return setEstado({ paso: "error", mensaje: "No pudimos generar el código QR. Recargá la página y probá de nuevo." });
    setEstado({ paso: "activar", factorId: alta.id, qr: alta.totp.qr_code, secreto: alta.totp.secret });
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- consulta inicial del nivel de la sesión
    revisar();
  }, [revisar]);

  const verificar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (estado.paso !== "pedir-codigo" && estado.paso !== "activar") return;
    const limpio = codigo.replace(/\s/g, "");
    if (!/^\d{6}$/.test(limpio)) return setError("El código tiene 6 números.");
    setEnviando(true);
    setError(null);
    const { error: e1 } = await sb.auth.mfa.challengeAndVerify({ factorId: estado.factorId, code: limpio });
    setEnviando(false);
    setCodigo("");
    if (e1) {
      if (e1.status === 429) return setError("Demasiados intentos. Esperá unos minutos.");
      return setError("Código incorrecto o vencido. Fijate que la hora del celular esté bien y probá con el código nuevo.");
    }
    await revisar();
  };

  if (estado.paso === "listo") return <>{children}</>;
  if (estado.paso === "cargando") return <p className="text-neutral-500">Verificando la sesión...</p>;
  if (estado.paso === "error") return <p className="text-red-700">{estado.mensaje}</p>;

  const campoCodigo = (
    <form onSubmit={verificar} className="mt-6 space-y-3">
      <label className="block text-sm font-medium" htmlFor="codigo-2fa">Código de 6 números</label>
      <input
        id="codigo-2fa"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        autoFocus
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        className="w-40 border border-neutral-300 px-3 py-2 text-center text-lg tracking-[0.3em]"
      />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={enviando} className="block bg-black px-6 py-2 text-sm font-semibold text-white uppercase disabled:opacity-50">
        {enviando ? "Verificando..." : "Entrar"}
      </button>
    </form>
  );

  return (
    <div className="max-w-md">
      {estado.paso === "pedir-codigo" ? (
        <>
          <h2 className="text-lg font-semibold">Verificación en dos pasos</h2>
          <p className="mt-2 text-sm text-neutral-600">Abrí tu app de autenticación y escribí el código de este panel.</p>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold">Activá la verificación en dos pasos</h2>
          <p className="mt-2 text-sm text-neutral-600">
            Es obligatoria para entrar al panel. Se hace una sola vez:
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-neutral-700">
            <li>Instalá en el celular una app de autenticación (Google Authenticator, Microsoft Authenticator o similar).</li>
            <li>En la app, tocá &quot;Agregar&quot; y escaneá este código QR.</li>
            <li>Escribí abajo el código de 6 números que aparece.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element -- el QR es un SVG en data: generado por Supabase */}
          <img src={estado.qr} alt="Código QR para la app de autenticación" width={180} height={180} className="mt-4 border border-neutral-200 bg-white p-2" />
          <p className="mt-2 text-xs text-neutral-500">
            ¿No podés escanear? Cargá esta clave a mano: <code className="break-all select-all">{estado.secreto}</code>
          </p>
        </>
      )}
      {campoCodigo}
      <button onClick={() => sb.auth.signOut()} className="mt-6 text-sm underline">Cerrar sesión</button>
    </div>
  );
}
