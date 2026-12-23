export function isAppRouteActive(pathname: string, route: string): boolean {
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  const normalizedRoute = route.replace(/\/+$/, "") || "/";

  return normalizedRoute === "/"
    ? normalizedPathname === "/"
    : normalizedPathname === normalizedRoute ||
        normalizedPathname.startsWith(`${normalizedRoute}/`);
}
