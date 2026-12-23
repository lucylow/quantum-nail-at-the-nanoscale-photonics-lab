import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { isAppRouteActive } from "@/lib/navigation";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    ["/studio", "/studio", true],
    ["/studio/settings", "/studio", true],
    ["/studio/", "/studio", true],
    ["/studio-preview", "/studio", false],
    ["/", "/", true],
    ["///", "/", true],
    ["/lookbook", "/", false],
  ])("identifies active navigation boundaries for %s and %s", (pathname, route, expected) => {
    expect(isAppRouteActive(pathname, route)).toBe(expected);
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    "/ingredients",
    "/microscope",
    "/mixing-lab",
    "/photonics",
    "/quantum-lab",
    "/women-in-science",
    "/glossary",
    "/lookbook",
  ])("matches the dynamic science-room route for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).toBe("/$room");
  });

  it("keeps unknown room URLs on the typed dynamic route for explicit recovery UI", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/not-a-lab-room");

    expect(matches.at(-1)?.routeId).toBe("/$room");
  });
});
