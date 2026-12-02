import createMiddleware from "next-intl/middleware";
import { routing } from "./lib/i18n/routing";

export default createMiddleware(routing);
export const config = {
  // TEST PROTOTYPE (2026-11-15): /admin is excluded so the admin pages
  // (plain routes outside [locale], e.g. /admin/marbles) are served
  // directly instead of being redirected to /fr/admin/... (which has no
  // route and 404s).
  matcher: ["/", "/(fr|en)/:path*", "/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
