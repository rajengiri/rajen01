import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const details = {
  name: "<Synthetic Visitor>", email: "CASE@example.com", phone: "5550100",
  company: "Testing", website: "", need: "Not sure yet",
  message: "This is a synthetic consultation enquiry.", companyFax: "",
};
const enquiry = { ...details, requestId: randomUUID() };

function load(file, replacements, env = {}) {
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports, URL, TextDecoder, Buffer, AbortController, crypto: { randomUUID },
    window: { setTimeout, clearTimeout }, process: { env }, console,
    fetch: replacements.fetch,
    require: id => id === "next/server" ? { NextResponse: Response } : replacements[id] ?? require(id),
  });
  return exports;
}

function request(body, origin = "https://www.digitalrajen.com") {
  return new Request("https://www.digitalrajen.com/api/contact", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", "x-vercel-forwarded-for": "192.0.2.1" },
    body: JSON.stringify(body),
  });
}

test("accepts only durable writes, validates fields and origin, and respects limits", async () => {
  let writes = 0;
  let state = "accepted";
  const store = { consultationRpc: async (name, args) => {
    writes++;
    assert.equal(name, "accept_consultation");
    assert.equal(args.p_details.email, "case@example.com");
    assert.equal(args.p_source_hash.length, 64);
    assert.equal(args.p_details.companyFax, undefined);
    if (state === "unavailable") throw new Error("test storage failure");
    return { state, reference: args.p_id };
  } };
  const { POST } = load("app/api/contact/route.ts", { "@/lib/consultation-store": store },
    { CONTACT_HASH_SECRET: "h".repeat(64) });

  const response = await POST(request(enquiry));
  assert.equal(response.status, 202);
  assert.equal((await response.json()).reference, enquiry.requestId);
  const proxied = new Request("http://localhost:3000/api/contact", {
    method: "POST",
    headers: {
      Host: "www.digitalrajen.com", "X-Forwarded-Proto": "https",
      Origin: "https://www.digitalrajen.com", "Content-Type": "application/json",
    },
    body: JSON.stringify(enquiry),
  });
  assert.equal((await POST(proxied)).status, 202);
  assert.equal((await POST(request({ ...enquiry, email: "invalid" }))).status, 400);
  assert.equal((await POST(request({ ...enquiry, website: "javascript:alert(1)" }))).status, 400);
  assert.equal((await POST(request({ ...enquiry, companyFax: "spam" }))).status, 400);
  assert.equal((await POST(request({ ...enquiry, message: "x".repeat(25_000) }))).status, 400);
  assert.equal((await POST(request(enquiry, "https://example.net"))).status, 403);
  assert.equal(writes, 2);
  state = "limited";
  assert.equal((await POST(request(enquiry))).status, 429);
  state = "conflict";
  assert.equal((await POST(request(enquiry))).status, 409);
  state = "unavailable";
  assert.equal((await POST(request(enquiry))).status, 503);
});

test("prevents unauthorized outbox access and formats both emails safely", async () => {
  const messages = [];
  const outcomes = [];
  const store = { consultationRpc: async (name, args) => {
    if (name === "claim_consultation_emails") {
      return ["owner", "customer"].map((kind, index) => ({
        id: `test-${index}`, enquiry_id: enquiry.requestId, kind, attempts: 1,
        created_at: "2026-12-15T12:00:00Z", details,
      }));
    }
    outcomes.push(args.p_outcome);
    return true;
  } };
  const smtp = { createTransport: config => {
    assert.equal(config.secure, true);
    return {
      async sendMail(message) {
        messages.push(message);
        if (message.subject.startsWith("Thank")) {
          throw Object.assign(new Error("temporary rejection"), { responseCode: 451 });
        }
        return { accepted: [message.to] };
      },
      close() {},
    };
  } };
  const secret = "w".repeat(64);
  const { POST } = load("app/api/contact/outbox/route.ts", {
    "@/lib/consultation-store": store,
    "@/lib/site-config": { siteConfig: { email: "owner@example.com" } },
    nodemailer: smtp,
  }, {
    CONTACT_WORKER_SECRET: secret, CONTACT_SMTP_HOST: "smtp.example.com",
    CONTACT_SMTP_USER: "sender@example.com", CONTACT_SMTP_PASSWORD: "synthetic",
  });
  const invoke = token => POST(new Request("https://www.digitalrajen.com/api/contact/outbox", {
    method: "POST", headers: { Authorization: token },
  }));
  assert.equal((await invoke("invalid")).status, 401);
  assert.equal(messages.length, 0);
  assert.equal((await invoke(`Bearer ${secret}`)).status, 200);
  assert.deepEqual(outcomes.sort(), ["retry", "sent"]);
  assert.equal(messages[0].to, "owner@example.com");
  assert(messages[0].html.includes("&lt;Synthetic Visitor&gt;"));
  assert(messages[0].text.includes(enquiry.requestId));
  assert.equal(messages[1].to.address, details.email);
  assert(messages[1].text.includes("We have successfully received your enquiry"));
});

