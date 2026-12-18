/* ==========================================================================
   POIDH Research Monograph — Pure SVG Data Visualizations
   ========================================================================== */

(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const COLORS = {
    ink: '#121817',
    inkMuted: '#66736F',
    grid: '#E6E1D7',
    emerald: '#0F5C4D',
    copper: '#B45309',
    cobalt: '#2563EB',
    slateBar: '#D8D2C5',
    bgCard: '#FFFFFF',
  };

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) {
        node.setAttribute(k, String(v));
      }
    }
    if (text !== null) {
      node.textContent = text;
    }
    return node;
  }

  function showTooltip(tooltipEl, html, clientX, clientY) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;

    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let left = clientX + pad;
    let top = clientY - rect.height - 10;

    if (left + rect.width > window.innerWidth - 10) {
      left = Math.max(10, clientX - rect.width - pad);
    }
    if (top < 10) {
      top = clientY + 18;
    }

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
  }

  function hideTooltip(tooltipEl) {
    if (!tooltipEl) return;
    tooltipEl.hidden = true;
  }

  function attachTooltipEvents(target, tooltipEl, getHtml) {
    const onShow = (e) => {
      const rect = target.getBoundingClientRect();
      const cx = e.clientX || rect.left + rect.width / 2;
      const cy = e.clientY || rect.top + 8;
      showTooltip(tooltipEl, getHtml(), cx, cy);
    };
    target.addEventListener('mouseenter', onShow);
    target.addEventListener('mousemove', onShow);
    target.addEventListener('focus', onShow);
    target.addEventListener('mouseleave', () => hideTooltip(tooltipEl));
    target.addEventListener('blur', () => hideTooltip(tooltipEl));
  }

  function fmtPct(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return '0.0%';
    return `${Number(v).toFixed(1)}%`;
  }

  function fmtNum(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return '0';
    return Number(v).toLocaleString('en-US');
  }

  /**
   * Chart 1: 2026 AI Agent Claim Share Over Time (Stacked Bar + Nov Inflection Callout)
   */
  function renderTrajectoryChart(svgEl, periods, mode, tooltipEl) {
    if (!svgEl) return;
    svgEl.innerHTML = '';

    const list = Array.isArray(periods) && periods.length ? periods : [];
    const W = 880;
    const H = 340;
    const margin = { top: 34, right: 24, bottom: 52, left: 56 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);

    if (!list.length) {
      svgEl.appendChild(
        el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', fill: COLORS.inkMuted, 'font-size': 14 }, 'No period trajectory data available')
      );
      return;
    }

    const isShare = mode === 'share';
    const maxVal = isShare
      ? Math.max(50, Math.ceil(Math.max(...list.map((d) => d.agentSharePct || 0)) / 10) * 10 + 10)
      : Math.max(10, Math.ceil(Math.max(...list.map((d) => (d.tierACount || 0) + (d.tierBCount || 0))) * 1.2));

    // Horizontal gridlines
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = margin.top + plotH - (val / maxVal) * plotH;
      svgEl.appendChild(
        el('line', {
          x1: margin.left,
          x2: W - margin.right,
          y1: y,
          y2: y,
          stroke: i === 0 ? COLORS.ink : COLORS.grid,
          'stroke-width': i === 0 ? 1.2 : 1,
        })
      );
      svgEl.appendChild(
        el(
          'text',
          {
            x: margin.left - 10,
            y: y + 4,
            'text-anchor': 'end',
            fill: COLORS.inkMuted,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 11,
          },
          isShare ? `${Math.round(val)}%` : fmtNum(Math.round(val))
        )
      );
    }

    // November 1.3% -> 37.5% benchmark callout line in share mode
    if (isShare && maxVal >= 37.5) {
      const yBench = margin.top + plotH - (37.5 / maxVal) * plotH;
      svgEl.appendChild(
        el('line', {
          x1: margin.left,
          x2: W - margin.right,
          y1: yBench,
          y2: yBench,
          stroke: COLORS.ink,
          'stroke-width': 1.2,
          'stroke-dasharray': '5 4',
          opacity: 0.55,
        })
      );
      svgEl.appendChild(
        el(
          'text',
          {
            x: margin.left + 8,
            y: yBench - 6,
            'text-anchor': 'start',
            fill: COLORS.ink,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 10.5,
            'font-weight': 600,
          },
          'Nov peak benchmark: 37.5%'
        )
      );
    }

    const slotW = plotW / list.length;
    const barW = Math.min(78, slotW * 0.54);

    list.forEach((d, idx) => {
      const cx = margin.left + slotW * idx + slotW / 2;
      const x = cx - barW / 2;

      const vA = isShare ? (d.tierAPct || 0) : (d.tierACount || 0);
      const vB = isShare ? (d.tierBPct || 0) : (d.tierBCount || 0);
      const totalV = vA + vB;

      const hA = Math.max(0, (vA / maxVal) * plotH);
      const hB = Math.max(0, (vB / maxVal) * plotH);

      const yA = margin.top + plotH - hA;
      const yB = yA - hB;

      const g = el('g', {
        tabindex: 0,
        role: 'graphics-symbol',
        'aria-label': `${d.label}: ${fmtPct(d.agentSharePct)} agent share (${fmtNum(d.agentClaims)} of ${fmtNum(d.totalClaims)} claims)`,
        style: 'cursor: pointer; outline: none;',
      });

      // Invisible hit area for easier hover on small bars
      g.appendChild(
        el('rect', {
          x: x - 6,
          y: margin.top,
          width: barW + 12,
          height: plotH,
          fill: 'transparent',
        })
      );

      // Tier A (Bottom, Emerald)
      if (hA > 0) {
        g.appendChild(
          el('rect', {
            x,
            y: yA,
            width: barW,
            height: hA,
            rx: hB === 0 ? 4 : 0,
            fill: COLORS.emerald,
          })
        );
      }

      // Tier B (Top, Copper)
      if (hB > 0) {
        g.appendChild(
          el('rect', {
            x,
            y: yB,
            width: barW,
            height: hB,
            rx: 4,
            fill: COLORS.copper,
          })
        );
      }

      // Value label above bar
      const topY = Math.min(yA, yB) - 8;
      g.appendChild(
        el(
          'text',
          {
            x: cx,
            y: topY,
            'text-anchor': 'middle',
            fill: COLORS.ink,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 11.5,
            'font-weight': 600,
          },
          isShare ? fmtPct(totalV) : fmtNum(totalV)
        )
      );

      // X-axis label
      svgEl.appendChild(
        el(
          'text',
          {
            x: cx,
            y: margin.top + plotH + 20,
            'text-anchor': 'middle',
            fill: COLORS.ink,
            'font-size': 12.5,
            'font-weight': 600,
          },
          d.label
        )
      );

      // Sub-label: total claims in period
      svgEl.appendChild(
        el(
          'text',
          {
            x: cx,
            y: margin.top + plotH + 36,
            'text-anchor': 'middle',
            fill: COLORS.inkMuted,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 10.5,
          },
          `n=${fmtNum(d.totalClaims)}`
        )
      );

      attachTooltipEvents(g, tooltipEl, () => `
        <div class="tt-title">${d.label}</div>
        <div class="tt-row"><span>Total Claims:</span><strong>${fmtNum(d.totalClaims)}</strong></div>
        <div class="tt-row"><span>Tier A (Autonomous):</span><strong>${fmtNum(d.tierACount)} (${fmtPct(d.tierAPct)})</strong></div>
        <div class="tt-row"><span>Tier B (Human+AI):</span><strong>${fmtNum(d.tierBCount)} (${fmtPct(d.tierBPct)})</strong></div>
        <div class="tt-row"><span>Combined Share:</span><strong>${fmtPct(d.agentSharePct)}</strong></div>
      `);

      svgEl.appendChild(g);
    });
  }

  /**
   * Chart 2a: Acceptance Rate (Agent vs Non-Agent) Horizontal Bars
   */
  function renderAcceptanceChart(svgEl, rows, tooltipEl) {
    if (!svgEl) return;
    svgEl.innerHTML = '';

    const list = Array.isArray(rows) ? rows : [];
    const W = 520;
    const rowH = 54;
    const margin = { top: 14, right: 64, bottom: 20, left: 148 };
    const H = margin.top + margin.bottom + Math.max(1, list.length) * rowH;
    const plotW = W - margin.left - margin.right;

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);

    if (!list.length) {
      svgEl.appendChild(
        el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', fill: COLORS.inkMuted, 'font-size': 13 }, 'No acceptance rate data')
      );
      return;
    }

    const maxPct = Math.max(40, Math.ceil(Math.max(...list.map((r) => r.ratePct || 0)) / 10) * 10 + 10);

    list.forEach((r, i) => {
      const y = margin.top + i * rowH;
      const barH = 24;
      const barY = y + 12;
      const barW = Math.max(2, ((r.ratePct || 0) / maxPct) * plotW);

      const g = el('g', {
        tabindex: 0,
        role: 'graphics-symbol',
        'aria-label': `${r.label}: ${fmtPct(r.ratePct)} acceptance (${fmtNum(r.accepted)} of ${fmtNum(r.total)})`,
        style: 'cursor: pointer; outline: none;',
      });

      // Row label
      g.appendChild(
        el(
          'text',
          {
            x: margin.left - 12,
            y: barY + 16,
            'text-anchor': 'end',
            fill: COLORS.ink,
            'font-size': 12.5,
            'font-weight': 600,
          },
          r.label
        )
      );

      // Background track
      g.appendChild(
        el('rect', {
          x: margin.left,
          y: barY,
          width: plotW,
          height: barH,
          rx: 5,
          fill: '#F1EDE4',
        })
      );

      // Value bar
      const fill =
        r.tone === 'emerald'
          ? COLORS.emerald
          : r.tone === 'copper'
          ? COLORS.copper
          : r.tone === 'cobalt'
          ? COLORS.cobalt
          : '#5C6662';

      g.appendChild(
        el('rect', {
          x: margin.left,
          y: barY,
          width: barW,
          height: barH,
          rx: 5,
          fill,
        })
      );

      // Rate label
      g.appendChild(
        el(
          'text',
          {
            x: margin.left + barW + 8,
            y: barY + 16,
            fill: COLORS.ink,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 12,
            'font-weight': 600,
          },
          fmtPct(r.ratePct)
        )
      );

      attachTooltipEvents(g, tooltipEl, () => `
        <div class="tt-title">${r.label}</div>
        <div class="tt-row"><span>Acceptance Rate:</span><strong>${fmtPct(r.ratePct)}</strong></div>
        <div class="tt-row"><span>Accepted Claims:</span><strong>${fmtNum(r.accepted)}</strong></div>
        <div class="tt-row"><span>Total Claims:</span><strong>${fmtNum(r.total)}</strong></div>
      `);

      svgEl.appendChild(g);
    });
  }

  /**
   * Chart 2b: Chain Distribution (Total vs AI Agent Claims)
   */
  function renderChainChart(svgEl, chains, activeChain, tooltipEl) {
    if (!svgEl) return;
    svgEl.innerHTML = '';

    const list = Array.isArray(chains) ? chains : [];
    const W = 520;
    const H = 240;
    const margin = { top: 28, right: 20, bottom: 48, left: 50 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);

    if (!list.length) {
      svgEl.appendChild(
        el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', fill: COLORS.inkMuted, 'font-size': 13 }, 'No chain data available')
      );
      return;
    }

    const maxClaims = Math.max(10, Math.ceil(Math.max(...list.map((c) => c.totalClaims || 0)) * 1.18));

    // Gridlines
    for (let i = 0; i <= 4; i++) {
      const v = (maxClaims / 4) * i;
      const y = margin.top + plotH - (v / maxClaims) * plotH;
      svgEl.appendChild(
        el('line', {
          x1: margin.left,
          x2: W - margin.right,
          y1: y,
          y2: y,
          stroke: i === 0 ? COLORS.ink : COLORS.grid,
          'stroke-width': i === 0 ? 1.2 : 1,
        })
      );
      svgEl.appendChild(
        el(
          'text',
          {
            x: margin.left - 8,
            y: y + 4,
            'text-anchor': 'end',
            fill: COLORS.inkMuted,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 10.5,
          },
          fmtNum(Math.round(v))
        )
      );
    }

    const slotW = plotW / list.length;
    const barW = Math.min(64, slotW * 0.56);

    list.forEach((c, idx) => {
      const cx = margin.left + slotW * idx + slotW / 2;
      const x = cx - barW / 2;
      const hTotal = Math.max(2, ((c.totalClaims || 0) / maxClaims) * plotH);
      const hAgent = Math.max(0, ((c.agentClaims || 0) / maxClaims) * plotH);
      const yTotal = margin.top + plotH - hTotal;
      const yAgent = margin.top + plotH - hAgent;

      const isDimmed = activeChain && activeChain !== 'all' && c.key !== activeChain;

      const g = el('g', {
        tabindex: 0,
        role: 'graphics-symbol',
        'aria-label': `${c.name}: ${fmtNum(c.totalClaims)} total claims, ${fmtNum(c.agentClaims)} AI agent claims (${fmtPct(c.agentSharePct)})`,
        style: `cursor: pointer; outline: none; opacity: ${isDimmed ? 0.35 : 1};`,
      });

      // Total claims bar (background slate)
      g.appendChild(
        el('rect', {
          x,
          y: yTotal,
          width: barW,
          height: hTotal,
          rx: 4,
          fill: COLORS.slateBar,
        })
      );

      // Agent claims overlay bar (Cobalt for Base, Emerald for others)
      if (hAgent > 0) {
        g.appendChild(
          el('rect', {
            x,
            y: yAgent,
            width: barW,
            height: hAgent,
            rx: 4,
            fill: c.key === 'base' ? COLORS.cobalt : COLORS.emerald,
          })
        );
      }

      // Top label
      g.appendChild(
        el(
          'text',
          {
            x: cx,
            y: yTotal - 7,
            'text-anchor': 'middle',
            fill: COLORS.ink,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 11,
            'font-weight': 600,
          },
          fmtNum(c.totalClaims)
        )
      );

      // Chain name
      svgEl.appendChild(
        el(
          'text',
          {
            x: cx,
            y: margin.top + plotH + 18,
            'text-anchor': 'middle',
            fill: COLORS.ink,
            'font-size': 12,
            'font-weight': 600,
          },
          c.name
        )
      );

      // Agent share sub-label
      svgEl.appendChild(
        el(
          'text',
          {
            x: cx,
            y: margin.top + plotH + 34,
            'text-anchor': 'middle',
            fill: c.key === 'base' ? COLORS.cobalt : COLORS.emerald,
            'font-family': 'JetBrains Mono, monospace',
            'font-size': 10.5,
            'font-weight': 600,
          },
          `${fmtPct(c.agentSharePct)} AI`
        )
      );

      attachTooltipEvents(g, tooltipEl, () => `
        <div class="tt-title">${c.name}</div>
        <div class="tt-row"><span>Total Claims:</span><strong>${fmtNum(c.totalClaims)}</strong></div>
        <div class="tt-row"><span>AI Agent Claims:</span><strong>${fmtNum(c.agentClaims)}</strong></div>
        <div class="tt-row"><span>Agent Share:</span><strong>${fmtPct(c.agentSharePct)}</strong></div>
        <div class="tt-row"><span>Agent Win Rate:</span><strong>${fmtPct(c.agentWinRatePct)}</strong></div>
      `);

      svgEl.appendChild(g);
    });
  }

  global.POIDHCharts = {
    renderTrajectoryChart,
    renderAcceptanceChart,
    renderChainChart,
  };
})(window);
