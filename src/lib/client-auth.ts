"use client";

import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export function redirectToLogin(router: AppRouterInstance) {
  const nextPath =
    typeof window === "undefined"
      ? "/dashboard"
      : `${window.location.pathname}${window.location.search}`;
  router.push(`/login?next=${encodeURIComponent(nextPath)}`);
}

export function handleUnauthorized(response: Response, router: AppRouterInstance) {
  if (response.status === 401) {
    redirectToLogin(router);
    return true;
  }

  return false;
}
