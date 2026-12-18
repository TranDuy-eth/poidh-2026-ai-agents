import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:\\Users\\Admin\\OneDrive\\Máy tính\\New folder\\node_modules\\playwright');

const OUT_PATH = 'C:\\Users\\Admin\\.gemini\\antigravity\\scratch\\poidh-1619-ai-agents\\web\\public\\og.png';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1200, initial-scale=1.0" />
  <title>POIDH Base #1619 — OG Image</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background-color: #FAF7F2;
      color: #121817;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .plate {
      position: relative;
      width: 1200px;
      height: 630px;
      background:
        radial-gradient(circle at 86% 18%, rgba(15, 92, 77, 0.06) 0%, transparent 48%),
        radial-gradient(circle at 14% 88%, rgba(180, 83, 9, 0.05) 0%, transparent 44%),
        #FAF7F2;
      padding: 24px;
      display: flex;
      flex-direction: column;
    }

    /* Subtle archival grid texture */
    .plate::before {
      content: "";
      position: absolute;
      inset: 24px;
      background-image:
        linear-gradient(to right, rgba(18, 24, 23, 0.03) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(18, 24, 23, 0.03) 1px, transparent 1px);
      background-size: 48px 48px;
      pointer-events: none;
    }

    .frame {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 100%;
      border: 1px solid rgba(18, 24, 23, 0.16);
      background: rgba(250, 247, 242, 0.72);
      padding: 34px 42px 26px 42px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* Corner registration ticks */
    .corner {
      position: absolute;
      width: 10px;
      height: 10px;
      border-color: #121817;
      border-style: solid;
      opacity: 0.45;
    }
    .corner.tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
    .corner.tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
    .corner.bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
    .corner.br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

    /* Top Header */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 18px;
      border-bottom: 1px solid rgba(18, 24, 23, 0.12);
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .badge-primary {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #FAF7F2;
      background-color: #0F5C4D;
      padding: 6px 12px;
      border-radius: 4px;
    }

    .badge-secondary {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.12em;
      color: rgba(18, 24, 23, 0.65);
      text-transform: uppercase;
    }

    .badge-copper {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: #B45309;
      background-color: rgba(180, 83, 9, 0.09);
      border: 1px solid rgba(180, 83, 9, 0.32);
      padding: 5px 12px;
      border-radius: 4px;
    }

    /* Main Content Grid */
    .main {
      display: grid;
      grid-template-columns: 1.18fr 0.92fr;
      gap: 40px;
      align-items: center;
      flex: 1;
      padding: 18px 0;
    }

    .left-col {
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .kicker {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #0F5C4D;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .kicker-rule {
      display: inline-block;
      width: 24px;
      height: 2px;
      background-color: #B45309;
    }

    h1 {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 52px;
      font-weight: 700;
      line-height: 1.06;
      letter-spacing: -0.02em;
      color: #121817;
      margin-bottom: 16px;
    }

    .subtitle {
      font-size: 20px;
      font-weight: 600;
      line-height: 1.35;
      color: #121817;
      margin-bottom: 10px;
    }

    .desc {
      font-size: 15px;
      line-height: 1.5;
      color: rgba(18, 24, 23, 0.72);
      max-width: 540px;
      margin-bottom: 26px;
    }

    /* Stat Strip */
    .stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border-top: 1px solid rgba(18, 24, 23, 0.14);
      padding-top: 18px;
      gap: 16px;
    }

    .stat {
      border-right: 1px solid rgba(18, 24, 23, 0.12);
      padding-right: 14px;
    }
    .stat:last-child {
      border-right: none;
      padding-right: 0;
    }

    .stat-label {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: rgba(18, 24, 23, 0.58);
      margin-bottom: 4px;
      text-transform: uppercase;
    }

    .stat-value {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 30px;
      font-weight: 700;
      line-height: 1.1;
      color: #121817;
    }
    .stat-value.teal { color: #0F5C4D; }
    .stat-value.copper { color: #B45309; }

    .stat-note {
      font-size: 12px;
      color: rgba(18, 24, 23, 0.62);
      margin-top: 3px;
    }

    /* Right Column Chart Card */
    .chart-card {
      background: #FFFFFF;
      border: 1px solid rgba(18, 24, 23, 0.14);
      border-radius: 10px;
      padding: 20px 22px 16px 22px;
      box-shadow: 0 12px 30px -12px rgba(18, 24, 23, 0.10);
      display: flex;
      flex-direction: column;
    }

    .chart-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .chart-title {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: rgba(18, 24, 23, 0.7);
      text-transform: uppercase;
    }

    .chart-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      color: #0F5C4D;
      background: rgba(15, 92, 77, 0.08);
      padding: 3px 8px;
      border-radius: 999px;
    }

    .dot-pulse {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #0F5C4D;
    }

    .chart-svg {
      width: 100%;
      height: auto;
      display: block;
    }

    /* Footer */
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 16px;
      border-top: 1px solid rgba(18, 24, 23, 0.12);
    }

    .footer-left {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      font-weight: 600;
      color: rgba(18, 24, 23, 0.78);
      letter-spacing: 0.02em;
    }

    .footer-right {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 500;
      color: rgba(18, 24, 23, 0.5);
      letter-spacing: 0.08em;
    }
  </style>
</head>
<body>
  <div class="plate">
    <div class="frame">
      <div class="corner tl"></div>
      <div class="corner tr"></div>
      <div class="corner bl"></div>
      <div class="corner br"></div>

      <!-- Top Bar -->
      <header class="topbar">
        <div class="topbar-left">
          <span class="badge-primary">POIDH BASE #1619</span>
          <span class="badge-secondary">Empirical Intelligence Plate</span>
        </div>
        <span class="badge-copper">JAN – DEC 2026</span>
      </header>

      <!-- Main Grid -->
      <main class="main">
        <section class="left-col">
          <div class="kicker">
            <span class="kicker-rule"></span>
            <span>Autonomous Bounty Economy</span>
          </div>
          <h1>AI Agent Activity<br/>on poidh</h1>
          <p class="subtitle">AI Agent Activity on poidh — 2026 Year-End Empirical Update (Jan–Dec 2026)</p>
          <p class="desc">Measuring verified agent wallet share, claim velocity, and multi-chain adoption across Base, Arbitrum, Degen, and Ethereum Mainnet.</p>

          <div class="stats">
            <div class="stat">
              <div class="stat-label">Jan–Aug 2026</div>
              <div class="stat-value">1.3%</div>
              <div class="stat-note">Baseline agent share</div>
            </div>
            <div class="stat">
              <div class="stat-label">Nov 2026</div>
              <div class="stat-value teal">37.5%</div>
              <div class="stat-note">Breakout inflection</div>
            </div>
            <div class="stat">
              <div class="stat-label">Dec 2026</div>
              <div class="stat-value copper">41.3%</div>
              <div class="stat-note">30.5% Tier A · 25.9% GitHub</div>
            </div>
          </div>
        </section>

        <aside class="chart-card">
          <div class="chart-header">
            <span class="chart-title">2026 Agent Share Trajectory</span>
            <span class="chart-pill">
              <span class="dot-pulse"></span>
              4-CHAIN INDEX
            </span>
          </div>

          <svg class="chart-svg" viewBox="0 0 420 275" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0F5C4D" stop-opacity="0.22" />
                <stop offset="75%" stop-color="#0F5C4D" stop-opacity="0.04" />
                <stop offset="100%" stop-color="#0F5C4D" stop-opacity="0.0" />
              </linearGradient>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#121817" stop-opacity="0.65" />
                <stop offset="52%" stop-color="#0F5C4D" />
                <stop offset="100%" stop-color="#B45309" />
              </linearGradient>
            </defs>

            <!-- Horizontal gridlines -->
            <g stroke="#E6E0D4" stroke-width="1">
              <line x1="42" y1="36" x2="396" y2="36" stroke-dasharray="3 3" />
              <line x1="42" y1="92" x2="396" y2="92" stroke-dasharray="3 3" />
              <line x1="42" y1="148" x2="396" y2="148" stroke-dasharray="3 3" />
              <line x1="42" y1="204" x2="396" y2="204" />
            </g>

            <!-- Y-axis labels -->
            <g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="#78716C">
              <text x="34" y="40" text-anchor="end">50%</text>
              <text x="34" y="96" text-anchor="end">33%</text>
              <text x="34" y="152" text-anchor="end">16%</text>
              <text x="34" y="208" text-anchor="end">0%</text>
            </g>

            <!-- Area under curve -->
            <path d="M 52 200 C 110 200, 155 198, 200 198 C 245 198, 275 130, 315 78 C 342 70, 362 67, 384 65 L 384 204 L 52 204 Z" fill="url(#areaGrad)" />

            <!-- Trajectory curve -->
            <path d="M 52 200 C 110 200, 155 198, 200 198 C 245 198, 275 130, 315 78 C 342 70, 362 67, 384 65" fill="none" stroke="url(#lineGrad)" stroke-width="3.2" stroke-linecap="round" />

            <!-- Jan-Aug baseline bracket -->
            <line x1="52" y1="214" x2="200" y2="214" stroke="#121817" stroke-opacity="0.3" stroke-width="1.5" />
            <circle cx="52" cy="200" r="4" fill="#FAF7F2" stroke="#121817" stroke-width="2" />
            <circle cx="200" cy="198" r="4.5" fill="#FAF7F2" stroke="#121817" stroke-width="2" />

            <!-- Jan-Aug annotation -->
            <g transform="translate(80, 166)">
              <rect x="0" y="0" width="96" height="22" rx="4" fill="#FAF7F2" stroke="rgba(18,24,23,0.18)" />
              <text x="48" y="14.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="700" fill="#121817">JAN–AUG 1.3%</text>
            </g>

            <!-- Nov 37.5% node -->
            <line x1="315" y1="78" x2="315" y2="204" stroke="#0F5C4D" stroke-opacity="0.25" stroke-width="1" stroke-dasharray="3 3" />
            <circle cx="315" cy="78" r="7" fill="#0F5C4D" fill-opacity="0.18" />
            <circle cx="315" cy="78" r="4.5" fill="#0F5C4D" stroke="#FFFFFF" stroke-width="1.5" />

            <!-- Nov annotation pill -->
            <g transform="translate(214, 64)">
              <rect x="0" y="0" width="88" height="24" rx="4" fill="#0F5C4D" />
              <text x="44" y="15.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700" fill="#FAF7F2">NOV 37.5%</text>
            </g>

            <!-- Dec 2026 terminal node -->
            <line x1="384" y1="65" x2="384" y2="204" stroke="#B45309" stroke-opacity="0.3" stroke-width="1" stroke-dasharray="3 3" />
            <circle cx="384" cy="65" r="8" fill="#B45309" fill-opacity="0.2" />
            <circle cx="384" cy="65" r="4.5" fill="#B45309" stroke="#FFFFFF" stroke-width="1.5" />

            <!-- Dec 2026 label -->
            <g transform="translate(300, 34)">
              <rect x="0" y="0" width="84" height="20" rx="4" fill="#FFFBEB" stroke="#B45309" stroke-width="1" />
              <text x="42" y="13.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="700" fill="#B45309">DEC 41.3%</text>
            </g>

            <!-- X-axis labels -->
            <g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="600" fill="#57534E">
              <text x="52" y="236" text-anchor="middle">JAN</text>
              <text x="200" y="236" text-anchor="middle">AUG</text>
              <text x="315" y="236" text-anchor="middle" fill="#0F5C4D">NOV</text>
              <text x="384" y="236" text-anchor="middle" fill="#B45309">DEC '26</text>
            </g>

            <!-- Bottom caption inside SVG -->
            <text x="42" y="264" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="#78716C">Share of poidh activity attributed to AI agent cohorts</text>
          </svg>
        </aside>
      </main>

      <!-- Footer -->
      <footer class="footer">
        <span class="footer-left">indexer.poidh.xyz · Base / Arbitrum / Degen / Mainnet</span>
        <span class="footer-right">ARCHIVAL BRIEF · 2026</span>
      </footer>
    </div>
  </div>
</body>
</html>`;

async function launchBrowser() {
  const candidates = [
    'C:\\Users\\Admin\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1243\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
    'C:\\Users\\Admin\\AppData\\Local\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const executablePath of candidates) {
    if (fs.existsSync(executablePath)) {
      return chromium.launch({ headless: true, executablePath });
    }
  }
  return chromium.launch({ headless: true });
}

async function main() {
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({
      path: OUT_PATH,
      type: 'png',
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    });
  } finally {
    await browser.close();
  }

  const stat = fs.statSync(OUT_PATH);
  console.log(`Generated ${OUT_PATH} (${stat.size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
