"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FOTOS_INTRO } from "@/lib/intro-fotos";

const TAU = Math.PI * 2;
/** Hasta 6 tarjetas (una por foto, sin repetir). */
const TARJETAS = Math.min(6, FOTOS_INTRO.mujer.length);
/** Las primeras van al anillo interior y el resto al exterior. */
const EN_INTERIOR = Math.ceil(TARJETAS / 2);

/** Dos anillos alrededor del logo. */
const ANILLOS = [
  { radio: 0.34, velocidad: 0.55, fase: 0 }, // interior, gira algo más rápido
  { radio: 0.46, velocidad: 0.4, fase: Math.PI / 3 }, // exterior
];

/** Elige `n` fotos distintas al azar (mezcla parcial de Fisher-Yates). */
function elegirAlAzar(lista: string[], n: number): string[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const entre0y1 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Presentación al entrar a la portada: las fotos de ropa urbana de mujer (al azar) llegan en
 * espiral desde los bordes, se acomodan en dos anillos y giran alrededor del logo flotando.
 * Se muestra en cada visita a la portada (ver page.tsx).
 * La posición se calcula en cada cuadro; con movimiento reducido quedan fijas en los anillos.
 */
export function IntroPortada() {
  // Una foto distinta por tarjeta, elegida al azar entre las de mujer.
  const [fotos, setFotos] = useState<(string | undefined)[]>([]);
  const [abierta, setAbierta] = useState(true);
  const tarjetas = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    // Se elige al azar solo en el navegador, después de cargar: el servidor no puede saberlo.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- elegir las fotos al azar al cargar
    setFotos(elegirAlAzar(FOTOS_INTRO.mujer, TARJETAS));
  }, []);

  useEffect(() => {
    const elementos = tarjetas.current.filter((el): el is HTMLElement => el !== null);
    const medidas = elementos.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inicio = performance.now();
    let cuadro = 0;

    // Coloca cada tarjeta según el tiempo transcurrido `ahora` (milisegundos).
    const colocar = (ahora: number) => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const cx = W / 2;
      const cy = H / 2;
      const base = Math.min(W, H);
      const lejos = Math.max(W, H) * 0.75; // desde afuera de la pantalla
      const t = Math.max(0, (ahora - inicio) / 1000);

      elementos.forEach((el, i) => {
        const { w, h } = medidas[i];
        const esInterior = i < EN_INTERIOR;
        const anillo = ANILLOS[esInterior ? 0 : 1];
        const enEsteAnillo = esInterior ? EN_INTERIOR : TARJETAS - EN_INTERIOR;
        const lugar = esInterior ? i : i - EN_INTERIOR;
        const angulo0 = (lugar * TAU) / enEsteAnillo + anillo.fase;
        const radioFinal = base * anillo.radio;
        // Entrada: de 0 a 1 en 1,5 s, escalonada por tarjeta (con movimiento reducido, ya está).
        const entrada = reducido ? 1 : easeOutCubic(entre0y1((t - (0.15 + i * 0.12)) / 1.5));
        // Espiral: el radio se cierra mientras el ángulo avanza y da vueltas que se van cerrando.
        const radio = lejos + (radioFinal - lejos) * entrada;
        const vueltas = (1 - entrada) * 2.2 * Math.PI;
        const angulo = angulo0 + (reducido ? 0 : anillo.velocidad * t) + vueltas;
        const flota = reducido ? 0 : Math.sin(t * 1.4 + i) * 6;
        const x = cx + radio * Math.cos(angulo) - w / 2;
        const y = cy + radio * Math.sin(angulo) - h / 2 + flota;
        const giro = reducido ? 0 : Math.sin(t * 0.9 + i) * 3;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${giro}deg) scale(${0.7 + 0.3 * entrada})`;
        el.style.opacity = String(reducido ? 1 : Math.min(1, entrada * 1.6));
      });
    };

    if (reducido) {
      colocar(inicio);
      return;
    }
    const bucle = (ahora: number) => {
      colocar(ahora);
      cuadro = requestAnimationFrame(bucle);
    };
    cuadro = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(cuadro);
  }, []);

  // Al terminar la animación (o al tocar Saltar) se quita del todo: la página queda libre.
  if (!abierta) return null;

  return (
    <section
      id="intro-portada"
      aria-label="Presentación de la tienda"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setAbierta(false);
      }}
    >
      <button type="button" className="intro-saltar" onClick={() => setAbierta(false)}>
        Saltar
      </button>

      <div className="intro-orbita" aria-hidden="true">
        {Array.from({ length: TARJETAS }, (_, i) => (
          <figure
            key={i}
            ref={(el) => {
              tarjetas.current[i] = el;
            }}
            className="intro-tarjeta"
          >
            {fotos[i] && (
              <Image src={fotos[i]} alt="" fill sizes="170px" className="intro-foto" />
            )}
          </figure>
        ))}
      </div>

      <div className="intro-marca">
        <span className="intro-marca-nombre">Feels</span>
        <span className="intro-marca-linea">Indumentaria</span>
      </div>
    </section>
  );
}
