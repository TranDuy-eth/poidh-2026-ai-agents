#!/usr/bin/env node
/**
 * POIDH Base Bounty #1619 — Track 1: Live POIDH Indexer Data & Reproducible Analysis
 * "How active are AI agents on poidh? 🤖 (December update)"
 *
 * Fetches all records from https://indexer.poidh.xyz/api/v1/ (bounties, claims,
 * transactions, participations, leaderboard) across all supported chains:
 *   - 8453 (Base)
 *   - 42161 (Arbitrum)
 *   - 666666666 (Degen)
 *   - 1 (Ethereum Mainnet)
 *
 * Produces a reproducible JSON dataset at:
 *   web/public/data/poidh-2026-ai-agents.json
 *
 * Clearly separates:
 *   - Verified Facts (on-chain/indexer timestamps, tx joins, explicit protocol/disclosure signals, acceptance flags)
 *   - Heuristic Estimates (programmatic wallet cadence, Tier B AI-assisted human inference)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'web', 'public', 'data', 'poidh-2026-ai-agents.json');

const INDEXER_BASE = 'https://indexer.poidh.xyz/api/v1';
const PAGE_LIMIT = 100;
const CONCURRENCY = 8;

const CHAINS = {
  1: 'Ethereum',
  8453: 'Base',
  42161: 'Arbitrum',
  666666666: 'Degen',
};

// 2026 UTC bounds
const TS_2026_START = Math.floor(Date.UTC(2026, 0, 1, 0, 0, 0) / 1000); // 1767225600
const TS_2027_START = Math.floor(Date.UTC(2027, 0, 1, 0, 0, 0) / 1000); // 1798761600

// Half-month split bounds for Nov & Dec 2026
const TS_NOV_1 = Math.floor(Date.UTC(2026, 10, 1, 0, 0, 0) / 1000);
const TS_NOV_16 = Math.floor(Date.UTC(2026, 10, 16, 0, 0, 0) / 1000);
const TS_DEC_1 = Math.floor(Date.UTC(2026, 11, 1, 0, 0, 0) / 1000);

async function fetchJsonWithRetry(url, retries = 4) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json', 'User-Agent': 'poidh-1619-analyzer/1.0' },
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastErr;
}

async function fetchAllPaginated(endpoint) {
  const results = [];
  let offset = 0;
  let done = false;

  while (!done) {
    const batchOffsets = [];
    for (let i = 0; i < CONCURRENCY; i++) {
      batchOffsets.push(offset + i * PAGE_LIMIT);
    }

    const pages = await Promise.all(
      batchOffsets.map((off) =>
        fetchJsonWithRetry(`${INDEXER_BASE}/${endpoint}?limit=${PAGE_LIMIT}&offset=${off}`)
      )
    );

    for (const page of pages) {
      if (!Array.isArray(page)) {
        throw new Error(`Expected array from ${endpoint}, got ${typeof page}`);
      }
      results.push(...page);
      if (page.length < PAGE_LIMIT) {
        done = true;
        break;
      }
    }
    offset += CONCURRENCY * PAGE_LIMIT;
  }

  return results;
}

// ============================================================================
// Classification & Signal Extraction
// ============================================================================

// November baseline regex (from claim 9740 on bounty 1550) for direct comparability
const NOV_BASELINE_REGEX =
  /\b(agent|agents|AI agent|autonomous|bot|Muse|GPT|ChatGPT|x402|clawd|openclaw|eliza|MCP|a2a|zerebro|langchain|crewai|autogen|AI-powered|agentic)\b/i;

// First-person agent self-disclosure (verified floor from Nov methodology + Dec patterns)
const FIRST_PERSON_AGENT_REGEX =
  /\b(i am an (?:ai |autonomous )?agent|i'm an (?:ai |autonomous )?agent|as an (?:ai |autonomous )?agent|submitted by (?:an |my )?(?:ai |autonomous )?agent|my agent (?:did|submitted|built|created|claimed|found)|what the agent did|omar's agent|i am vireo|autonomous agent submitting)\b/i;

// Tier A: Explicit Autonomous Agent / Programmatic / Protocol Verification Signals
const TIER_A_PROTOCOL_REGEX =
  /\b(eip-?7702|x402|erc-?8004|mcp|a2a|openclaw|clawd|eliza|zerebro|langchain|crewai|autogen|autonomous agent|on-?chain proof|foundry|clarinet|cron|cli|bot|script|automated harness|headless)\b/i;

const GITHUB_VERIFY_REGEX = /github\.com\/[^\s)]+/i;
const IPFS_OR_RAW_JSON_REGEX = /(raw\.githubusercontent\.com|ipfs:\/\/|\.json\b|verify\.mjs|proof\.json)/i;

// Tier B: General AI / LLM / Human-with-AI signals
const TIER_B_AI_REGEX =
  /\b(ai|agent|agents|llm|claude|gpt|chatgpt|gemini|ai-generated|ai-powered|agentic|prompt|vibe-?coded|copilot|cursor|anthropic|openai)\b/i;

// Anti-AI / Human-only exclusions (e.g. "no AI or downloading other pics")
const ANTI_AI_PHRASE_REGEX =
  /\b(no ai|not ai|without ai|anti-?ai|no ai-generated|no bots?|humans? only|real photo.*no ai)\b/gi;

// Seer brief quote distortion (from Oct 2026)
const SEER_QUOTE_REGEX = /seer/i;

function normalizeText(title, description) {
  return `${title || ''}\n${description || ''}`.trim();
}

function stripAntiAiPhrases(text) {
  return text.replace(ANTI_AI_PHRASE_REGEX, ' ');
}

function classifyClaimText(claim) {
  const fullText = normalizeText(claim.title, claim.description);
  const urlText = claim.url || '';
  const combined = `${fullText}\n${urlText}`;
  const cleanedText = stripAntiAiPhrases(fullText);

  const novBaselineMatch = NOV_BASELINE_REGEX.test(fullText);
  const firstPersonMatch = FIRST_PERSON_AGENT_REGEX.test(fullText);
  const githubLinked = GITHUB_VERIFY_REGEX.test(combined);
  const tierAProtocolMatch = TIER_A_PROTOCOL_REGEX.test(cleanedText);
  const programmaticArtifact =
    githubLinked && (IPFS_OR_RAW_JSON_REGEX.test(combined) || /\b(verify|test|audit|script|cli|proof|foundry|clarinet)\b/i.test(cleanedText));

  const isTierAVerified = firstPersonMatch || tierAProtocolMatch || programmaticArtifact;
  const tierBMatch = !isTierAVerified && TIER_B_AI_REGEX.test(cleanedText);
  const antiAiOnly = !isTierAVerified && !tierBMatch && ANTI_AI_PHRASE_REGEX.test(fullText);

  const signals = [];
  if (firstPersonMatch) signals.push('first_person_disclosure');
  if (tierAProtocolMatch) signals.push('protocol_or_harness_keyword');
  if (programmaticArtifact) signals.push('github_programmatic_artifact');
  if (githubLinked) signals.push('github_linked');
  if (tierBMatch) signals.push('tier_b_ai_keyword');
  if (novBaselineMatch) signals.push('nov_baseline_keyword');
  if (antiAiOnly) signals.push('anti_ai_exclusion');

  return {
    novBaselineMatch,
    firstPersonMatch,
    githubLinked,
    isTierAVerified,
    tierBMatch,
    antiAiOnly,
    signals,
  };
}

function classifyBountyIssuer(bounty) {
  const fullText = normalizeText(bounty.title, bounty.description);
  const cleanedText = stripAntiAiPhrases(fullText);

  const firstPersonMatch = FIRST_PERSON_AGENT_REGEX.test(fullText);
  const targetsAgents =
    /\b(ai agents?|autonomous agents?|agents? on poidh|recruit.*agent|mcp|x402|erc-?8004|eip-?7702|bot|musemaxxing|agentic)\b/i.test(
      cleanedText
    );
  const broadAiMention = TIER_B_AI_REGEX.test(cleanedText) || NOV_BASELINE_REGEX.test(cleanedText);
  const antiAiOnly = !targetsAgents && !broadAiMention && ANTI_AI_PHRASE_REGEX.test(fullText);

  return {
    firstPersonMatch,
    targetsAgents,
    broadAiMention: targetsAgents || broadAiMention,
    antiAiOnly,
  };
}

function getUtcMonthKey(ts) {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function emptyBucketStats(label, startTs = null, endTs = null) {
  return {
    label,
    startTs,
    endTs,
    bounties: {
      total: 0,
      issuerAgentTargeting: 0,
      issuerBroadAi: 0,
      issuerFirstPersonAgent: 0,
      antiAiExcluded: 0,
    },
    claims: {
      total: 0,
      acceptedTotal: 0,
      novBaselineKeyword: 0,
      novBaselineSharePct: 0,
      novBaselineAccepted: 0,
      tierAVerified: 0,
      tierAHeuristicOnly: 0,
      tierACombined: 0,
      tierACombinedSharePct: 0,
      tierAAccepted: 0,
      tierBHumanWithAi: 0,
      tierBSharePct: 0,
      tierBAccepted: 0,
      nonAgent: 0,
      nonAgentSharePct: 0,
      nonAgentAccepted: 0,
      githubLinked: 0,
      githubSharePct: 0,
      firstPersonAgent: 0,
      winRatesPct: {
        overall: 0,
        novBaselineKeyword: 0,
        tierACombined: 0,
        tierBHumanWithAi: 0,
        nonAgent: 0,
      },
    },
    distortions: {
      bounty1396Claims: 0,
      seerQuoteClaims: 0,
      metaBounty1550Claims: 0,
      metaBounty1619Claims: 0,
      novBaselineExDistortionsPct: 0,
    },
  };
}

function finalizeBucketStats(b) {
  const c = b.claims;
  const pct = (num, den) => (den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0);

  c.novBaselineSharePct = pct(c.novBaselineKeyword, c.total);
  c.tierACombined = c.tierAVerified + c.tierAHeuristicOnly;
  c.tierACombinedSharePct = pct(c.tierACombined, c.total);
  c.tierBSharePct = pct(c.tierBHumanWithAi, c.total);
  c.nonAgentSharePct = pct(c.nonAgent, c.total);
  c.githubSharePct = pct(c.githubLinked, c.total);

  c.winRatesPct.overall = pct(c.acceptedTotal, c.total);
  c.winRatesPct.novBaselineKeyword = pct(c.novBaselineAccepted, c.novBaselineKeyword);
  c.winRatesPct.tierACombined = pct(c.tierAAccepted, c.tierACombined);
  c.winRatesPct.tierBHumanWithAi = pct(c.tierBAccepted, c.tierBHumanWithAi);
  c.winRatesPct.nonAgent = pct(c.nonAgentAccepted, c.nonAgent);

  const distortedTotal =
    b.distortions.bounty1396Claims +
    b.distortions.seerQuoteClaims +
    b.distortions.metaBounty1550Claims +
    b.distortions.metaBounty1619Claims;
  const cleanDenom = Math.max(0, c.total - distortedTotal);
  const cleanNovNum = Math.max(
    0,
    c.novBaselineKeyword -
      b.distortions.seerQuoteClaims -
      b.distortions.metaBounty1550Claims -
      b.distortions.metaBounty1619Claims
  );
  b.distortions.novBaselineExDistortionsPct = pct(cleanNovNum, cleanDenom);

  return b;
}

function addBountyToBucket(bucket, bountyInfo) {
  bucket.bounties.total += 1;
  if (bountyInfo.targetsAgents) bucket.bounties.issuerAgentTargeting += 1;
  if (bountyInfo.broadAiMention) bucket.bounties.issuerBroadAi += 1;
  if (bountyInfo.firstPersonMatch) bucket.bounties.issuerFirstPersonAgent += 1;
  if (bountyInfo.antiAiOnly) bucket.bounties.antiAiExcluded += 1;
}

function addClaimToBucket(bucket, rec) {
  const c = bucket.claims;
  c.total += 1;
  if (rec.isAccepted) c.acceptedTotal += 1;

  if (rec.novBaselineMatch) {
    c.novBaselineKeyword += 1;
    if (rec.isAccepted) c.novBaselineAccepted += 1;
  }

  if (rec.finalTier === 'tier_a_verified') {
    c.tierAVerified += 1;
    if (rec.isAccepted) c.tierAAccepted += 1;
  } else if (rec.finalTier === 'tier_a_heuristic') {
    c.tierAHeuristicOnly += 1;
    if (rec.isAccepted) c.tierAAccepted += 1;
  } else if (rec.finalTier === 'tier_b') {
    c.tierBHumanWithAi += 1;
    if (rec.isAccepted) c.tierBAccepted += 1;
  } else {
    c.nonAgent += 1;
    if (rec.isAccepted) c.nonAgentAccepted += 1;
  }

  if (rec.githubLinked) c.githubLinked += 1;
  if (rec.firstPersonMatch) c.firstPersonAgent += 1;

  if (rec.bountyId === 1396 && rec.chainId === 8453) bucket.distortions.bounty1396Claims += 1;
  if (rec.isSeerQuote) bucket.distortions.seerQuoteClaims += 1;
  if (rec.bountyId === 1550 && rec.chainId === 8453) bucket.distortions.metaBounty1550Claims += 1;
  if (rec.bountyId === 1619 && rec.chainId === 8453) bucket.distortions.metaBounty1619Claims += 1;
}

async function main() {
  const startedAt = new Date().toISOString();
  console.log(`[1/5] Fetching all POIDH indexer endpoints from ${INDEXER_BASE}...`);

  const [bounties, claims, transactions, participations, leaderboard] = await Promise.all([
    fetchAllPaginated('bounties'),
    fetchAllPaginated('claims'),
    fetchAllPaginated('transactions'),
    fetchAllPaginated('participations'),
    fetchAllPaginated('leaderboard'),
  ]);

  console.log(
    `Fetched: ${bounties.length} bounties, ${claims.length} claims, ${transactions.length} transactions, ${participations.length} participations, ${leaderboard.length} leaderboard rows.`
  );

  // Index bounties by (chainId, id)
  const bountyMap = new Map();
  for (const b of bounties) {
    bountyMap.set(`${b.chainId}:${b.id}`, b);
  }

  // Index claim timestamps from transactions: prefer action === 'claim created', fallback to earliest tx with claimId
  const claimTxTsMap = new Map();
  let maxTxTs = 0;
  const txActionCounts = {};
  for (const tx of transactions) {
    if (tx.timestamp && tx.timestamp > maxTxTs) maxTxTs = tx.timestamp;
    txActionCounts[tx.action] = (txActionCounts[tx.action] || 0) + 1;
    if (tx.claimId !== null && tx.claimId !== undefined) {
      const key = `${tx.chainId}:${tx.claimId}`;
      const existing = claimTxTsMap.get(key);
      if (tx.action === 'claim created') {
        claimTxTsMap.set(key, tx.timestamp);
      } else if (existing === undefined) {
        claimTxTsMap.set(key, tx.timestamp);
      }
    }
  }

  // Filter 2026 bounties & classify issuer demand
  const bounties2026 = [];
  for (const b of bounties) {
    if (b.createdAt >= TS_2026_START && b.createdAt < TS_2027_START) {
      const cls = classifyBountyIssuer(b);
      bounties2026.push({ ...b, ...cls });
    }
  }

  // Resolve claim timestamps & initial text classification for 2026 claims
  let tsSourceCounts = { verified_tx: 0, estimated_parent_bounty: 0, unknown: 0 };
  const allClaimsResolved = [];
  for (const c of claims) {
    const key = `${c.chainId}:${c.id}`;
    const txTs = claimTxTsMap.get(key);
    let ts = null;
    let timestampSource = 'unknown';

    if (typeof txTs === 'number' && txTs > 0) {
      ts = txTs;
      timestampSource = 'verified_tx';
    } else {
      const parent = bountyMap.get(`${c.chainId}:${c.bountyId}`);
      if (parent && typeof parent.createdAt === 'number' && parent.createdAt > 0) {
        ts = parent.createdAt;
        timestampSource = 'estimated_parent_bounty';
      }
    }

    if (ts !== null && ts >= TS_2026_START && ts < TS_2027_START) {
      tsSourceCounts[timestampSource] += 1;
      const textCls = classifyClaimText(c);
      const isSeerQuote =
        textCls.novBaselineMatch &&
        !textCls.isTierAVerified &&
        SEER_QUOTE_REGEX.test(normalizeText(c.title, c.description));

      allClaimsResolved.push({
        id: c.id,
        chainId: c.chainId,
        bountyId: c.bountyId,
        issuer: (c.issuer || '').toLowerCase(),
        isAccepted: Boolean(c.isAccepted),
        ts,
        timestampSource,
        isSeerQuote,
        ...textCls,
      });
    }
  }

  // Heuristic Programmatic Wallet Detection (2026 claims)
  // Group 2026 claims by issuer wallet
  const walletClaimsMap = new Map();
  for (const rec of allClaimsResolved) {
    if (!rec.issuer) continue;
    let arr = walletClaimsMap.get(rec.issuer);
    if (!arr) {
      arr = [];
      walletClaimsMap.set(rec.issuer, arr);
    }
    arr.push(rec);
  }

  const programmaticWallets = new Set();
  for (const [wallet, recs] of walletClaimsMap.entries()) {
    recs.sort((a, b) => a.ts - b.ts);
    const distinctBounties = new Set(recs.map((r) => `${r.chainId}:${r.bountyId}`)).size;
    const verifiedTierACount = recs.filter((r) => r.isTierAVerified).length;

    // Rapid cadence check: >= 3 distinct bounties AND median inter-claim gap <= 300s, OR >= 2 verified Tier A claims
    let rapidCadence = false;
    if (recs.length >= 3 && distinctBounties >= 3) {
      const gaps = [];
      for (let i = 1; i < recs.length; i++) {
        gaps.push(recs[i].ts - recs[i - 1].ts);
      }
      gaps.sort((a, b) => a - b);
      const medianGap = gaps[Math.floor(gaps.length / 2)];
      if (medianGap <= 300) rapidCadence = true;
    }

    if (verifiedTierACount >= 2 || rapidCadence) {
      programmaticWallets.add(wallet);
    }
  }

  // Assign finalTier to each 2026 claim
  for (const rec of allClaimsResolved) {
    if (rec.isTierAVerified) {
      rec.finalTier = 'tier_a_verified';
    } else if (programmaticWallets.has(rec.issuer) && (rec.novBaselineMatch || rec.githubLinked)) {
      rec.finalTier = 'tier_a_heuristic';
    } else if (rec.tierBMatch) {
      rec.finalTier = 'tier_b';
    } else {
      rec.finalTier = 'non_agent';
    }
  }

  // Build Monthly (2026-01..2026-12) and Highlighted Period buckets
  const monthlyMap = new Map();
  for (let m = 1; m <= 12; m++) {
    const key = `2026-${String(m).padStart(2, '0')}`;
    monthlyMap.set(key, emptyBucketStats(key));
  }

  const periods = {
    janAug2026: emptyBucketStats('Jan–Aug 2026', TS_2026_START, Math.floor(Date.UTC(2026, 8, 1) / 1000)),
    sepOct2026: emptyBucketStats('Sep–Oct 2026', Math.floor(Date.UTC(2026, 8, 1) / 1000), TS_NOV_1),
    nov1To15_2026: emptyBucketStats('Nov 1–15, 2026', TS_NOV_1, TS_NOV_16),
    nov16To30_2026: emptyBucketStats('Nov 16–30, 2026', TS_NOV_16, TS_DEC_1),
    dec1ToPresent_2026: emptyBucketStats('Dec 1–18+, 2026', TS_DEC_1, TS_2027_START),
    full2026: emptyBucketStats('Full Year 2026', TS_2026_START, TS_2027_START),
  };

  const chainMap = new Map();
  for (const [cid, cname] of Object.entries(CHAINS)) {
    chainMap.set(Number(cid), { chainId: Number(cid), chainName: cname, ...emptyBucketStats(cname) });
  }

  for (const b of bounties2026) {
    const mKey = getUtcMonthKey(b.createdAt);
    if (monthlyMap.has(mKey)) addBountyToBucket(monthlyMap.get(mKey), b);
    addBountyToBucket(periods.full2026, b);

    if (b.createdAt < periods.janAug2026.endTs) addBountyToBucket(periods.janAug2026, b);
    else if (b.createdAt < periods.sepOct2026.endTs) addBountyToBucket(periods.sepOct2026, b);
    else if (b.createdAt < periods.nov1To15_2026.endTs) addBountyToBucket(periods.nov1To15_2026, b);
    else if (b.createdAt < periods.nov16To30_2026.endTs) addBountyToBucket(periods.nov16To30_2026, b);
    else addBountyToBucket(periods.dec1ToPresent_2026, b);

    if (chainMap.has(b.chainId)) addBountyToBucket(chainMap.get(b.chainId), b);
  }

  for (const rec of allClaimsResolved) {
    const mKey = getUtcMonthKey(rec.ts);
    if (monthlyMap.has(mKey)) addClaimToBucket(monthlyMap.get(mKey), rec);
    addClaimToBucket(periods.full2026, rec);

    if (rec.ts < periods.janAug2026.endTs) addClaimToBucket(periods.janAug2026, rec);
    else if (rec.ts < periods.sepOct2026.endTs) addClaimToBucket(periods.sepOct2026, rec);
    else if (rec.ts < periods.nov1To15_2026.endTs) addClaimToBucket(periods.nov1To15_2026, rec);
    else if (rec.ts < periods.nov16To30_2026.endTs) addClaimToBucket(periods.nov16To30_2026, rec);
    else addClaimToBucket(periods.dec1ToPresent_2026, rec);

    if (chainMap.has(rec.chainId)) addClaimToBucket(chainMap.get(rec.chainId), rec);
  }

  const monthly = Array.from(monthlyMap.values()).map(finalizeBucketStats);
  for (const k of Object.keys(periods)) finalizeBucketStats(periods[k]);
  const chains = Array.from(chainMap.values()).map(finalizeBucketStats);

  // Top Active Agent Wallets (public 0x addresses)
  const topAgentWallets = [];
  for (const [wallet, recs] of walletClaimsMap.entries()) {
    const tierACount = recs.filter((r) => r.finalTier === 'tier_a_verified' || r.finalTier === 'tier_a_heuristic').length;
    const tierBCount = recs.filter((r) => r.finalTier === 'tier_b').length;
    if (tierACount === 0 && tierBCount < 2) continue;

    const acceptedTotal = recs.filter((r) => r.isAccepted).length;
    const acceptedTierA = recs.filter(
      (r) => r.isAccepted && (r.finalTier === 'tier_a_verified' || r.finalTier === 'tier_a_heuristic')
    ).length;
    const firstPersonCount = recs.filter((r) => r.firstPersonMatch).length;
    const githubCount = recs.filter((r) => r.githubLinked).length;
    const activeChains = Array.from(new Set(recs.map((r) => CHAINS[r.chainId] || String(r.chainId))));
    const firstSeenTs = Math.min(...recs.map((r) => r.ts));
    const lastSeenTs = Math.max(...recs.map((r) => r.ts));

    topAgentWallets.push({
      address: wallet,
      totalClaims2026: recs.length,
      tierAClaims: tierACount,
      tierBClaims: tierBCount,
      acceptedTotal,
      acceptedTierA,
      winRatePct: Number(((acceptedTotal / recs.length) * 100).toFixed(2)),
      firstPersonDisclosures: firstPersonCount,
      githubLinkedClaims: githubCount,
      isProgrammaticWalletHeuristic: programmaticWallets.has(wallet),
      chains: activeChains,
      firstSeenUtc: new Date(firstSeenTs * 1000).toISOString(),
      lastSeenUtc: new Date(lastSeenTs * 1000).toISOString(),
    });
  }

  topAgentWallets.sort(
    (a, b) =>
      b.tierAClaims - a.tierAClaims ||
      b.acceptedTierA - a.acceptedTierA ||
      b.tierBClaims - a.tierBClaims ||
      b.totalClaims2026 - a.totalClaims2026
  );

  // Check agent-wallet funding / participation transactions in 2026
  const agentWalletSet = new Set(topAgentWallets.filter((w) => w.tierAClaims > 0).map((w) => w.address));
  let agentWalletAddFundsTx2026 = 0;
  let agentWalletBountyCreatedTx2026 = 0;
  for (const tx of transactions) {
    if (tx.timestamp < TS_2026_START || tx.timestamp >= TS_2027_START) continue;
    const addr = (tx.address || '').toLowerCase();
    if (!agentWalletSet.has(addr)) continue;
    const act = (tx.action || '').toLowerCase();
    if (act.includes('join') || act.includes('fund')) agentWalletAddFundsTx2026 += 1;
    if (act.includes('bounty created')) agentWalletBountyCreatedTx2026 += 1;
  }

  const output = {
    meta: {
      bounty: 'POIDH Base Bounty #1619 — How active are AI agents on poidh? (December update)',
      generatedAtUtc: startedAt,
      indexerBaseUrl: INDEXER_BASE,
      latestTxUtc: maxTxTs > 0 ? new Date(maxTxTs * 1000).toISOString() : null,
      indexerTotalsAllTime: {
        bounties: bounties.length,
        claims: claims.length,
        transactions: transactions.length,
        participations: participations.length,
        leaderboardEntries: leaderboard.length,
      },
      dataQualityAndVerification: {
        claimTimestampSources2026: tsSourceCounts,
        verifiedFactsNote:
          'Verified facts include indexer bounty.createdAt, claim-created transaction timestamps, isAccepted flags, explicit protocol/harness keywords (x402, eip-7702, erc-8004, mcp, openclaw, foundry, clarinet), first-person agent disclosures, and github.com links.',
        heuristicEstimatesNote:
          'Heuristic estimates include programmatic wallet cadence (wallets with >=3 distinct bounties & median inter-claim gap <=300s or >=2 verified Tier A claims) and Tier B human-with-AI classification.',
      },
      txActionCountsAllTime: txActionCounts,
    },
    periods,
    monthly,
    chains,
    issuerDemandAndFunding2026: {
      totalBounties2026: periods.full2026.bounties.total,
      issuerAgentTargetingBounties: periods.full2026.bounties.issuerAgentTargeting,
      issuerBroadAiBounties: periods.full2026.bounties.issuerBroadAi,
      issuerFirstPersonAgentBounties: periods.full2026.bounties.issuerFirstPersonAgent,
      antiAiExcludedBounties: periods.full2026.bounties.antiAiExcluded,
      agentWalletBountyCreatedTx2026,
      agentWalletAddFundsTx2026,
    },
    topAgentWallets: topAgentWallets.slice(0, 30),
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`[5/5] Wrote ${OUTPUT_PATH} (${(fs.statSync(OUTPUT_PATH).size / 1024).toFixed(1)} KB)`);

  // Print concise headline summary
  const f = periods.full2026;
  console.log('\n=== HEADLINE 2026 SUMMARY ===');
  console.log(`Latest TX UTC: ${output.meta.latestTxUtc}`);
  console.log(`2026 Bounties: ${f.bounties.total} | 2026 Claims: ${f.claims.total}`);
  console.log(`Claim Timestamp Sources:`, tsSourceCounts);
  console.log(
    `Full 2026: Nov-Baseline=${f.claims.novBaselineKeyword} (${f.claims.novBaselineSharePct}%), TierA=${f.claims.tierACombined} (${f.claims.tierACombinedSharePct}%), TierB=${f.claims.tierBHumanWithAi} (${f.claims.tierBSharePct}%), GitHub=${f.claims.githubLinked} (${f.claims.githubSharePct}%)`
  );
  console.log('Win Rates (% accepted):', f.claims.winRatesPct);
  console.log('\n--- Highlighted Periods ---');
  for (const p of [
    periods.janAug2026,
    periods.sepOct2026,
    periods.nov1To15_2026,
    periods.nov16To30_2026,
    periods.dec1ToPresent_2026,
  ]) {
    console.log(
      `${p.label.padEnd(16)} | B=${String(p.bounties.total).padStart(3)} C=${String(p.claims.total).padStart(4)} | NovKW=${String(p.claims.novBaselineKeyword).padStart(3)} (${String(p.claims.novBaselineSharePct).padStart(5)}%) | TierA=${String(p.claims.tierACombined).padStart(3)} (${String(p.claims.tierACombinedSharePct).padStart(5)}%) | TierB=${String(p.claims.tierBHumanWithAi).padStart(3)} (${String(p.claims.tierBSharePct).padStart(5)}%) | GH=${String(p.claims.githubSharePct).padStart(5)}%`
    );
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
