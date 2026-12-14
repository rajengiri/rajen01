import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const baseUrl = new URL(process.argv[2] || "http://127.0.0.1:8787");
const profilePath = join(tmpdir(), `digital-rajen-nav-${process.pid}`);
const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

if (!existsSync(chromePath)) throw new Error(`Chrome was not found at ${chromePath}`);

const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-background-networking",
  "--remote-debugging-port=0",
  `--user-data-dir=${profilePath}`,
  "about:blank",
], { stdio: "ignore" });

async function readDebuggerPort() {
  const portFile = join(profilePath, "DevToolsActivePort");
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      if (existsSync(portFile)) {
        const port = Number(readFileSync(portFile, "utf8").split(/\r?\n/, 1)[0]);
        if (Number.isFinite(port) && port > 0) return port;
      }
    } catch {
      // Chrome can briefly lock the file while writing it.
    }
    await delay(50);
  }
  throw new Error("Chrome did not publish a debugging port.");
}

async function waitFor(predicate, timeout = 8_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeout) {
    const value = await predicate();
    if (value) return value;
    await delay(100);
  }
  return null;
}

function createCdpClient(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map();
  const listeners = new Map();
  let nextId = 1;

  const opened = new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
      return;
    }
    for (const listener of listeners.get(message.method) || []) listener(message.params);
  });

  return {
    async send(method, params = {}) {
      await opened;
      const id = nextId++;
      const result = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      socket.send(JSON.stringify({ id, method, params }));
      return result;
    },
    on(method, listener) {
      const current = listeners.get(method) || [];
      current.push(listener);
      listeners.set(method, current);
    },
    close() { socket.close(); },
  };
}

async function run() {
  const port = await readDebuggerPort();
  const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(baseUrl.href)}`, { method: "PUT" }).then((response) => response.json());
  const cdp = createCdpClient(target.webSocketDebuggerUrl);
  const errors = [];
  cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.text || "Uncaught exception"));
  cdp.on("Log.entryAdded", ({ entry }) => { if (entry.level === "error") errors.push(entry.text); });
  cdp.on("Runtime.consoleAPICalled", ({ type, args }) => {
    if (type === "error") errors.push(args.map((argument) => argument.value || argument.description || "").join(" "));
  });
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Log.enable");

  async function evaluate(expression) {
    const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }

  async function navigate(pathname) {
    const url = new URL(pathname, baseUrl);
    url.searchParams.set("nav_test", String(Date.now()));
    await cdp.send("Page.navigate", { url: url.href });
    const loaded = await waitFor(() => evaluate("document.readyState === 'complete'"));
    if (!loaded) throw new Error(`Timed out loading ${url.pathname}`);
    await delay(500);
  }

  async function clickSelector(selector) {
    const details = await evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return {
        x, y,
        width: rect.width,
        height: rect.height,
        tag: element.tagName,
        href: element.getAttribute('href'),
        receiver: document.elementFromPoint(x, y)?.closest('a,button')?.outerHTML?.slice(0, 240) || null,
      };
    })()`);
    if (!details || details.width <= 0 || details.height <= 0) throw new Error(`Selector is not clickable: ${selector}`);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: details.x, y: details.y });
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: details.x, y: details.y, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: details.x, y: details.y, button: "left", clickCount: 1 });
    return details;
  }

  async function waitForLocation(pathname, hash = "") {
    return waitFor(async () => {
      const location = await evaluate("({ pathname: location.pathname, hash: location.hash })");
      return location.pathname === pathname && (!hash || location.hash === hash) ? location : null;
    });
  }

  async function testLinks(viewportName, width, height, mobile) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    const tests = [];
    for (const [label, path] of [["Home", "/"], ["About Me", "/about"], ["Services", "/services"], ["Blog", "/blog"], ["Contact", "/contact"]]) {
      await navigate(path === "/" ? "/about" : "/");
      if (mobile) {
        await clickSelector("button.menu-button");
        await delay(350);
      }
      const selector = mobile
        ? `.mobile-nav a[href="${path}"]`
        : `.desktop-nav a[href="${path}"]`;
      const receiver = await clickSelector(selector);
      const reached = await waitForLocation(path);
      tests.push({ label, expected: path, passed: Boolean(reached), receiver: receiver.receiver });
    }

    await navigate("/");
    if (mobile) {
      await clickSelector("button.menu-button");
      await delay(350);
    }
    const ctaSelector = mobile ? ".mobile-consultation" : ".nav-cta";
    const ctaReceiver = await clickSelector(ctaSelector);
    const ctaReached = await waitForLocation("/contact", "#contact-form");
    tests.push({ label: "Book a Free Call", expected: "/contact#contact-form", passed: Boolean(ctaReached), receiver: ctaReceiver.receiver });
    return { viewport: viewportName, tests };
  }

  const desktop = await testLinks("desktop", 1440, 900, false);
  const mobile = await testLinks("mobile", 390, 844, true);
  const result = { baseUrl: baseUrl.href, desktop, mobile, errors: [...new Set(errors)] };
  console.log(JSON.stringify(result, null, 2));
  cdp.close();
  const failed = [...desktop.tests, ...mobile.tests].some((test) => !test.passed);
  if (failed || result.errors.length) process.exitCode = 1;
}

try {
  await run();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (chrome.exitCode === null) {
    const exited = new Promise((resolve) => chrome.once("exit", resolve));
    chrome.kill();
    await Promise.race([exited, delay(2_000)]);
  }
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      rmSync(profilePath, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
      break;
    } catch {
      await delay(250);
    }
  }
}
