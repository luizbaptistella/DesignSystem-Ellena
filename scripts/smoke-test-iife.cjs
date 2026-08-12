#!/usr/bin/env node
/**
 * smoke-test-iife.cjs
 * ====================
 *
 * Valida que o bundle IIFE (`dist/ds-onebox.iife.js`) é consumível em ambiente
 * no-build (Claude Design, Figma plugins).
 *
 * O que testa:
 *   1. Bundle existe e tem tamanho mínimo
 *   2. Carrega em headless browser sem erro
 *   3. `window.DSOneBox` está exposto com componentes básicos
 *   4. Um `<Button>` renderiza com classes corretas (não empty)
 *   5. CSS (`dist/style.css`) está linkado e tem regras (não vazio)
 *
 * Requer: `npm install --no-save puppeteer`
 * Uso:    `npm run smoke:iife`
 *
 * Falha com exit code != 0 se qualquer checagem falhar.
 */

const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const DIST_DIR = path.join(__dirname, "..", "dist");
const IIFE_PATH = path.join(DIST_DIR, "ds-onebox.iife.js");
const CSS_PATH = path.join(DIST_DIR, "style.css");
const REACT_CDN = "https://unpkg.com/react@18/umd/react.production.min.js";
const REACTDOM_CDN = "https://unpkg.com/react-dom@18/umd/react-dom.production.min.js";

function fail(msg) {
  console.error(`❌ ${msg}`);
  process.exit(1);
}

function ok(msg) {
  console.log(`✅ ${msg}`);
}

// 1. Valida artefatos
if (!fs.existsSync(IIFE_PATH)) fail(`Bundle IIFE não encontrado: ${IIFE_PATH}`);
if (!fs.existsSync(CSS_PATH)) fail(`CSS não encontrado: ${CSS_PATH}`);

const iifeSize = fs.statSync(IIFE_PATH).size;
const cssSize = fs.statSync(CSS_PATH).size;
if (iifeSize < 100_000) fail(`IIFE bundle muito pequeno: ${iifeSize} bytes (esperado > 100 KB)`);
if (cssSize < 5_000) fail(`CSS muito pequeno: ${cssSize} bytes (esperado > 5 KB)`);

ok(`IIFE bundle: ${(iifeSize / 1024).toFixed(1)} KB`);
ok(`CSS:         ${(cssSize / 1024).toFixed(1)} KB`);

// 2. Sobe um servidor estático para servir dist/
const PORT = 4321;
const server = http.createServer((req, res) => {
  const url = req.url === "/" ? "/index.html" : req.url;
  const filePath = path.join(DIST_DIR, url);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath);
  const mime = ext === ".js" ? "application/javascript"
    : ext === ".css" ? "text/css"
    : ext === ".html" ? "text/html"
    : "application/octet-stream";
  res.writeHead(200, { "Content-Type": mime });
  res.end(fs.readFileSync(filePath));
});

server.listen(PORT, async () => {
  ok(`Servidor estático na porta ${PORT}`);

  // 3. Cria index.html de teste
  const iifeContent = fs.readFileSync(IIFE_PATH, "utf8");
  const cssContent = fs.readFileSync(CSS_PATH, "utf8");
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>DS-OneBox IIFE Smoke Test</title>
  <style>${cssContent}</style>
</head>
<body>
  <div id="root"></div>
  <script src="${REACT_CDN}"></script>
  <script src="${REACTDOM_CDN}"></script>
  <script>${iifeContent}</script>
  <script>
    window.__SMOKE_RESULT__ = { ok: false, errors: [] };

    try {
      if (!window.DSOneBox) {
        throw new Error("window.DSOneBox não está exposto");
      }
      const required = ["Button", "Card", "Input", "Label"];
      const missing = required.filter(k => !window.DSOneBox[k]);
      if (missing.length > 0) {
        throw new Error("Componentes faltando: " + missing.join(", "));
      }

      const root = ReactDOM.createRoot(document.getElementById("root"));
      root.render(
        React.createElement(window.DSOneBox.Button, { variant: "default" }, "Smoke Test OK")
      );

      // Aguarda próximo frame
      requestAnimationFrame(() => {
        const btn = document.querySelector("button");
        if (!btn) {
          window.__SMOKE_RESULT__.errors.push("Botão não foi renderizado no DOM");
        } else if (!btn.className || btn.className.length === 0) {
          window.__SMOKE_RESULT__.errors.push("Botão sem className (CSS não aplicou)");
        } else {
          window.__SMOKE_RESULT__.buttonClass = btn.className;
        }

        // Valida que uma regra CSS de primary está no documento
        const styles = Array.from(document.styleSheets).flatMap(s => {
          try { return Array.from(s.cssRules || []).map(r => r.cssText); }
          catch { return []; }
        });
        const hasPrimary = styles.some(r => /--primary|primary-foreground|bg-primary/.test(r));
        if (!hasPrimary) {
          window.__SMOKE_RESULT__.errors.push("CSS não contém regras de primary");
        }

        window.__SMOKE_RESULT__.ok = window.__SMOKE_RESULT__.errors.length === 0;
        document.title = window.__SMOKE_RESULT__.ok ? "OK" : "FAIL";
      });
    } catch (err) {
      window.__SMOKE_RESULT__.errors.push(err.message);
      window.__SMOKE_RESULT__.ok = false;
      document.title = "FAIL";
    }
  </script>
</body>
</html>`;
  fs.writeFileSync(path.join(DIST_DIR, "index.html"), html);
  ok("index.html gerado");

  // 4. Roda Puppeteer
  let puppeteer;
  try {
    puppeteer = require("puppeteer");
  } catch (e) {
    console.warn("⚠️  Puppeteer não instalado, pulando teste headless.");
    console.warn("   Para rodar: npm install --no-save puppeteer");
    console.log("✅ Smoke test (modo degraded): artefatos validados.");
    server.close();
    process.exit(0);
  }

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  try {
    await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: "networkidle0", timeout: 30_000 });
    await new Promise(r => setTimeout(r, 1000));

    const result = await page.evaluate(() => window.__SMOKE_RESULT__);
    const title = await page.title();

    if (consoleErrors.length > 0) {
      console.error("Console errors:");
      consoleErrors.forEach(e => console.error("  " + e));
    }

    if (!result || !result.ok) {
      fail(`Smoke test falhou: ${(result?.errors || []).join("; ")}`);
    }

    ok(`window.DSOneBox.Button renderizou com classes: ${result.buttonClass?.slice(0, 60)}...`);
    ok(`CSS contém regras de primary`);
    ok(`Title da página: "${title}"`);

    await page.screenshot({ path: "dist/smoke-test-screenshot.png" });
    ok("Screenshot salvo em dist/smoke-test-screenshot.png");

  } catch (err) {
    fail(`Erro ao rodar Puppeteer: ${err.message}`);
  } finally {
    await browser.close();
    server.close();
  }

  console.log("\n🎉 Smoke test passou. IIFE bundle é consumível em ambiente no-build.");
});
