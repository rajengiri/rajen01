import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { consultationRpc } from "@/lib/consultation-store";

const maxRequestBytes = 24_000;
const referenceSchema = z.string().uuid();
const contactSchema = z.object({
  requestId: referenceSchema,
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().max(200).email(),
  phone: z.string().trim().min(1).max(40),
  company: z.string().trim().min(1).max(150),
  website: z.string().trim().max(300).refine(value =>
    value === "" || (/^https?:\/\//i.test(value) && z.string().url().safeParse(value).success),
    "Enter a valid website URL beginning with https:// or http://.",
  ),
  need: z.enum([
    "AI Marketing Strategy", "Digital Marketing Strategy", "Lead Generation",
    "SEO & Online Visibility", "Content Marketing", "Marketing Automation", "Not sure yet",
  ]),
  message: z.string().trim().min(20).max(5000),
  companyFax: z.string().max(0),
});

type Acceptance =
  | { state: "accepted"; reference: string }
  | { state: "conflict" | "limited" };

const unavailable = "We couldn't confirm your submission right now. Your entries are still here. Please try again.";

async function readContactJson(request: Request): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > maxRequestBytes) {
    throw new Error("Invalid body");
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxRequestBytes) throw new Error("Body too large");
      body += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export async function POST(request: Request) {
  // Next can construct request.url with its internal bind address. Compare
  // the browser origin with the host it actually requested instead.
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const protocol = forwardedProtocol === "https" || forwardedProtocol === "http"
    ? forwardedProtocol + ":"
    : url.protocol;
  if (request.headers.get("origin") !== `${protocol}//${host}` ||
      request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return NextResponse.json({ message: "Invalid request." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await readContactJson(request);
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({
      message: "Please review the highlighted fields.",
      errors: parsed.error.flatten().fieldErrors,
    }, { status: 400 });
  }

  const hashKey = process.env.CONTACT_HASH_SECRET;
  if (!hashKey || hashKey.length < 32) {
    return NextResponse.json({ message: unavailable }, { status: 503 });
  }
  const { requestId, companyFax: _companyFax, ...details } = parsed.data;
  void _companyFax;
  const source = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  const hash = (namespace: string, value: string) =>
    createHmac("sha256", hashKey).update(`${namespace}:${value}`).digest("hex");

  try {
    const result = await consultationRpc<Acceptance>("accept_consultation", {
      p_id: requestId,
      p_fingerprint: hash("enquiry", JSON.stringify(details)),
      p_source_hash: hash("source", source),
      p_email_hash: hash("email", details.email),
      p_details: details,
    });
    if (result.state === "limited") {
      return NextResponse.json({ message: "Too many requests. Please wait a few minutes before trying again." },
        { status: 429, headers: { "Retry-After": "600" } });
    }
    if (result.state === "conflict") {
      return NextResponse.json({ message: unavailable }, { status: 409 });
    }
    if (result.state !== "accepted" || !referenceSchema.safeParse(result.reference).success) {
      throw new Error("Unexpected storage result");
    }
    return NextResponse.json({ accepted: true, reference: result.reference }, { status: 202 });
  } catch {
    console.error("[consultation] durable acceptance could not be confirmed");
    return NextResponse.json({ message: unavailable }, { status: 503 });
  }
}
