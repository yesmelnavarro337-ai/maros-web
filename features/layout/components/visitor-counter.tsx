"use client";

import { useEffect, useRef, useState } from "react";

function SparkleAccent({ side = "left" }: { side?: "left" | "right" }) {
  const isLeft = side === "left";
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-[#FFF2C2] shrink-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.15)] animate-pulse"
      style={{ animationDuration: "3s" }}
      aria-hidden="true"
    >
      {/* 4-point diamond star in center */}
      <path
        d="M18 4C18 11.7 11.7 18 4 18C11.7 18 18 24.3 18 32C18 24.3 24.3 18 32 18C24.3 18 18 11.7 18 4Z"
        fill="currentColor"
      />
      {/* Radiating accent rays */}
      {isLeft ? (
        <>
          <path d="M8 8L4 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 28L4 32" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5 18H1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M28 8L32 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M28 28L32 32" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M31 18H35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

const VISITOR_COUNTED_KEY = "maros_visitor_counted_v1";
const VISITOR_LAST_COUNT_KEY = "maros_visitor_last_count_v1";
const PEEK_INTERVAL_MS = 60_000;

let cachedVisitorCount: number | null = null;
let inFlightVisitorPromise: Promise<number | null> | null = null;

function registerOrReadVisitorOnce(): Promise<number | null> {
  if (cachedVisitorCount !== null) return Promise.resolve(cachedVisitorCount);
  if (inFlightVisitorPromise) return inFlightVisitorPromise;

  let alreadyCounted = false;
  let storedCount: number | null = null;
  if (typeof window !== "undefined") {
    try {
      alreadyCounted = sessionStorage.getItem(VISITOR_COUNTED_KEY) === "1";
      const raw = sessionStorage.getItem(VISITOR_LAST_COUNT_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) storedCount = parsed;
      }
    } catch {}
  }

  if (alreadyCounted && storedCount !== null) {
    cachedVisitorCount = storedCount;
    return Promise.resolve(storedCount);
  }

  const endpoint = alreadyCounted ? "/api/visitors?peek=1" : "/api/visitors";
  inFlightVisitorPromise = fetch(endpoint, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    ...(alreadyCounted ? {} : { cache: "no-store" as const }),
  })
    .then(async (res) => {
      if (!res.ok) throw new Error("Status " + res.status);
      const data = await res.json();
      const value = typeof data.visitors === "number" ? data.visitors : null;
      if (value !== null) {
        cachedVisitorCount = value;
        try {
          sessionStorage.setItem(VISITOR_COUNTED_KEY, "1");
          sessionStorage.setItem(VISITOR_LAST_COUNT_KEY, String(value));
        } catch {}
      }
      return value;
    })
    .catch((err) => {
      console.warn("No se pudo obtener contador de visitantes:", err);
      return storedCount;
    })
    .finally(() => {
      inFlightVisitorPromise = null;
    });

  return inFlightVisitorPromise;
}

export function VisitorCounter() {
  const [count, setCount] = useState<number | null>(() => cachedVisitorCount);
  const [isUpdating, setIsUpdating] = useState(false);
  // Espejo del último valor conocido para decidir si el sondeo trae novedades
  // sin depender del closure de `count` (evita recrear el intervalo).
  const countRef = useRef<number | null>(cachedVisitorCount);
  const animationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Carga inicial: solo suma +1 una vez por sesión del navegador.
    registerOrReadVisitorOnce().then((value) => {
      if (!cancelled && typeof value === "number") {
        countRef.current = value;
        setCount(value);
      }
    });

    // Sondeo en segundo plano: SOLO lee (peek) cuando la pestaña está visible.
    const fetchPeek = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/visitors?peek=1");
        if (!res.ok) throw new Error("Status " + res.status);
        const data = await res.json();
        if (
          !cancelled &&
          typeof data.visitors === "number" &&
          (countRef.current === null || data.visitors > countRef.current)
        ) {
          countRef.current = data.visitors;
          cachedVisitorCount = data.visitors;
          try {
            sessionStorage.setItem(VISITOR_LAST_COUNT_KEY, String(data.visitors));
          } catch {}
          setCount(data.visitors);
          setIsUpdating(true);
          if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
          animationTimerRef.current = setTimeout(() => setIsUpdating(false), 600);
        }
      } catch (err) {
        console.warn("Error al sincronizar contador:", err);
      }
    };

    const interval = setInterval(fetchPeek, PEEK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
      if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
    };
  }, []);

  // Formato estricto es-CO con separador de miles en puntos (ej: 1.251)
  const formattedCount = new Intl.NumberFormat("es-CO").format(count ?? 500);

  return (
    <div className="flex items-center justify-center gap-3 sm:gap-4 my-2 select-none">
      {/* Destello / Chispa dorada izquierda */}
      <SparkleAccent side="left" />

      {/* Cápsula / Pill Central */}
      <div className="flex flex-col items-center justify-center px-10 sm:px-14 py-2.5 sm:py-3 rounded-full border border-brand-gold-foreground/30 bg-black/10 backdrop-blur-xs shadow-inner">
        {/* Línea Superior: Corazón Rosa + Cifra en Negrita */}
        <div className="flex items-center justify-center gap-2 leading-none">
          {/* Corazón pastel suave */}
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="#FDB5BA"
            className="shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.2)]"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>

          {/* Número de visitas destacado */}
          <span
            className={`inline-block font-sans text-2xl sm:text-3xl font-bold text-brand-gold-foreground tracking-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)] transition-all duration-300 ${
              isUpdating ? "scale-110 brightness-125" : "scale-100"
            }`}
          >
            {formattedCount}
          </span>
        </div>

        {/* Línea Inferior: Texto exacto en minúsculas */}
        <p className="font-sans text-xs sm:text-[13px] text-brand-gold-foreground/90 font-normal tracking-wide mt-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
          personitas que pasaron por aquí
        </p>
      </div>

      {/* Destello / Chispa dorada derecha */}
      <SparkleAccent side="right" />
    </div>
  );
}
