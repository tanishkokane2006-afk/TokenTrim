import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { optimizeWorkloads } from "@/lib/cost-engine";
import {
  DatabaseNotConfiguredError,
  checkRateLimit,
  saveReportAndLead,
} from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { getModelOrThrow } from "@/lib/models";
import { getClientIp } from "@/lib/rate-limit";
import { LeadCaptureRequestSchema } from "@/lib/types";

function getAppBaseUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  let rate;
  try {
    const ip = getClientIp(request);
    rate = await checkRateLimit(`leads:${ip}`, 10, 60_000);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = LeadCaptureRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid submission fields.",
      },
      { status: 400 },
    );
  }

  // Validate every modelId against catalog & recompute report deterministically on the server
  try {
    for (const w of parsed.data.workloads) {
      getModelOrThrow(w.modelId);
    }
  } catch {
    return NextResponse.json(
      { error: "One or more selected models are invalid." },
      { status: 400 },
    );
  }

  const report = optimizeWorkloads(parsed.data.workloads);
  const slug = randomBytes(9).toString("base64url");

  try {
    const saved = await saveReportAndLead({
      slug,
      workloads: parsed.data.workloads,
      report,
      email: parsed.data.email,
      company: parsed.data.company,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand,
      notifyPriceDrops: parsed.data.notifyPriceDrops,
    });

    const reportPath = `/r/${slug}`;
    const reportUrl = `${getAppBaseUrl(request)}${reportPath}`;

    let emailResult: { sent: boolean; skippedReason?: string } = {
      sent: false,
      skippedReason: "Not attempted",
    };

    try {
      emailResult = await sendReportEmail({
        to: parsed.data.email,
        reportUrl,
        currentMonthlyUsd: report.totals.baselineCost,
        optimizedMonthlyUsd: report.totals.finalCost,
        annualSavingsUsd: report.totals.annualSavings,
      });
    } catch (emailErr) {
      emailResult = {
        sent: false,
        skippedReason:
          emailErr instanceof Error ? emailErr.message : "Email dispatch failed",
      };
    }

    return NextResponse.json({
      ok: true,
      slug,
      reportPath,
      reportUrl,
      storage: saved.storage,
      emailSent: emailResult.sent,
      emailNote: emailResult.skippedReason,
    });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("Failed to save report and lead:", err);
    return NextResponse.json(
      { error: "Could not save your report right now. Please try again." },
      { status: 500 },
    );
  }
}
