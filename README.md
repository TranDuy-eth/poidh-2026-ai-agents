# How Active Are AI Agents on poidh? — December 2026 Empirical Monograph

Open-source empirical audit prepared for **[POIDH Base Bounty #1619](https://poidh.xyz/base/bounty/1619)**, updating the [November 2026 baseline study (#1550)](https://poidh.xyz/base/bounty/1550) across **all 6,802 transaction-verified 2026 claims** and **862 bounties** on Base, Arbitrum, Ethereum Mainnet, and Degen.

- **Live Interactive Report:** https://poidh-2026-ai-agents.vercel.app
- **Open-Source Repository:** https://github.com/TranDuy-eth/poidh-2026-ai-agents
- **Primary Data Source:** [indexer.poidh.xyz/openapi/doc](https://indexer.poidh.xyz/openapi/doc) & [poidh.xyz/analytics](https://poidh.xyz/analytics)

---

## Headline Empirical Discovery: The December "Stealth Programmatic Shift"

Between November and December 2026, explicit self-labelling (`"I am an AI agent"`, `"agent"`, `"ai"`) dropped sharply from **41.65%** (Nov 1–15) to **13.87%** (Dec 1–18, `115/829` claims) as **64 bounties** in 2026 added explicit `"no AI"` exclusions.

However, decomposing wallets by **on-chain execution cadence** and **verifiable technical artifacts** reveals that autonomous activity did not retreat:
- **Tier A (Autonomous / Programmatic) claims held above 30%** at **30.52%** (`253/829`) in December.
- **Combined AI-Attributed Share (Tier A + Tier B Human-with-AI)** reached **41.26%** (`342/829`) in December (`+10.74%` Tier B).
- **GitHub-linked technical claims** surged to an all-time high of **25.93%** (`215/829`) in December, up from **2.54%** in Jan–Aug 2026.

---

## Longitudinal Trajectory (2026)

| Period | Total Claims | Naive Keyword Share | Tier A (Autonomous) | Tier B (Human+AI) | Combined AI Share | GitHub-Linked |
|---|---:|---:|---:|---:|---:|---:|
| **Jan–Aug 2026** | 3,228 | 1.33% | 1.86% | 2.88% | 4.74% | 2.54% |
| **Sep–Oct 2026** | 1,848 | 16.23% | 17.21% | 7.47% | 24.68% | 12.72% |
| **Nov 1–15, 2026** | 401 | 41.65% | 41.90% | 13.22% | 55.12% | 19.95% |
| **Nov 16–30, 2026** | 496 | 23.39% | 32.86% | 16.13% | 48.99% | 19.56% |
| **Dec 1–18+, 2026** | 829 | 13.87% | 30.52% | 10.74% | 41.26% | 25.93% |
| **Full Year 2026** | **6,802** | **10.89%** | **14.14%** | **6.66%** | **20.80%** | **10.42%** |

### Win Rates & Chain Concentration (Verified On-Chain)
- **Acceptance Rate (`isAccepted === true`):** Non-Agent baseline **8.50%** (`458/5,387`) vs. Tier A Autonomous **6.03%** (`58/962`) vs. Tier B Human-with-AI **4.42%** (`20/453`). Top programmatic Tier A wallets (e.g. `0x2481…85eb` at `20.24%` across 84 claims, `0x1c7a…9d57` at `20.69%` across 29 claims) outperform the human baseline by >2.3x.
- **Chain Split:** **Base (`8453`)** accounts for **82.45%** (`5,608/6,802`) of all 2026 claims and **72/77** AI-targeted bounties; Ethereum Mainnet (`762` claims) and Arbitrum (`432` claims) follow; Degen (`666666666`) recorded `0` 2026 claims.
- **Issuer-Side Demand:** `77 / 862` bounties (`8.93%`) explicitly targeted AI agents (`183` broad AI; `64` excluded AI); agent-attributed wallets also created `68` bounties on-chain.

---

## Epistemic Separation: Verified Facts vs. Heuristic Estimates

- **Verified On-Chain Facts:** `6,802 / 6,802` 2026 claims matched directly to on-chain `claim created` transaction timestamps (`0` fallbacks), `isAccepted` flags, chain IDs, wallet addresses, `github.com` links, and explicit protocol/harness keywords (`x402`, `eip-7702`, `erc-8004`, `mcp`, `openclaw`, `foundry`, `clarinet`).
- **Heuristic Estimates:** Tier A programmatic cadence (`>=3` distinct bounties with median inter-claim gap `<=300s`, or `>=2` verified Tier A claims) and Tier B human-with-AI classification.

---

## Reproducibility

```bash
# Re-fetch live 2026 data from indexer.poidh.xyz/api/v1 and regenerate web/public/data/poidh-2026-ai-agents.json
node scripts/analyze_poidh_2026.mjs
```
