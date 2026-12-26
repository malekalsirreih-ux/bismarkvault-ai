import { QueryClient } from "@tanstack/react-query";
import type { ActionDef, ActionsModule } from "../../server/src/runtime";

export const spaceQueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1 }, mutations: { retry: 0 } },
});

export type ApiRequest<A, K extends keyof A> = A[K] extends (args: infer T) => any ? T : A[K] extends ActionDef<infer T, any> ? T : never;
export type ApiResponse<A, K extends keyof A> = A[K] extends (...args: any[]) => Promise<infer T> ? T : A[K] extends ActionDef<any, infer T> ? T : never;

export function createActionClient<A extends ActionsModule>() {
  return new Proxy({} as any, {
    get(_target, prop) {
      if (typeof prop !== "string") return undefined;
      return async (args: unknown = {}) => {
        const res = await fetch("/api/actions", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: prop, args }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error([payload?.error || `Request failed (${res.status})`, payload?.code ? `(${payload.code})` : ""].filter(Boolean).join(" "));
        return payload.result;
      };
    },
  }) as { [K in keyof A]: (args: ApiRequest<A, K>) => Promise<ApiResponse<A, K>> };
}

export function SafeAreaTopScrim({ backgroundColor }: { backgroundColor?: string }) {
  return <div aria-hidden style={{ height: "env(safe-area-inset-top)", background: backgroundColor }} />;
}

export async function fileToBase64(file: File): Promise<{ dataBase64: string; mediaType: string; mimeType: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const mediaType = file.type || "application/octet-stream"; return { dataBase64: btoa(binary), mediaType, mimeType: mediaType };
}

// Standalone replacement for the host macro: field limits are enforced
// server-side by Zod; the browser receives generous native caps only.
export function actionFields<A extends ActionsModule>() {
  const field = new Proxy({}, { get: () => ({ maxLength: 200_000 }) });
  return new Proxy({}, { get: () => field }) as {
    [K in keyof A]: Record<string, { maxLength: number }>;
  };
}
