export function GET() {
  return Response.json({
    ok: true, service: "BismarkVault AI",
    aiConfigured: Boolean(process.env.AI_API_KEY && process.env.AI_MODEL),
    databaseConfigured: Boolean(process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL),
    monthlyAiBudgetCapEur: Math.min(10, Number(process.env.AI_MONTHLY_BUDGET_EUR || process.env.AI_MONTHLY_CAP_EUR || "10")),
  }, { headers: { "cache-control": "no-store" } });
}
