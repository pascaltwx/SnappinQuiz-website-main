import { NextResponse } from "next/server";

const locales = ["de", "en"];
const defaultLocale = "de";
const PUBLIC_FILE = /\.[^/]+$/;

function hasLocalePrefix(pathname) {
  return locales.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));
}

function parseAcceptLanguage(headerValue) {
  if (!headerValue) {
    return [];
  }

  return headerValue
    .split(",")
    .map((entry) => {
      const [tagPart, qPart] = entry.trim().split(";");
      const qValue = qPart?.startsWith("q=") ? Number.parseFloat(qPart.slice(2)) : 1;
      return {
        tag: tagPart.toLowerCase(),
        q: Number.isFinite(qValue) ? qValue : 1,
      };
    })
    .filter((entry) => Boolean(entry.tag))
    .sort((a, b) => b.q - a.q)
    .map((entry) => entry.tag);
}

function detectLocale(request) {
  const accepted = parseAcceptLanguage(request.headers.get("accept-language"));
  for (const tag of accepted) {
    const baseLocale = tag.split("-")[0];
    if (locales.includes(baseLocale)) {
      return baseLocale;
    }
  }

  return defaultLocale;
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || PUBLIC_FILE.test(pathname)) {
    return NextResponse.next();
  }

  if (hasLocalePrefix(pathname)) {
    return NextResponse.next();
  }

  const locale = detectLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;

  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
