const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const APP_PATH = path.join(ROOT, "app.js");
const LOCAL_MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

function makeCleanEnv(overrides = {}) {
  // Copy only minimal OS environment vars so inherited ATLAS_URL / SECRET / CLOUD_* never bleed in.
  const base = {};
  for (const key of ["PATH", "Path", "SystemRoot", "SYSTEMROOT", "TEMP", "TMP", "HOME", "USERPROFILE", "COMSPEC", "WINDIR"]) {
    if (process.env[key] !== undefined) base[key] = process.env[key];
  }
  return { ...base, ...overrides };
}

function runUntilExit(envOverrides, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [APP_PATH], {
      cwd: ROOT,
      env: makeCleanEnv(envOverrides),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`Process did not exit within ${timeoutMs}ms.\nstdout: ${stdout}\nstderr: ${stderr}`));
    }, timeoutMs);

    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function startServer(command, args, envOverrides, expectedPort, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env: makeCleanEnv(envOverrides),
      shell: process.platform === "win32" && command === "npm",
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill("SIGKILL");
        reject(new Error(`Server did not listen on ${expectedPort} within ${timeoutMs}ms.\nstdout: ${stdout}\nstderr: ${stderr}`));
      }
    }, timeoutMs);

    const checkReady = () => {
      if (!settled && stdout.includes(`Server is running on port ${expectedPort}`)) {
        settled = true;
        clearTimeout(timer);
        resolve({
          child,
          getOutput: () => ({ stdout, stderr }),
          stop: () =>
            new Promise((done) => {
              if (child.exitCode !== null) return done();
              child.once("close", () => done());
              if (process.platform === "win32") {
                try {
                  execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
                } catch {
                  child.kill("SIGKILL");
                }
                return;
              }
              child.kill("SIGTERM");
              setTimeout(() => {
                if (child.exitCode === null) child.kill("SIGKILL");
              }, 3000).unref();
            }),
        });
      }
    };

    child.stdout.on("data", (d) => {
      stdout += d.toString();
      checkReady();
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.on("close", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Server exited early with code ${code}.\nstdout: ${stdout}\nstderr: ${stderr}`));
      }
    });
    child.on("error", (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
  });
}

function httpRequest(port, reqPath, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: "127.0.0.1", port, path: reqPath, method }, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk.toString()));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

function parseMinNodeVersion(range) {
  const match = String(range || "").match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2] || 0), Number(match[3] || 0)];
}

function gteVersion(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

test("EC-1: missing, empty, or whitespace ATLAS_URL in production fails fast", async () => {
  for (const val of [undefined, "", "   "]) {
    const env = { NODE_ENV: "production", SECRET: "test-session-secret", PORT: "3401" };
    if (val !== undefined) env.ATLAS_URL = val;
    const res = await runUntilExit(env);
    assert.notEqual(res.code, 0, `expected non-zero exit for ATLAS_URL=${JSON.stringify(val)}`);
    assert.match(res.stderr + res.stdout, /ATLAS_URL/i);
  }
});

test("EC-2: missing ATLAS_URL in non-production falls back to local MongoDB", async () => {
  const server = await startServer(
    process.execPath,
    [APP_PATH],
    { ATLAS_URL: "", SECRET: "test-session-secret", PORT: "3402" },
    3402
  );
  try {
    const res = await httpRequest(3402, "/listing");
    assert.equal(res.status, 200);
    assert.match(server.getOutput().stdout, /Connected to MongoDB/);
  } finally {
    await server.stop();
  }
});

test("EC-3: missing, empty, or whitespace SECRET fails fast", async () => {
  for (const val of [undefined, "", "   "]) {
    const env = { NODE_ENV: "production", ATLAS_URL: LOCAL_MONGO_URL, PORT: "3403" };
    if (val !== undefined) env.SECRET = val;
    const res = await runUntilExit(env);
    assert.notEqual(res.code, 0, `expected non-zero exit for SECRET=${JSON.stringify(val)}`);
    assert.match(res.stderr + res.stdout, /SECRET/i);
  }
});

test("EC-4: unreachable or invalid ATLAS_URL exits non-zero without leaking password", async () => {
  const sentinelPassword = "SuperSecretDbPassword9876";
  const res = await runUntilExit({
    NODE_ENV: "production",
    ATLAS_URL: `mongodb://fakeuser:${sentinelPassword}@127.0.0.1:27019/wanderlust?serverSelectionTimeoutMS=1500`,
    SECRET: "test-session-secret",
    PORT: "3404",
  });
  assert.notEqual(res.code, 0);
  const combined = res.stdout + res.stderr;
  assert.match(combined, /MongoDB/i);
  assert.ok(!combined.includes(sentinelPassword), "DB password leaked in logs");
  assert.ok(!combined.includes("Server is running on port"), "should not claim server is listening when DB failed");
});

