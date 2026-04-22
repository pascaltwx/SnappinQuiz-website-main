import { spawn } from "node:child_process";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const STARTUP_TIMEOUT_MS = 90000;
const POLL_INTERVAL_MS = 400;

function createPort() {
  return 4300 + Math.floor(Math.random() * 500);
}

export function isRedirectStatus(status) {
  return status === 301 || status === 302 || status === 307 || status === 308;
}

export function toPathname(baseUrl, locationHeader) {
  if (!locationHeader) {
    return null;
  }
  return new URL(locationHeader, baseUrl).pathname;
}

export function createServerContext() {
  const host = "127.0.0.1";
  const port = createPort();
  return {
    host,
    port,
    baseUrl: `http://${host}:${port}`,
  };
}

function startNextDevServer(host, port) {
  const nextCliPath = path.join("node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextCliPath, "dev", "--hostname", host, "--port", String(port)], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      FORCE_COLOR: "0",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const logs = [];
  const capture = (chunk) => {
    logs.push(chunk.toString("utf8"));
    if (logs.length > 200) {
      logs.shift();
    }
  };

  child.stdout.on("data", capture);
  child.stderr.on("data", capture);

  return { child, logs };
}

async function waitForServer(child, logs, baseUrl) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < STARTUP_TIMEOUT_MS) {
    if (child.exitCode !== null) {
      throw new Error(`Next dev server exited early with code ${child.exitCode}\n${logs.join("")}`);
    }

    try {
      const response = await fetch(`${baseUrl}/`, { redirect: "manual" });
      if (response.status > 0) {
        return;
      }
    } catch {
      // Server not ready yet.
    }

    await delay(POLL_INTERVAL_MS);
  }

  throw new Error(`Timed out waiting for Next dev server startup\n${logs.join("")}`);
}

export async function withNextDevServer(serverContext, runner) {
  const { host, port, baseUrl } = serverContext;
  const { child, logs } = startNextDevServer(host, port);

  try {
    await waitForServer(child, logs, baseUrl);
    return await runner({
      ...serverContext,
      request: (pathname, options = {}) => fetch(`${baseUrl}${pathname}`, { redirect: "manual", ...options }),
    });
  } finally {
    child.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => child.once("exit", resolve)),
      delay(5000).then(() => {
        if (child.exitCode === null) {
          child.kill("SIGKILL");
        }
      }),
    ]);
  }
}
