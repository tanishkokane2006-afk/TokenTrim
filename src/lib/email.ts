import { Resend } from "resend";

export interface SendReportEmailInput {
  to: string;
  reportUrl: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  annualSavingsUsd: number;
}

export interface SendReportEmailResult {
  sent: boolean;
  skippedReason?: string;
  messageId?: string;
}

export async function sendReportEmail(
  input: SendReportEmailInput,
): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      skippedReason: "RESEND_API_KEY not configured",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";
  const resend = new Resend(apiKey);

  const fmt = (n: number) =>
    n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });

  const { data, error } = await resend.emails.send({
    from,
    to: [input.to],
    subject: `Your TokenTrim LLM Savings Report: ${fmt(input.annualSavingsUsd)}/yr potential savings`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; font-size: 20px;">Your TokenTrim Savings Report is Ready</h2>
        <p style="margin: 0 0 16px; color: #475569; line-height: 1.5;">
          Here is the summary of your LLM workload optimization analysis from Meterline's TokenTrim:
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 20px;">
          <p style="margin: 0 0 6px;"><strong>Current monthly spend:</strong> ${fmt(input.currentMonthlyUsd)}/mo</p>
          <p style="margin: 0 0 6px;"><strong>Optimized monthly spend:</strong> ${fmt(input.optimizedMonthlyUsd)}/mo</p>
          <p style="margin: 0; color: #047857; font-size: 18px;"><strong>Projected annual savings: ${fmt(input.annualSavingsUsd)}/yr</strong></p>
        </div>
        <a href="${input.reportUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
          View Full Interactive Report
        </a>
        <p style="margin: 20px 0 0; font-size: 12px; color: #64748b;">
          Shareable link (your email & company are hidden from the public report): <br/>
          <a href="${input.reportUrl}" style="color: #0284c7;">${input.reportUrl}</a>
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message}`);
  }

  return {
    sent: true,
    messageId: data?.id,
  };
}