test("EC-5: PORT defaults to 3000, accepts custom port, and rejects invalid values", async () => {
  for (const badPort of ["0", "-5", "abc", "70000", "3000.5"]) {
    const res = await runUntilExit({
      NODE_ENV: "production",
      ATLAS_URL: LOCAL_MONGO_URL,
      SECRET: "test-session-secret",
      PORT: badPort,
    });
    assert.notEqual(res.code, 0, `expected non-zero exit for PORT=${badPort}`);
    assert.match(res.stderr + res.stdout, /PORT/i);
  }

  const serverDefault = await startServer(
    process.execPath,
    [APP_PATH],
    { NODE_ENV: "production", ATLAS_URL: LOCAL_MONGO_URL, SECRET: "test-session-secret" },
    3000
  );
  try {
    const res = await httpRequest(3000, "/listing");
    assert.equal(res.status, 200);
  } finally {
    await serverDefault.stop();
  }

  const serverCustom = await startServer(
    process.execPath,
    [APP_PATH],
    { NODE_ENV: "production", ATLAS_URL: LOCAL_MONGO_URL, SECRET: "test-session-secret", PORT: "3405" },
    3405
  );
  try {
    const res = await httpRequest(3405, "/listing");
    assert.equal(res.status, 200);
  } finally {
    await serverCustom.stop();
  }
});