test("retains entries and reuses the request ID across a failed attempt, then shows confirmation", async () => {
  const state = [details, { type: "idle" }, {}];
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  const attempts = [];
  const jsx = (type, props) => ({ type, props });
  const RouteLink = () => null;
  const { ContactForm } = load("components/site/contact-form.tsx", {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "lucide-react": { AlertCircle: "svg", CheckCircle2: "svg", Loader2: "svg", Send: "svg" },
    react: {
      useEffect() {},
      useState() {
        const index = stateIndex++;
        return [state[index], value => { state[index] = typeof value === "function" ? value(state[index]) : value; }];
      },
      useRef(current) { return refs[refIndex++] ?? (refs[refIndex - 1] = { current }); },
    },
    "@/components/site/route-link": { RouteLink },
    "@/lib/site-config": { siteConfig: { email: "owner@example.com" } },
    fetch: async (url, options) => {
      assert.equal(url, "/api/contact");
      attempts.push(JSON.parse(options.body));
      return attempts.length === 1
        ? Response.json({ message: "Try later" }, { status: 503 })
        : Response.json({ accepted: true, reference: enquiry.requestId }, { status: 202 });
    },
  });
  const render = () => { stateIndex = 0; refIndex = 0; return ContactForm(); };
  const event = { preventDefault() {} };
  const form = render();
  assert.equal(form.props.action, "/api/contact");
  assert.equal(form.props.method, "POST");
  assert.equal(form.props.target, undefined);
  await form.props.onSubmit(event);
  assert.equal(state[1].type, "error");
  assert.equal(state[0], details);
  await render().props.onSubmit(event);
  assert.equal(attempts[0].requestId, attempts[1].requestId);
  assert.equal(state[1].type, "success");
  assert.equal(state[0].name, "");
  function flatten(node) {
    if (!node) return [];
    if (Array.isArray(node)) return node.flatMap(flatten);
    return [node, ...flatten(node.props?.children)];
  }
  const nodes = flatten(render());
  assert(nodes.includes("Thank You! Your Request Has Been Successfully Submitted."));
  assert(nodes.some(node => node.type === RouteLink && node.props.href === "/"));
});

const postgresTestModule = process.env.CONTACT_POSTGRES_TEST_MODULE;
test("PostgreSQL enforces private access, idempotency, rate limits and delivery states",
  { skip: !postgresTestModule }, async () => {
    const { PGlite } = await import(pathToFileURL(postgresTestModule).href);
    const db = new PGlite();
    try {
      await db.exec("create role anon; create role authenticated; create role service_role;");
      await db.exec(readFileSync("supabase/migrations/202612150001_consultation_outbox.sql", "utf8"));
      await db.exec("set role anon");
      await assert.rejects(db.query("select count(*) from consultation_private.enquiries"), /permission denied/);
      await assert.rejects(db.query("select public.claim_consultation_emails()"), /permission denied/);
      await db.exec("reset role; set role service_role");
      await assert.rejects(db.query("select count(*) from consultation_private.enquiries"), /permission denied/);

      const accept = async (id, fingerprint = "payload", source = "source", email = "email") =>
        (await db.query("select public.accept_consultation($1,$2,$3,$4,$5::jsonb) as result",
          [id, fingerprint, source, email, JSON.stringify(details)])).rows[0].result;
      const first = randomUUID();
      const duplicates = await Promise.all([accept(first), accept(first), accept(randomUUID())]);
      for (const result of duplicates) assert.equal(result.reference, first);
      assert.equal((await accept(first, "different")).state, "conflict");
      for (let i = 0; i < 4; i++) {
        assert.equal((await accept(randomUUID(), `other-${i}`, "source", `email-${i}`)).state, "accepted");
      }
      assert.equal((await accept(randomUUID(), "sixth", "source", "new-email")).state, "limited");

      const batch = (await db.query("select * from public.claim_consultation_emails()")).rows;
      assert.equal(batch.length, 4);
      const next = (await db.query("select * from public.claim_consultation_emails()")).rows;
      assert(next.every(job => !batch.some(previous => previous.id === job.id)));
      const finish = async (job, outcome, attempt = job.attempts) =>
        (await db.query("select public.finish_consultation_email($1,$2,$3) as finished",
          [job.id, attempt, outcome])).rows[0].finished;
      assert.equal(await finish(batch[0], "sent", 99), false);
      assert.equal(await finish(batch[0], "sent"), true);
      assert.equal(await finish(batch[0], "sent"), false);
      assert.equal(await finish(batch[1], "retry"), true);

      await db.exec("reset role");
      const rows = (await db.query("select kind from consultation_private.email_outbox where enquiry_id=$1",
        [first])).rows;
      assert.deepEqual(rows.map(row => row.kind).sort(), ["customer", "owner"]);
      assert.deepEqual((await db.query(
        "select state,next_attempt_at>now() as delayed from consultation_private.email_outbox where id=$1",
        [batch[1].id],
      )).rows[0], { state: "pending", delayed: true });
      await db.query("update consultation_private.email_outbox set lease_until=now() - make_interval(mins => 1) where id=$1",
        [batch[2].id]);
      await db.exec("set role service_role");
      await db.query("select * from public.claim_consultation_emails()");
      await db.exec("reset role");
      assert.equal((await db.query("select state from consultation_private.email_outbox where id=$1",
        [batch[2].id])).rows[0].state, "review");
    } finally {
      await db.close();
    }
  });
