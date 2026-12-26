import { z } from "zod";
export { z };

export type Viewer = { isOwner: boolean };
export type InferenceOptions<T> = {
  schema: z.ZodType<T>;
  system?: string;
  timeout_secs?: number;
  images?: { dataBase64: string; mediaType?: string; mimeType?: string; caption?: string }[];
};
export type Ctx = {
  db<TSchema extends Record<string, unknown>>(): import("drizzle-orm/libsql").LibSQLDatabase<TSchema>;
  viewer: Viewer;
  invalidateQueries(): void;
  inference: { complete<T>(prompt: string, options: InferenceOptions<T>): Promise<T> };
  tool: { web_search(query: string, options?: { since?: string }): Promise<{ content: { results: { title: string; url?: string; snippet?: string; source?: string; published_at?: string; last_updated_raw?: string }[] } }> };
};
export type ActionDef<Req, Res> = {
  description: string;
  request: z.ZodType<Req>;
  response: z.ZodType<Res>;
  handler(ctx: Ctx, args: Req): Promise<Res> | Res;
};
export type ActionsModule = Record<string, ActionDef<any, any>>;
export function defineAction<Req, Res>(def: ActionDef<Req, Res>): ActionDef<Req, Res> { return def; }
