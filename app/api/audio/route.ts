import { NextResponse } from "next/server";
import { API_URL } from "@/lib/api/config";

export const revalidate = 300;

/**
 * Proxy servidor→API de las URLs de audio ambiental gestionadas desde
 * maros-admin (POST/GET /api/Settings/audio). Cacheado por 5 min en ISR/CDN
 * con tag "audio"/"settings" para evitar invocaciones repetidas en cada carga.
 */
export async function GET() {
  try {
    const res = await fetch(`${API_URL}/api/Settings/audio`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 300, tags: ["settings", "audio"] },
    });
    if (!res.ok) {
      return NextResponse.json(
        { navidad: null, nosotros: null },
        { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
      );
    }
    const data = await res.json();
    return NextResponse.json(
      {
        navidad: data?.navidad ?? null,
        nosotros: data?.nosotros ?? null,
      },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch {
    return NextResponse.json(
      { navidad: null, nosotros: null },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  }
}
