import { timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { consultationRpc } from "@/lib/consultation-store";
import { siteConfig } from "@/lib/site-config";

export const runtime = "nodejs";
export const maxDuration = 45;

type Job = {
  id: string;
  enquiry_id: string;
  kind: "owner" | "customer";
  attempts: number;
  created_at: string;
  details: Record<"name" | "email" | "phone" | "company" | "website" | "need" | "message", string>;
};

type Outcome = "sent" | "retry" | "failed" | "review";

function authorized(request: Request) {
  const secret = process.env.CONTACT_WORKER_SECRET;
  if (!secret || secret.length < 32) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") || "");
  return actual.length === expected.length && timingSafeEqual(expected, actual);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

function emailContent(job: Job) {
  const { name, email, phone, company, website, need, message } = job.details;
  if (job.kind === "owner") {
    const fields = [
      ["Full name", name], ["Email", email], ["WhatsApp", phone], ["Business", company],
      ["Website", website || "Not provided"], ["Marketing service", need], ["Message", message],
      ["Submitted at (UTC)", new Date(job.created_at).toISOString()], ["Reference", job.enquiry_id],
    ];
    return {
      to: siteConfig.email,
      replyTo: { name: "", address: email },
      subject: "New Free Consultation Request | Digital Rajen",
      text: fields.map(([label, value]) => `${label}: ${value}`).join("\n"),
      html: `<h1>New free consultation request</h1><dl>${fields.map(([label, value]) =>
        `<dt><strong>${label}</strong></dt><dd>${escapeHtml(value).replace(/\r?\n/g, "<br>")}</dd>`).join("")}</dl>`,
    };
  }

  const paragraphs = [
    `Dear ${name},`,
    "Thank you for requesting a free digital marketing consultation with Digital Rajen.",
    "We have successfully received your enquiry and look forward to understanding your business goals, challenges, and growth opportunities.",
    "At Digital Rajen, we help small and medium-sized businesses generate qualified leads, increase sales, and grow revenue through AI-powered digital marketing strategies.",
    "We will contact you as soon as possible to discuss your requirements and arrange your free consultation.",
    "Thank you for trusting Digital Rajen.",
  ];
  const signature = ["Best regards,", "Rajendra Giri", "AI-Powered Digital Marketing", "Digital Rajen"];
  const websiteUrl = "https://www.digitalrajen.com/";
  return {
    to: { name: "", address: email },
    replyTo: siteConfig.email,
    subject: "Thank You for Your Free Consultation Request | Digital Rajen",
    text: [...paragraphs, signature.join("\n"), `Website: ${websiteUrl}\nEmail: ${siteConfig.email}`].join("\n\n"),
    html: `<div style="max-width:600px;margin:auto;padding:20px;font-family:Arial,sans-serif;line-height:1.6;color:#182235">
      <h1 style="font-size:1.35em;color:#145ee8">Thank you for your consultation request</h1>
      ${paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join("")}
      <p>${signature.join("<br>")}</p>
      <p>Website: <a href="${websiteUrl}">${websiteUrl}</a><br>Email: <a href="mailto:${siteConfig.email}">${siteConfig.email}</a></p>
    </div>`,
  };
}

function deliveryFailure(error: unknown): Outcome {
  const smtp = error as { responseCode?: number; code?: string; command?: string } | null;
  if (smtp?.responseCode && smtp.responseCode >= 400 && smtp.responseCode < 500) return "retry";
  if (smtp?.responseCode && smtp.responseCode >= 500) return "failed";
  if (smtp?.command && /^(CONN|EHLO|HELO|STARTTLS|MAIL FROM|RCPT TO)\b/.test(smtp.command) &&
      ["ETIMEDOUT", "ESOCKET", "ECONNECTION", "EDNS"].includes(smtp.code ?? "")) return "retry";
  return "review";
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { CONTACT_SMTP_HOST: host, CONTACT_SMTP_USER: user, CONTACT_SMTP_PASSWORD: pass } = process.env;
  if (!host || !user || !pass) {
    return NextResponse.json({ error: "SMTP is unavailable" }, { status: 503 });
  }

  const smtp = nodemailer.createTransport({
    host, port: 465, secure: true, auth: { user, pass },
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
    disableFileAccess: true, disableUrlAccess: true,
  });

  try {
    const jobs = await consultationRpc<Job[]>("claim_consultation_emails");
    const settled = await Promise.allSettled(jobs.map(async job => {
      let outcome: Outcome;
      try {
        const info = await smtp.sendMail({
          from: { name: "Digital Rajen", address: user },
          messageId: `<${job.id}@digitalrajen.com>`,
          ...emailContent(job),
        });
        outcome = info.accepted.length === 1 ? "sent" : "review";
      } catch (error) {
        outcome = deliveryFailure(error);
      }
      const recorded = await consultationRpc<boolean>("finish_consultation_email", {
        p_id: job.id, p_attempt: job.attempts, p_outcome: outcome,
      });
      if (!recorded) throw new Error("Email outcome lease expired");
      return outcome;
    }));
    const failed = settled.filter(result => result.status === "rejected").length;
    if (failed) console.error("[consultation] could not persist one or more mail outcomes");
    return NextResponse.json({
      claimed: jobs.length,
      sent: settled.filter(result => result.status === "fulfilled" && result.value === "sent").length,
      unresolved: failed,
    }, { status: failed ? 503 : 200 });
  } catch {
    console.error("[consultation] could not claim email outbox jobs");
    return NextResponse.json({ error: "Outbox is unavailable" }, { status: 503 });
  } finally {
    smtp.close();
  }
}