test("EC-6: app.js views path matches exact directory casing and renders views", async () => {
  const appSource = fs.readFileSync(APP_PATH, "utf8");
  const rootEntries = fs.readdirSync(ROOT);
  const viewsDirMatch = appSource.match(/app\.set\(\s*["']views["']\s*,\s*path\.join\(\s*__dirname\s*,\s*["']([^"']+)["']\s*\)\s*\)/);
  assert.ok(viewsDirMatch, "app.set('views', path.join(__dirname, ...)) not found");
  assert.ok(rootEntries.includes(viewsDirMatch[1]), `Configured views dir "${viewsDirMatch[1]}" does not match exact disk casing`);

  const server = await startServer(
    process.execPath,
    [APP_PATH],
    { NODE_ENV: "production", ATLAS_URL: LOCAL_MONGO_URL, SECRET: "test-session-secret", PORT: "3406" },
    3406
  );
  try {
    for (const route of ["/listing", "/login", "/signup"]) {
      const res = await httpRequest(3406, route);
      assert.equal(res.status, 200, `${route} expected 200, got ${res.status}`);
      assert.ok(!res.body.includes("Failed to lookup view"));
    }
  } finally {
    await server.stop();
  }
});

test("EC-7, EC-8, EC-9, EC-11: root redirect, 404, no secret logs, session cookie, removed demouser", async () => {
  const dummyKey = "DUMMY_CLOUD_KEY_123456";
  const dummySecret = "DUMMY_CLOUD_SECRET_654321";
  const dummySessionSecret = "DUMMY_SESSION_SECRET_999";

  const server = await startServer(
    process.execPath,
    [APP_PATH],
    {
      NODE_ENV: "production",
      ATLAS_URL: LOCAL_MONGO_URL,
      SECRET: dummySessionSecret,
      CLOUD_NAME: "dummy-cloud",
      CLOUD_API_KEY: dummyKey,
      CLOUD_API_SECRET: dummySecret,
      PORT: "3407",
    },
    3407
  );
  try {
    // EC-7: GET / redirects to /listing
    const rootRes = await httpRequest(3407, "/");
    assert.equal(rootRes.status, 302);
    assert.equal(rootRes.headers.location, "/listing");

    // EC-8: Unknown URL returns 404
    const notFoundRes = await httpRequest(3407, "/does-not-exist");
    assert.equal(notFoundRes.status, 404);
    assert.match(notFoundRes.body, /Page not found/);

    // Security check: /demouser removed and unauthenticated POST /listing/post redirects to /login
    const demoRes = await httpRequest(3407, "/demouser");
    assert.equal(demoRes.status, 404);

    const postRes = await httpRequest(3407, "/listing/post", "POST");
    assert.equal(postRes.status, 302);
    assert.equal(postRes.headers.location, "/login");

    // EC-11: Set-Cookie uses HttpOnly and 7-day expiry (express-session emits Expires from maxAge)
    const beforeReq = Date.now();
    const listingRes = await httpRequest(3407, "/listing");
    const setCookies = listingRes.headers["set-cookie"] || [];
    assert.ok(setCookies.length > 0, "expected Set-Cookie header");
    const cookieHeader = setCookies.join("; ");
    assert.match(cookieHeader, /HttpOnly/i);
    const expiresMatch = cookieHeader.match(/Expires=([^;]+)/i);
    assert.ok(expiresMatch, `expected Expires in Set-Cookie: ${cookieHeader}`);
    const expiresMs = Date.parse(expiresMatch[1].trim());
    const deltaSeconds = (expiresMs - beforeReq) / 1000;
    const sevenDaysSeconds = 7 * 24 * 60 * 60;
    assert.ok(
      deltaSeconds >= sevenDaysSeconds - 10 && deltaSeconds <= sevenDaysSeconds + 10,
      `expected ~${sevenDaysSeconds}s cookie lifetime, got ${deltaSeconds}s`
    );

    // EC-9: No secrets printed to stdout/stderr
    const out = server.getOutput();
    const combined = out.stdout + out.stderr;
    for (const secret of [dummyKey, dummySecret, dummySessionSecret]) {
      assert.ok(!combined.includes(secret), `Secret leaked in server output: ${secret.slice(0, 6)}...`);
    }
  } finally {
    await server.stop();
  }
});

test("EC-10: package.json engines.node satisfies all installed dependencies", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const declared = parseMinNodeVersion(pkg.engines && pkg.engines.node);
  assert.ok(declared, "package.json must declare engines.node");

  for (const dep of Object.keys(pkg.dependencies || {})) {
    const depPkgPath = path.join(ROOT, "node_modules", dep, "package.json");
    if (!fs.existsSync(depPkgPath)) continue;
    const depPkg = JSON.parse(fs.readFileSync(depPkgPath, "utf8"));
    const depMin = parseMinNodeVersion(depPkg.engines && depPkg.engines.node);
    if (!depMin) continue;
    assert.ok(
      gteVersion(declared, depMin),
      `engines.node "${pkg.engines.node}" is below ${dep}@${depPkg.version} requirement "${depPkg.engines.node}"`
    );
  }
});

test("EC-12: git does not track secrets, logs, cookies, or node_modules", () => {
  const files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  for (const forbidden of [".env", "server_out.log", "server_debug.log", "cookies.txt"]) {
    assert.ok(!files.includes(forbidden), `${forbidden} must not be tracked by git`);
  }
  const trackedNodeModules = files.filter((f) => f.startsWith("node_modules/"));
  assert.equal(trackedNodeModules.length, 0, `expected 0 tracked node_modules files, found ${trackedNodeModules.length}`);
});

test("EC-13: package.json start script runs app.js", async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.scripts && pkg.scripts.start, "node app.js");

  const server = await startServer(
    "npm",
    ["start"],
    { NODE_ENV: "production", ATLAS_URL: LOCAL_MONGO_URL, SECRET: "test-session-secret", PORT: "3408" },
    3408
  );
  try {
    const res = await httpRequest(3408, "/");
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/listing");
  } finally {
    await server.stop();
  }
});
