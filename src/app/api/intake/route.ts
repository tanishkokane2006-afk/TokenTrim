import { NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  checkRateLimit,
  reconcileDailyLlmBudgetUsd,
  reserveDailyLlmBudgetUsd,
} from "@/lib/db";
import {
  IntakeRequestSchema,
  UpstreamLlmError,
  WORST_CASE_INTAKE_COST_USD,
  callIntakeLlm,
  getDailySpendCapUsd,
  isAiIntakeEnabled,
  parseAndValidateIntakeJson,
} from "@/lib/intake";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  let rate;
  try {
    const ip = getClientIp(request);
    rate = await checkRateLimit(`intake:${ip}`, 10, 60_000);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_UNCONFIGURED" },
        { status: 503 },
      );
    }
    throw err;
  }

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait a minute or use the manual form below.",
        code: "RATE_LIMITED",
      },
      { status: 429 },
    );
  }

  if (process.env.AI_ENABLED === "false") {
    return NextResponse.json(
      {
        error: "AI intake is currently disabled (AI_ENABLED=false). Please use the manual form below.",
        code: "AI_DISABLED",
      },
      { status: 503 },
    );
  }

  if (!isAiIntakeEnabled()) {
    return NextResponse.json(
      {
        error: "AI intake key is not configured on the server. Please use the manual form below.",
        code: "AI_UNCONFIGURED",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload.", code: "BAD_REQUEST" },
      { status: 400 },
    );
  }

  const parsedReq = IntakeRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      {
        error: parsedReq.error.issues[0]?.message ?? "Invalid description.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 },
    );
  }

  const dailyCap = getDailySpendCapUsd();
  let reservation: { allowed: boolean; spentAfterUsd: number };
  try {
    reservation = await reserveDailyLlmBudgetUsd(WORST_CASE_INTAKE_COST_USD, dailyCap);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_UNCONFIGURED" },
        { status: 503 },
      );
    }
    throw err;
  }

  if (!reservation.allowed) {
    return NextResponse.json(
      {
        error:
          `Daily AI intake budget cap ($${dailyCap.toFixed(2)}/day) has been reached. AI intake is paused until 00:00 UTC — please use the manual workload builder below.`,
        code: "DAILY_CAP_REACHED",
      },
      { status: 429 },
    );
  }

  try {
    const llmResult = await callIntakeLlm(parsedReq.data.description);
    await reconcileDailyLlmBudgetUsd(
      WORST_CASE_INTAKE_COST_USD,
      llmResult.estimatedCostUsd,
    ).catch(() => {});
    const extracted = parseAndValidateIntakeJson(llmResult.rawText);

    return NextResponse.json({
      ok: true,
      extracted,
    });
  } catch (err) {
    if (err instanceof UpstreamLlmError) {
      console.warn("[intake] upstream LLM failure", {
        status: err.status,
        isQuotaError: err.isQuotaError,
      });
      await reconcileDailyLlmBudgetUsd(
        WORST_CASE_INTAKE_COST_USD,
        err.isQuotaError ? 0 : 0.005,
      ).catch(() => {});
      if (err.isQuotaError) {
        return NextResponse.json(
          {
            error:
              "Upstream AI intake quota or rate limit was reached. Please use the manual workload builder below.",
            code: "PROVIDER_QUOTA_EXCEEDED",
          },
          { status: 429 },
        );
      }
    } else {
      console.warn("[intake] parse or timeout failure", {
        errorName: err instanceof Error ? err.name : "UnknownError",
      });
      await reconcileDailyLlmBudgetUsd(WORST_CASE_INTAKE_COST_USD, 0.005).catch(() => {});
    }

    const message =
      err instanceof Error && err.name === "TimeoutError"
        ? "AI intake timed out. Please fill in your workload manually below."
        : "Could not cleanly parse that description into structured workloads. Please adjust or enter lines manually below.";

    return NextResponse.json(
      {
        error: message,
        code: "PARSE_FAILED",
      },
      { status: 422 },
    );
  }
}
