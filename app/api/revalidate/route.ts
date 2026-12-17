import { revalidateTag, revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

function getCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const allowedOrigin = origin || process.env.NEXT_PUBLIC_MAROS_ADMIN_URL || "*";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-revalidate-secret",
    "Vary": "Origin",
  };
}

function getExpectedSecret(): string {
  return (
    process.env.REVALIDATION_SECRET ||
    process.env.NEXT_PUBLIC_REVALIDATION_SECRET ||
    "maros-secret-key"
  );
}

function revalidateStorefront(tag?: string | null, path?: string | null) {
  if (tag) {
    revalidateTag(tag, { expire: 0 });
  }
  if (path) {
    revalidatePath(path, "page");
  }

  // Cuando cambian productos, refrescar también home, catálogo, detalle y cotizador
  if (tag === "products" || tag === "catalog" || tag === "featured-catalog" || tag === "home") {
    revalidateTag("products", { expire: 0 });
    revalidateTag("catalog", { expire: 0 });
    revalidateTag("home", { expire: 0 });
    revalidateTag("featured-catalog", { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath("/catalogo", "page");
    revalidatePath("/colecciones", "page");
    revalidatePath("/colecciones/[id]", "page");
    revalidatePath("/productos/[slug]", "page");
    revalidatePath("/cotizar", "page");
  }

  // Cuando cambia el blog
  if (tag === "blog") {
    revalidateTag("blog", { expire: 0 });
    revalidatePath("/blog", "page");
    revalidatePath("/blog/[slug]", "page");
  }

  // Cuando cambia la galería
  if (tag === "gallery") {
    revalidateTag("gallery", { expire: 0 });
    revalidatePath("/galeria", "page");
  }

  // Cuando cambia configuración o audio
  if (tag === "settings" || tag === "audio") {
    revalidateTag("settings", { expire: 0 });
    revalidateTag("audio", { expire: 0 });
  }

  // Cuando cambian categorías o colecciones, refrescar rutas principales
  if (tag === "categories" || tag === "collections") {
    revalidatePath("/", "page");
    revalidatePath("/catalogo", "page");
    revalidatePath("/colecciones", "page");
  }

  // Si no se especifica tag/path o es 'all', revalidar tags y rutas principales de la tienda
  if ((!tag && !path) || tag === "all") {
    revalidateTag("categories", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("catalog", { expire: 0 });
    revalidateTag("blog", { expire: 0 });
    revalidateTag("gallery", { expire: 0 });
    revalidateTag("audio", { expire: 0 });
    revalidateTag("home-content", { expire: 0 });
    revalidateTag("home", { expire: 0 });
    revalidateTag("featured-catalog", { expire: 0 });
    revalidateTag("season", { expire: 0 });
    revalidateTag("settings", { expire: 0 });
    revalidateTag("testimonials", { expire: 0 });
    revalidateTag("collections", { expire: 0 });
    revalidateTag("page-headers", { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath("/catalogo", "page");
    revalidatePath("/colecciones", "page");
    revalidatePath("/productos/[slug]", "page");
    revalidatePath("/cotizar", "page");
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = getCorsHeaders(request);

  try {
    const body = await request.json().catch(() => ({}));
    const secret =
      request.headers.get("x-revalidate-secret") ||
      request.nextUrl.searchParams.get("secret") ||
      body.secret;

    if (secret !== getExpectedSecret()) {
      return NextResponse.json(
        { message: "Invalid secret" },
        { status: 401, headers: corsHeaders }
      );
    }

    const tag = body.tag || request.nextUrl.searchParams.get("tag");
    const path = body.path || request.nextUrl.searchParams.get("path");

    revalidateStorefront(tag, path);

    return NextResponse.json(
      {
        revalidated: true,
        tag: tag || null,
        path: path || null,
        now: Date.now(),
      },
      { headers: corsHeaders }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error during revalidation";
    return NextResponse.json(
      { message },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET(request: NextRequest) {
  const corsHeaders = getCorsHeaders(request);
  const secret = request.nextUrl.searchParams.get("secret");

  if (secret !== getExpectedSecret()) {
    return NextResponse.json(
      { message: "Invalid secret" },
      { status: 401, headers: corsHeaders }
    );
  }

  const tag = request.nextUrl.searchParams.get("tag");
  const path = request.nextUrl.searchParams.get("path");

  revalidateStorefront(tag, path);

  return NextResponse.json(
    {
      revalidated: true,
      tag,
      path,
      now: Date.now(),
    },
    { headers: corsHeaders }
  );
}
