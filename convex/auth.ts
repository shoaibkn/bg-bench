import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config";
import { resend } from "./resend";

export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  const siteUrl =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins: async (request) => {
      const origins = [
        siteUrl,
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
        process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : "",
      ];

      if (request) {
        const originHeader = request.headers?.get?.("origin");
        if (originHeader) {
          origins.push(originHeader);
        }
        const refererHeader = request.headers?.get?.("referer");
        if (refererHeader) {
          try {
            origins.push(new URL(refererHeader).origin);
          } catch {}
        }
      }

      return origins.filter(Boolean) as string[];
    },
    database: authComponent.adapter(ctx),
    user: {
      deleteUser: {
        enabled: true,
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
    },
    plugins: [
      convex({ authConfig }),
      emailOTP({
        sendVerificationOnSignUp: true,
        async sendVerificationOTP({ email, otp, type }) {
          const from = process.env.AUTH_EMAIL_FROM || "BG Bench <bg-bench@lumin8.in>";
          const subject =
            type === "forget-password"
              ? "Reset your password OTP - BG Bench"
              : "Your BG Bench Verification Code";

          const html = `
            <div style="font-family: sans-serif; max-width: 460px; padding: 24px; border-radius: 12px; background: #09090b; color: #ffffff; border: 1px solid #27272a;">
              <h2 style="color: #818cf8; margin-top: 0; margin-bottom: 8px; font-size: 20px;">BG Bench Enterprise</h2>
              <p style="font-size: 14px; color: #a1a1aa; line-height: 1.5; margin-bottom: 16px;">Your 6-digit email confirmation OTP code is:</p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 20px; background: #18181b; border: 1px solid #3f3f46; border-radius: 8px; text-align: center; color: #38bdf8; margin: 16px 0;">
                ${otp}
              </div>
              <p style="font-size: 12px; color: #71717a; margin-top: 16px;">This OTP code expires in 10 minutes. If you did not request this code, you can safely ignore this message.</p>
            </div>
          `;

          await resend.sendEmail(ctx as any, {
            from,
            to: email,
            subject,
            html,
          });
        },
      }),
    ],
  });
};

