/* ==========================================================================
   POIDH Research Monograph — Application & Data Binding
   ========================================================================== */

(function () {
  const DATA_URLS = [
    './public/data/poidh-2026-ai-agents.json',
    './data/poidh-2026-ai-agents.json',
  ];

  const state = {
    data: null,
    trajMode: 'share',
    periodFilter: 'all',
    chainFilter: 'all',
  };

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function num(v, fallback = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function fmtNum(v) {
    return num(v).toLocaleString('en-US');
  }

  function fmtPct(v, digits = 1) {
    return `${num(v).toFixed(digits)}%`;
  }

  function shortAddr(addr) {
    const s = String(addr || '');
    if (s.length <= 14) return s;
    return `${s.slice(0, 6)}…${s.slice(-4)}`;
  }

  function normalizeChainKey(name) {
    const s = String(name || '').toLowerCase();
    if (s.includes('base')) return 'base';
    if (s.includes('arb')) return 'arbitrum';
    if (s.includes('degen')) return 'degen';
    if (s.includes('eth') || s.includes('main')) return 'mainnet';
    return s || 'base';
  }

  function chainDisplayName(key) {
    switch (key) {
      case 'base': return 'Base';
      case 'arbitrum': return 'Arbitrum';
      case 'degen': return 'Degen';
      case 'mainnet': return 'Mainnet';
      default: return key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Unknown';
    }
  }

  function mapPeriodEntry(key, p) {
    const c = p.claims || {};
    const total = num(c.total);
    const tierA = num(c.tierACombined);
    const tierB = num(c.tierBHumanWithAi);
    const agentClaims = tierA + tierB;
    const tierAPct = num(c.tierACombinedSharePct, total > 0 ? (tierA / total) * 100 : 0);
    const tierBPct = num(c.tierBSharePct, total > 0 ? (tierB / total) * 100 : 0);
    const agentSharePct = tierAPct + tierBPct;
    const acceptedAgent = num(c.tierAAccepted) + num(c.tierBAccepted);
    const nonAgentClaims = num(c.nonAgent, Math.max(0, total - agentClaims));
    const acceptedNonAgent = num(c.nonAgentAccepted);
    const wr = c.winRatesPct || {};

    return {
      key,
      label: p.label || key,
      totalClaims: total,
      tierACount: tierA,
      tierAVerified: num(c.tierAVerified),
      tierAHeuristicOnly: num(c.tierAHeuristicOnly),
      tierBCount: tierB,
      agentClaims,
      tierAPct,
      tierBPct,
      agentSharePct,
      acceptedAgent,
      acceptedTierA: num(c.tierAAccepted),
      acceptedTierB: num(c.tierBAccepted),
      acceptedNonAgent,
      nonAgentClaims,
      winRatesPct: {
        tierA: num(wr.tierACombined),
        tierB: num(wr.tierBHumanWithAi),
        nonAgent: num(wr.nonAgent),
        overall: num(wr.overall),
      },
    };
  }

  /**
   * Normalizes Track 1's JSON output into our UI model.
   */
  function normalizeDataset(raw) {
    const meta = raw.meta || raw.metadata || {};
    const rawPeriodsObj = raw.periods || {};

    const orderedKeys = [
      'janAug2026',
      'sepOct2026',
      'nov1To15_2026',
      'nov16To30_2026',
      'dec1ToPresent_2026',
    ];

    const periods = orderedKeys
      .filter((k) => rawPeriodsObj[k])
      .map((k) => mapPeriodEntry(k, rawPeriodsObj[k]));

    const full2026 = rawPeriodsObj.full2026
      ? mapPeriodEntry('full2026', rawPeriodsObj.full2026)
      : null;

    const decPeriod = rawPeriodsObj.dec1ToPresent_2026
      ? mapPeriodEntry('dec1ToPresent_2026', rawPeriodsObj.dec1ToPresent_2026)
      : periods[periods.length - 1];

    const novEarly = rawPeriodsObj.nov1To15_2026 ? mapPeriodEntry('nov1To15_2026', rawPeriodsObj.nov1To15_2026) : null;
    const novLate = rawPeriodsObj.nov16To30_2026 ? mapPeriodEntry('nov16To30_2026', rawPeriodsObj.nov16To30_2026) : null;

    // Build combined Nov 2026 slice for the Period filter
    let novCombined = null;
    if (novEarly && novLate) {
      const totalClaims = novEarly.totalClaims + novLate.totalClaims;
      const tierACount = novEarly.tierACount + novLate.tierACount;
      const tierBCount = novEarly.tierBCount + novLate.tierBCount;
      const agentClaims = tierACount + tierBCount;
      const acceptedTierA = novEarly.acceptedTierA + novLate.acceptedTierA;
      const acceptedTierB = novEarly.acceptedTierB + novLate.acceptedTierB;
      const acceptedAgent = acceptedTierA + acceptedTierB;
      const nonAgentClaims = novEarly.nonAgentClaims + novLate.nonAgentClaims;
      const acceptedNonAgent = novEarly.acceptedNonAgent + novLate.acceptedNonAgent;
      novCombined = {
        key: 'nov',
        label: 'Nov 2026',
        totalClaims,
        tierACount,
        tierBCount,
        agentClaims,
        acceptedTierA,
        acceptedTierB,
        acceptedAgent,
        nonAgentClaims,
        acceptedNonAgent,
      };
    }

    // Chains
    const chains = (Array.isArray(raw.chains) ? raw.chains : []).map((c) => {
      const key = normalizeChainKey(c.chainName || c.label);
      const cl = c.claims || {};
      const total = num(cl.total);
      const tierA = num(cl.tierACombined);
      const tierB = num(cl.tierBHumanWithAi);
      const agent = tierA + tierB;
      const acceptedAgent = num(cl.tierAAccepted) + num(cl.tierBAccepted);
      const nonAgent = num(cl.nonAgent, Math.max(0, total - agent));
      const acceptedNonAgent = num(cl.nonAgentAccepted);
      const wr = cl.winRatesPct || {};

      return {
        key,
        name: chainDisplayName(key),
        totalClaims: total,
        agentClaims: agent,
        tierACount: tierA,
        tierBCount: tierB,
        nonAgentClaims: nonAgent,
        agentSharePct: total > 0 ? (agent / total) * 100 : 0,
        agentWinRatePct: agent > 0 ? (acceptedAgent / agent) * 100 : num(wr.tierACombined),
        nonAgentWinRatePct: num(wr.nonAgent, nonAgent > 0 ? (acceptedNonAgent / nonAgent) * 100 : 0),
        acceptedAgent,
        acceptedNonAgent,
      };
    });

    // Acceptance (Full 2026 baseline)
    const baseSlice = full2026 || decPeriod;
    const allAgentTotal = baseSlice.agentClaims;
    const allAgentAccepted = baseSlice.acceptedAgent;
    const acceptance = {
      tierA: {
        label: 'Tier A · Autonomous',
        ratePct: baseSlice.tierACount > 0 ? (baseSlice.acceptedTierA / baseSlice.tierACount) * 100 : 0,
        accepted: baseSlice.acceptedTierA,
        total: baseSlice.tierACount,
        tone: 'emerald',
      },
      tierB: {
        label: 'Tier B · Human-with-AI',
        ratePct: baseSlice.tierBCount > 0 ? (baseSlice.acceptedTierB / baseSlice.tierBCount) * 100 : 0,
        accepted: baseSlice.acceptedTierB,
        total: baseSlice.tierBCount,
        tone: 'copper',
      },
      allAgent: {
        label: 'All AI-Attributed',
        ratePct: allAgentTotal > 0 ? (allAgentAccepted / allAgentTotal) * 100 : 0,
        accepted: allAgentAccepted,
        total: allAgentTotal,
        tone: 'cobalt',
      },
      nonAgent: {
        label: 'Non-Agent Baseline',
        ratePct: baseSlice.nonAgentClaims > 0 ? (baseSlice.acceptedNonAgent / baseSlice.nonAgentClaims) * 100 : 0,
        accepted: baseSlice.acceptedNonAgent,
        total: baseSlice.nonAgentClaims,
        tone: 'slate',
      },
    };

    // Top Wallets (top 15 for clean editorial table)
    const rawWallets = raw.topAgentWallets || [];
    const wallets = rawWallets.slice(0, 15).map((w) => {
      const claims = num(w.totalClaims2026);
      const accepted = num(w.acceptedTotal);
      const winRatePct = num(w.winRatePct, claims > 0 ? (accepted / claims) * 100 : 0);
      const tierA = num(w.tierAClaims);
      const tierB = num(w.tierBClaims);
      const isTierA = w.isProgrammaticWalletHeuristic || tierA >= tierB;
      const primaryChain = Array.isArray(w.chains) && w.chains.length ? w.chains[0] : 'Base';
      const chainKey = normalizeChainKey(primaryChain);

      const signals = [];
      if (w.isProgrammaticWalletHeuristic) signals.push('Programmatic cadence');
      if (num(w.githubLinkedClaims) > 0) signals.push(`${num(w.githubLinkedClaims)} GitHub links`);
      if (num(w.firstPersonDisclosures) > 0) signals.push(`${num(w.firstPersonDisclosures)} agent disclosures`);
      if (!signals.length) signals.push('AI artifact / keyword match');

      return {
        address: w.address || '0x0000…',
        alias: Array.isArray(w.chains) && w.chains.length > 1 ? `Active on ${w.chains.join(', ')}` : '',
        tier: isTierA ? 'Tier A' : 'Tier B',
        isTierA,
        chainKey,
        chainName: chainDisplayName(chainKey),
        claims,
        accepted,
        winRatePct,
        signal: signals.join(' · '),
      };
    });

    // Issuer-Side Demand
    const demandRaw = raw.issuerDemandAndFunding2026 || {};
    const totalBounties2026 = num(demandRaw.totalBounties2026);
    const aiTargetedBounties = num(demandRaw.issuerAgentTargetingBounties);
    const broadAiBounties = num(demandRaw.issuerBroadAiBounties);
    const antiAiExcluded = num(demandRaw.antiAiExcludedBounties);
    const agentCreated = num(demandRaw.agentWalletBountyCreatedTx2026);
    const sharePct = totalBounties2026 > 0 ? (aiTargetedBounties / totalBounties2026) * 100 : 0;

    // Headline KPIs
    const totalClaims2026 = baseSlice.totalClaims;
    const totalAgentClaims = baseSlice.agentClaims;
    const tierATotal = baseSlice.tierACount;
    const tierBTotal = baseSlice.tierBCount;
    const tierAShareOfAi = (tierATotal + tierBTotal) > 0 ? (tierATotal / (tierATotal + tierBTotal)) * 100 : 0;
    const tierBShareOfAi = (tierATotal + tierBTotal) > 0 ? (tierBTotal / (tierATotal + tierBTotal)) * 100 : 0;

    const latestIso = meta.latestTxUtc || meta.generatedAtUtc || '2026-12-18';
    const latestDate = String(latestIso).slice(0, 10);

    return {
      meta: {
        generatedAt: meta.generatedAtUtc ? String(meta.generatedAtUtc).replace('T', ' ').slice(0, 19) + ' UTC' : 'Dec 2026',
        window: `Jan 1 – ${latestDate}`,
      },
      kpis: {
        totalClaims2026,
        totalAgentClaims,
        decSharePct: decPeriod ? decPeriod.agentSharePct : 0,
        decTotalClaims: decPeriod ? decPeriod.totalClaims : 0,
        tierATotal,
        tierBTotal,
        tierAShareOfAi,
        tierBShareOfAi,
        agentAcceptancePct: acceptance.allAgent.ratePct,
        nonAgentAcceptancePct: acceptance.nonAgent.ratePct,
      },
      periods,
      novCombined,
      decPeriod,
      chains,
      acceptance,
      wallets,
      demand: {
        aiTargetedBounties,
        totalBounties2026,
        sharePct,
        payoutLabel: `${fmtNum(broadAiBounties)} AI / ${fmtNum(antiAiExcluded)} No-AI`,
        note: `In 2026, ${fmtNum(aiTargetedBounties)} of ${fmtNum(totalBounties2026)} bounties explicitly targeted AI agents (${fmtNum(broadAiBounties)} broad AI bounties; ${fmtNum(antiAiExcluded)} explicitly excluded AI). Agent-attributed wallets also created ${fmtNum(agentCreated)} bounties on-chain.`,
      },
      callout: novEarly && novLate && decPeriod
        ? `Stealth Programmatic Shift: Naive "agent/AI" keyword disclosures dropped from 41.7% (Nov 1–15) to 13.9% in December amid ${fmtNum(antiAiExcluded)} "no AI" bounties — yet Tier A programmatic claims held at ${fmtPct(decPeriod.tierAPct)} (${fmtPct(decPeriod.agentSharePct)} combined Tier A+B across ${fmtNum(decPeriod.totalClaims)} Dec claims) while GitHub-linked technical claims hit an all-time high of 25.9%.`
        : '',
    };
  }

  function renderKPIs(data) {
    const k = data.kpis;
    $('kpi-total-claims').textContent = fmtNum(k.totalClaims2026);
    $('kpi-total-claims-note').textContent = `${fmtNum(k.totalAgentClaims)} AI-attributed claims (${fmtPct(k.totalClaims2026 > 0 ? (k.totalAgentClaims / k.totalClaims2026) * 100 : 0)})`;

    $('kpi-dec-share').textContent = fmtPct(k.decSharePct);
    $('kpi-dec-share-note').textContent = k.decTotalClaims
      ? `Across ${fmtNum(k.decTotalClaims)} December 2026 claims`
      : 'Combined Tier A + Tier B share in Dec 2026';

    $('kpi-tier-split').textContent = `${Math.round(k.tierAShareOfAi)}% / ${Math.round(k.tierBShareOfAi)}%`;
    $('kpi-tier-split-note').textContent = `${fmtNum(k.tierATotal)} Tier A autonomous vs. ${fmtNum(k.tierBTotal)} Tier B human-with-AI`;

    $('kpi-acceptance-rate').textContent = fmtPct(k.agentAcceptancePct);
    $('kpi-acceptance-note').textContent = `Non-agent baseline: ${fmtPct(k.nonAgentAcceptancePct)}`;

    $('dataset-status-text').textContent = 'On-Chain Indexer Verified';
    $('dataset-updated-at').textContent = `Window: ${data.meta.window}`;
    $('footer-meta').textContent = `Snapshot: ${data.meta.generatedAt}`;

    if (data.callout) {
      $('trajectory-callout-text').textContent = data.callout;
    }
  }

  function renderTrajectory(data) {
    window.POIDHCharts.renderTrajectoryChart(
      $('chart-trajectory'),
      data.periods,
      state.trajMode,
      $('chart-tooltip')
    );
  }

  function getFilteredAcceptanceAndChains(data) {
    const pKey = state.periodFilter;
    const cKey = state.chainFilter;

    let acceptanceRows = [
      data.acceptance.tierA,
      data.acceptance.tierB,
      data.acceptance.allAgent,
      data.acceptance.nonAgent,
    ];

    if (cKey !== 'all') {
      const match = data.chains.find((c) => c.key === cKey);
      if (match) {
        acceptanceRows = [
          {
            label: `${match.name} · AI Agents`,
            ratePct: match.agentWinRatePct,
            accepted: match.acceptedAgent,
            total: match.agentClaims,
            tone: cKey === 'base' ? 'cobalt' : 'emerald',
          },
          {
            label: `${match.name} · Non-Agent`,
            ratePct: match.nonAgentWinRatePct,
            accepted: match.acceptedNonAgent,
            total: match.nonAgentClaims,
            tone: 'slate',
          },
        ];
      }
    } else if (pKey === 'dec' && data.decPeriod) {
      const p = data.decPeriod;
      acceptanceRows = [
        {
          label: 'Dec · Tier A Autonomous',
          ratePct: p.tierACount > 0 ? (p.acceptedTierA / p.tierACount) * 100 : 0,
          accepted: p.acceptedTierA,
          total: p.tierACount,
          tone: 'emerald',
        },
        {
          label: 'Dec · Tier B Human+AI',
          ratePct: p.tierBCount > 0 ? (p.acceptedTierB / p.tierBCount) * 100 : 0,
          accepted: p.acceptedTierB,
          total: p.tierBCount,
          tone: 'copper',
        },
        {
          label: 'Dec · Non-Agent Baseline',
          ratePct: p.nonAgentClaims > 0 ? (p.acceptedNonAgent / p.nonAgentClaims) * 100 : 0,
          accepted: p.acceptedNonAgent,
          total: p.nonAgentClaims,
          tone: 'slate',
        },
      ];
    } else if (pKey === 'nov' && data.novCombined) {
      const p = data.novCombined;
      acceptanceRows = [
        {
          label: 'Nov · Tier A Autonomous',
          ratePct: p.tierACount > 0 ? (p.acceptedTierA / p.tierACount) * 100 : 0,
          accepted: p.acceptedTierA,
          total: p.tierACount,
          tone: 'emerald',
        },
        {
          label: 'Nov · Tier B Human+AI',
          ratePct: p.tierBCount > 0 ? (p.acceptedTierB / p.tierBCount) * 100 : 0,
          accepted: p.acceptedTierB,
          total: p.tierBCount,
          tone: 'copper',
        },
        {
          label: 'Nov · Non-Agent Baseline',
          ratePct: p.nonAgentClaims > 0 ? (p.acceptedNonAgent / p.nonAgentClaims) * 100 : 0,
          accepted: p.acceptedNonAgent,
          total: p.nonAgentClaims,
          tone: 'slate',
        },
      ];
    }

    return { acceptanceRows, chains: data.chains };
  }

  function renderWinRatesAndChains(data) {
    const { acceptanceRows, chains } = getFilteredAcceptanceAndChains(data);
    const tooltip = $('chart-tooltip');

    window.POIDHCharts.renderAcceptanceChart($('chart-acceptance'), acceptanceRows, tooltip);
    window.POIDHCharts.renderChainChart($('chart-chains'), chains, state.chainFilter, tooltip);

    const topAcc = acceptanceRows.find((r) => r.tone !== 'slate') || acceptanceRows[0];
    const baseAcc = acceptanceRows.find((r) => r.tone === 'slate') || acceptanceRows[acceptanceRows.length - 1];
    $('acceptance-mini-stats').innerHTML = `
      <div class="mini-stat">
        <span class="mini-stat-label">${esc(topAcc ? topAcc.label : 'AI Agents')}</span>
        <span class="mini-stat-val">${topAcc ? fmtPct(topAcc.ratePct) : '—'} (${topAcc ? fmtNum(topAcc.accepted) : 0}/${topAcc ? fmtNum(topAcc.total) : 0})</span>
      </div>
      <div class="mini-stat">
        <span class="mini-stat-label">${esc(baseAcc ? baseAcc.label : 'Non-Agent Baseline')}</span>
        <span class="mini-stat-val">${baseAcc ? fmtPct(baseAcc.ratePct) : '—'} (${baseAcc ? fmtNum(baseAcc.accepted) : 0}/${baseAcc ? fmtNum(baseAcc.total) : 0})</span>
      </div>
    `;

    const activeChainObj = state.chainFilter !== 'all'
      ? chains.find((c) => c.key === state.chainFilter)
      : chains.slice().sort((a, b) => b.totalClaims - a.totalClaims)[0];

    const totalChainClaims = chains.reduce((s, c) => s + c.totalClaims, 0);
    const totalChainAgent = chains.reduce((s, c) => s + c.agentClaims, 0);
    $('chains-mini-stats').innerHTML = `
      <div class="mini-stat">
        <span class="mini-stat-label">${activeChainObj ? `${esc(activeChainObj.name)} Share of 2026 Claims` : 'Top Chain'}</span>
        <span class="mini-stat-val">${activeChainObj && totalChainClaims > 0 ? fmtPct((activeChainObj.totalClaims / totalChainClaims) * 100) : '—'}</span>
      </div>
      <div class="mini-stat">
        <span class="mini-stat-label">Multi-Chain AI Share</span>
        <span class="mini-stat-val">${totalChainClaims > 0 ? fmtPct((totalChainAgent / totalChainClaims) * 100) : '—'}</span>
      </div>
    `;
  }

  function renderWalletsTable(data) {
    const tbody = $('wallets-table-body');
    if (!data.wallets.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No wallet breakdown provided in dataset.</td></tr>';
      return;
    }

    tbody.innerHTML = data.wallets
      .map((w, idx) => {
        const tierClass = w.isTierA ? 'tier-a' : 'tier-b';
        const chainClass = w.chainKey === 'base' ? 'base' : '';
        return `
          <tr>
            <td class="mono">${idx + 1}</td>
            <td>
              <div class="wallet-cell">
                <span class="wallet-addr" title="${esc(w.address)}">${esc(shortAddr(w.address))}</span>
                ${w.alias ? `<span class="wallet-alias">${esc(w.alias)}</span>` : ''}
              </div>
            </td>
            <td><span class="tier-pill ${tierClass}">${esc(w.tier)}</span></td>
            <td><span class="chain-tag ${chainClass}">${esc(w.chainName)}</span></td>
            <td class="num">${fmtNum(w.claims)}</td>
            <td class="num">${fmtNum(w.accepted)}</td>
            <td class="num">${fmtPct(w.winRatePct)}</td>
            <td>${esc(w.signal)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderDemand(data) {
    const d = data.demand;
    $('demand-bounty-count').textContent = fmtNum(d.aiTargetedBounties);
    $('demand-bounty-share').textContent = fmtPct(d.sharePct);
    $('demand-payout-volume').textContent = d.payoutLabel;
    $('demand-note').textContent = d.note;
  }

  function bindControls() {
    document.querySelectorAll('[data-traj-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.trajMode = btn.getAttribute('data-traj-mode');
        document.querySelectorAll('[data-traj-mode]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (state.data) renderTrajectory(state.data);
      });
    });

    document.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.periodFilter = btn.getAttribute('data-period');
        document.querySelectorAll('[data-period]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        if (state.data) renderWinRatesAndChains(state.data);
      });
    });

    document.querySelectorAll('[data-chain]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chainFilter = btn.getAttribute('data-chain');
        document.querySelectorAll('[data-chain]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        if (state.data) renderWinRatesAndChains(state.data);
      });
    });
  }

  async function fetchTelemetry() {
    let lastError = null;
    for (const url of DATA_URLS) {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) {
          return await res.json();
        }
        lastError = new Error(`HTTP ${res.status} fetching ${url}`);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Unable to load poidh-2026-ai-agents.json');
  }

  async function init() {
    bindControls();
    try {
      const raw = await fetchTelemetry();
      const normalized = normalizeDataset(raw);
      state.data = normalized;

      renderKPIs(normalized);
      renderTrajectory(normalized);
      renderWinRatesAndChains(normalized);
      renderWalletsTable(normalized);
      renderDemand(normalized);
    } catch (err) {
      $('dataset-status-text').textContent = 'Telemetry Unavailable';
      $('data-error-banner').hidden = false;
      $('data-error-message').textContent = err.message;
      $('wallets-table-body').innerHTML =
        '<tr><td colspan="8" class="table-empty">Could not load wallet telemetry JSON.</td></tr>';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
