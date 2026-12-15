/**
 * Server-only calls to the admin's service endpoints (`/api/v1/admin/*`),
 * e.g. the M7 review-summary endpoints. Ported from dna-frontend.
 *
 * Auth (contract › "M7 AI summaries › Service endpoints"): the admin service
 * user's API key goes in `X-Spree-Token` (from `DNA_ADMIN_SERVICE_TOKEN`),
 * replacing the storefront's public key, and no `Authorization` header is
 * sent. Built on `dnaFetch`, so JSON handling and `DnaApiError` match.
 *
 * Base URL: in the browser `dnaFetch` calls the same-origin `/api/v1` (Next
 * rewrites proxy it), which doesn't exist for a server route. This always
 * calls the admin directly with an absolute URL, resolved like
 * `lib/server/spreeServer.ts`: `SPREE_API_URL` (server-only, e.g. the
 * in-cluster address), then `NEXT_PUBLIC_SPREE_API_URL`, then localhost.
 */
import { dnaFetch, DnaFetchOptions } from "./dnaFetch";

export class DnaAdminConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DnaAdminConfigError";
    Object.setPrototypeOf(this, DnaAdminConfigError.prototype);
  }
}

export const isDnaAdminServiceConfigured = (): boolean =>
  Boolean(process.env.DNA_ADMIN_SERVICE_TOKEN);

/** Absolute admin origin for server-side calls (no trailing slash). */
export const adminServerBaseUrl = (): string =>
  (
    process.env.SPREE_API_URL ||
    process.env.NEXT_PUBLIC_SPREE_API_URL ||
    "http://localhost:8080"
  ).replace(/\/+$/, "");

/** Per-request timeout for service calls. */
const ADMIN_REQUEST_TIMEOUT_MS = 30_000;

export type DnaAdminFetchOptions = Omit<
  DnaFetchOptions,
  "auth" | "bearerToken" | "reviewToken" | "formData" | "baseUrl"
>;

export async function dnaAdminFetch<T>(
  path: string,
  options: DnaAdminFetchOptions = {}
): Promise<T> {
  if (typeof window !== "undefined") {
    throw new DnaAdminConfigError("dnaAdminFetch is server-only.");
  }
  const serviceToken = process.env.DNA_ADMIN_SERVICE_TOKEN;
  if (!serviceToken) {
    throw new DnaAdminConfigError("DNA_ADMIN_SERVICE_TOKEN is not set.");
  }
  const { headers, signal, ...rest } = options;
  // The per-request timeout always applies; a caller's signal (e.g. a run
  // deadline shared by many requests) can end the request sooner.
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(signal?.reason);
  if (signal?.aborted) abortFromCaller();
  else signal?.addEventListener("abort", abortFromCaller, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException("Timed out", "TimeoutError")),
    ADMIN_REQUEST_TIMEOUT_MS
  );
  try {
    return await dnaFetch<T>(path, {
      ...rest,
      auth: "none",
      baseUrl: adminServerBaseUrl(),
      signal: controller.signal,
      headers: {
        ...headers,
        // Overrides the storefront key dnaFetch sets by default.
        "X-Spree-Token": serviceToken
      }
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}
