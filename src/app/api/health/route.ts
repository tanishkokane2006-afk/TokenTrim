import { NextResponse } from "next/server";
import {
  getDailyLlmSpendUsd,
  isDatabaseConfigured,
  isInMemoryFallbackAllowed,
} from "@/lib/db";
import { getDailySpendCapUsd, isAiIntakeEnabled } from "@/lib/intake";

export async function GET() {
  const databaseConfigured = isDatabaseConfigured();
  const inMemoryAllowed = isInMemoryFallbackAllowed();

  if (!databaseConfigured && !inMemoryAllowed) {
    return NextResponse.json(
      {
        ok: false,
        databaseConfigured: false,
        error:
          "DATABASE_URL is missing in production. Set DATABASE_URL to a Supabase or Neon Postgres instance.",
      },
      { status: 503 },
    );
  }

  const aiFlagEnabled = process.env.AI_ENABLED !== "false";
  const aiConfigured = isAiIntakeEnabled();
  const dailyCapUsd = getDailySpendCapUsd();
  let capReached = false;
  let databaseReachable = !databaseConfigured;

  try {
    const spent = await getDailyLlmSpendUsd();
    capReached = spent >= dailyCapUsd;
    databaseReachable = true;
  } catch {
    if (databaseConfigured) {
      return NextResponse.json(
        {
          ok: false,
          databaseConfigured: true,
          databaseReachable: false,
          error:
            "Postgres connection failed. Verify DATABASE_URL is a valid pooled Postgres URI.",
        },
        { status: 503 },
      );
    }
    capReached = false;
  }

  return NextResponse.json({
    ok: true,
    databaseConfigured,
    databaseReachable,
    inMemoryFallbackActive: !databaseConfigured,
    aiAvailable: aiFlagEnabled && aiConfigured && !capReached,
    aiDisabledByEnv: !aiFlagEnabled,
    dailyCapUsd,
    capReached,
  });
}
