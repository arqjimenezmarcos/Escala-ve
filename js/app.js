/* ==========================================================================
   ESCALA v2.2 — Core Application Engine
   Zero-Overflow UI · Single-Courier Tariff Editor · Offline Resilient
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    RATES: 'escala_v2_rates',
    TARIFFS: 'escala_v2_tariffs',
    HISTORY: 'escala_v2_history',
    THEME: 'escala_v2_theme'
  };

  const DEFAULT_TARIFFS = {
    perla: {
      id: 'perla',
      name: 'Perla Cargo',
      shortName: 'Perla Cargo',
      airRateLb: 7.50,
      airMinUsd: 35.00,
      seaRateCf: 22.00,
      seaMinUsd: 40.00,
      volDivisor: 166,
      airEta: '5–8 días hábiles',
      seaEta: '18–25 días hábiles'
    },
    zoom: {
      id: 'zoom',
      name: 'Zoom Casillero',
      shortName: 'Zoom',
      airRateLb: 8.50,
      airMinUsd: 17.00,
      seaRateCf: 26.00,
      seaMinUsd: 45.00,
      volDivisor: 166,
      airEta: '7–10 días hábiles',
      seaEta: '20–30 días hábiles'
    },
    custom: {
      id: 'custom',
      name: 'Casillero Propio',
      shortName: 'Propio',
      airRateLb: 7.00,
      airMinUsd: 25.00,
      seaRateCf: 20.00,
      seaMinUsd: 35.00,
      volDivisor: 166,
      airEta: '6–10 días hábiles',
      seaEta: '18–28 días hábiles'
    }
  };

  const QUICK_PRESETS = [
    { id: 'minipc', label: 'Mini PC', title: 'Mini PC', price: 93.57, weightLb: 3.0, l: 7, w: 7, h: 4 },
    { id: 'phone', label: 'Teléfono', title: 'Smartphone', price: 249.00, weightLb: 1.2, l: 8, w: 5, h: 3 },
    { id: 'laptop', label: 'Laptop', title: 'Laptop 14"', price: 520.00, weightLb: 5.5, l: 16, w: 12, h: 4 },
    { id: 'shoes', label: 'Calzado', title: 'Zapatos', price: 68.00, weightLb: 2.8, l: 13, w: 9, h: 5 },
    { id: 'consolidated', label: 'Caja 18 lb', title: 'Caja Consolidada', price: 185.00, weightLb: 18.0, l: 18, w: 14, h: 12 }
  ];

  const state = {
    activeTab: 'calc',
    rateMode: 'bcv',
    rates: {
      bcv: 950.05,
      paralelo: 1101.06,
      manual: 950.05,
      updatedAt: null,
      isLive: false
    },
    courier: 'perla',
    editingCourier: 'perla',
    modality: 'air',
    itemTitle: 'Mini PC',
    storePriceUsd: 93.57,
    usTaxPct: 0,
    extraFeeUsd: 0,
    weightUnit: 'lb',
    weightLb: 3.00,
    dimUnit: 'in',
    dimLIn: 7.0,
    dimWIn: 7.0,
    dimHIn: 4.0,
    activePreset: 'minipc',
    tariffs: JSON.parse(JSON.stringify(DEFAULT_TARIFFS)),
    history: [],
    selectedHistoryIds: [],
    deferredInstallPrompt: null
  };

  const LB_PER_KG = 2.20462262;
  const CM_PER_IN = 2.54;

  function fmtUsd(val) {
    const n = Number.isFinite(val) ? val : 0;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtBs(val) {
    const n = Number.isFinite(val) ? val : 0;
    return 'Bs. ' + n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtNum(val, dec = 2) {
    const n = Number.isFinite(val) ? val : 0;
    return n.toFixed(dec);
  }

  function getActiveRate() {
    if (state.rateMode === 'bcv') return Math.max(0.01, Number(state.rates.bcv) || 1);
    if (state.rateMode === 'paralelo') return Math.max(0.01, Number(state.rates.paralelo) || 1);
    return Math.max(0.01, Number(state.rates.manual) || 1);
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function loadPersistedState() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'light' || savedTheme === 'dark') applyTheme(savedTheme);

      const savedRates = JSON.parse(localStorage.getItem(STORAGE_KEYS.RATES) || 'null');
      if (savedRates && savedRates.bcv > 0) {
        state.rates = Object.assign({}, state.rates, savedRates, { isLive: false });
      }

      const savedTariffs = JSON.parse(localStorage.getItem(STORAGE_KEYS.TARIFFS) || 'null');
      if (savedTariffs && savedTariffs.perla && savedTariffs.zoom) {
        state.tariffs = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_TARIFFS)), savedTariffs);
      }

      const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
      if (Array.isArray(savedHistory)) state.history = savedHistory;
    } catch (_) {}
  }

  function saveRates() {
    try { localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(state.rates)); } catch (_) {}
  }

  function saveTariffs() {
    try { localStorage.setItem(STORAGE_KEYS.TARIFFS, JSON.stringify(state.tariffs)); } catch (_) {}
  }

  function saveHistory() {
    try { localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history)); } catch (_) {}
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#EEF2F6' : '#07090E');
    try { localStorage.setItem(STORAGE_KEYS.THEME, theme); } catch (_) {}
  }

  async function fetchWithTimeout(url, ms = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  async function syncExchangeRates(manualTrigger = false) {
    const btn = document.getElementById('btnRefreshRate');
    if (btn) btn.classList.add('spinning');

    let updated = false;
    try {
      const list = await fetchWithTimeout('https://ve.dolarapi.com/v1/dolares');
      if (Array.isArray(list)) {
        const oficial = list.find(d => d.fuente === 'oficial');
        const paralelo = list.find(d => d.fuente === 'paralelo');
        if (oficial && Number(oficial.promedio) > 0) {
          state.rates.bcv = Number(Number(oficial.promedio).toFixed(2));
          state.rates.updatedAt = oficial.fechaActualizacion || new Date().toISOString();
          updated = true;
        }
        if (paralelo && Number(paralelo.promedio) > 0) {
          state.rates.paralelo = Number(Number(paralelo.promedio).toFixed(2));
        }
      }
    } catch (_) {
      try {
        const oficialOnly = await fetchWithTimeout('https://ve.dolarapi.com/v1/dolares/oficial');
        if (oficialOnly && Number(oficialOnly.promedio) > 0) {
          state.rates.bcv = Number(Number(oficialOnly.promedio).toFixed(2));
          state.rates.updatedAt = oficialOnly.fechaActualizacion || new Date().toISOString();
          updated = true;
        }
      } catch (_2) {}
    }

    if (updated) {
      state.rates.isLive = true;
      saveRates();
      if (manualTrigger) showToast('Tasa BCV al día: Bs. ' + fmtNum(state.rates.bcv, 2));
    } else if (manualTrigger) {
      showToast('Sin red: usando última tasa guardada');
    }

    if (btn) btn.classList.remove('spinning');
    renderAll();
  }

  function computeQuote(courierId, modality, params = {}) {
    const profile = state.tariffs[courierId] || state.tariffs.perla;
    const storeUsd = Math.max(0, Number(params.storePriceUsd ?? state.storePriceUsd) || 0);
    const taxPct = Math.max(0, Number(params.usTaxPct ?? state.usTaxPct) || 0);
    const extraUsd = Math.max(0, Number(params.extraFeeUsd ?? state.extraFeeUsd) || 0);
    const realLb = Math.max(0, Number(params.weightLb ?? state.weightLb) || 0);
    const lIn = Math.max(0, Number(params.dimLIn ?? state.dimLIn) || 0);
    const wIn = Math.max(0, Number(params.dimWIn ?? state.dimWIn) || 0);
    const hIn = Math.max(0, Number(params.dimHIn ?? state.dimHIn) || 0);

    const hasDims = lIn > 0 && wIn > 0 && hIn > 0;
    const divisor = Math.max(1, Number(profile.volDivisor) || 166);
    const volLb = hasDims ? (lIn * wIn * hIn) / divisor : 0;
    const cubicFeet = hasDims ? (lIn * wIn * hIn) / 1728 : Math.max(0.12, realLb * 0.08);

    let freightUsd = 0;
    let ruleLabel = '';
    const billableLb = Math.max(realLb, volLb);
    let freeExtraLb = 0;

    if (modality === 'air') {
      const rawAir = billableLb * profile.airRateLb;
      if (rawAir < profile.airMinUsd) {
        freightUsd = profile.airMinUsd;
        ruleLabel = 'Mín. ' + fmtUsd(profile.airMinUsd);
        if (profile.airRateLb > 0) {
          freeExtraLb = Math.max(0, (profile.airMinUsd / profile.airRateLb) - billableLb);
        }
      } else {
        freightUsd = rawAir;
        ruleLabel = volLb > realLb ? 'Volumétrico ' + fmtNum(volLb, 1) + ' lb' : fmtNum(realLb, 2) + ' lb';
      }
    } else {
      const rawSea = cubicFeet * profile.seaRateCf;
      if (rawSea < profile.seaMinUsd) {
        freightUsd = profile.seaMinUsd;
        ruleLabel = 'Mín. ' + fmtUsd(profile.seaMinUsd);
      } else {
        freightUsd = rawSea;
        ruleLabel = fmtNum(cubicFeet, 2) + ' ft³';
      }
    }

    const taxUsd = storeUsd * (taxPct / 100);
    const storeTotalUsd = storeUsd + taxUsd + extraUsd;
    const grandTotalUsd = storeTotalUsd + freightUsd;

    const activeRate = getActiveRate();
    const bcvRate = Math.max(0.01, Number(state.rates.bcv) || activeRate);
    const refRate = Math.max(0.01, Number(state.rates.paralelo) || activeRate);

    const grandTotalBs = grandTotalUsd * activeRate;
    const freightBsBcv = freightUsd * bcvRate;

    let effectiveFreightUsd = freightUsd;
    let freightSavingsUsd = 0;
    if (refRate > bcvRate && freightUsd > 0) {
      effectiveFreightUsd = freightBsBcv / refRate;
      freightSavingsUsd = Math.max(0, freightUsd - effectiveFreightUsd);
    }

    return {
      profile,
      modality,
      storeTotalUsd,
      realLb,
      realKg: realLb / LB_PER_KG,
      volLb,
      cubicFeet,
      freeExtraLb,
      freightUsd,
      ruleLabel,
      grandTotalUsd,
      grandTotalBs,
      freightBsBcv,
      effectiveFreightUsd,
      freightSavingsUsd,
      eta: modality === 'air' ? profile.airEta : profile.seaEta
    };
  }

  function renderIsometricSvg() {
    const svg = document.getElementById('isoBoxSvg');
    if (!svg) return;
    const l = Math.max(2, state.dimLIn || 7);
    const w = Math.max(2, state.dimWIn || 7);
    const h = Math.max(2, state.dimHIn || 4);
    const maxDim = Math.max(l, w, h, 1);
    const nl = (l / maxDim) * 26 + 8;
    const nw = (w / maxDim) * 26 + 8;
    const nh = (h / maxDim) * 26 + 8;
    const cx = 55, cy = 54, cos30 = 0.866, sin30 = 0.5;

    function pt(x, y, z) {
      return `${(cx + (x - y) * cos30).toFixed(1)},${(cy + (x + y) * sin30 - z).toFixed(1)}`;
    }

    svg.innerHTML = `
      <polygon points="${[pt(0, nw, nh), pt(nl, nw, nh), pt(nl, nw, 0), pt(0, nw, 0)].join(' ')}" fill="rgba(148,163,184,0.18)" stroke="currentColor" stroke-width="1.5" />
      <polygon points="${[pt(nl, nw, nh), pt(nl, 0, nh), pt(nl, 0, 0), pt(nl, nw, 0)].join(' ')}" fill="rgba(148,163,184,0.09)" stroke="currentColor" stroke-width="1.5" />
      <polygon points="${[pt(0, 0, nh), pt(nl, 0, nh), pt(nl, nw, nh), pt(0, nw, nh)].join(' ')}" fill="rgba(255,90,31,0.22)" stroke="#FF5A1F" stroke-width="1.6" />
      <polygon points="${[pt(nl * 0.42, 0, nh), pt(nl * 0.58, 0, nh), pt(nl * 0.58, nw, nh), pt(nl * 0.42, nw, nh)].join(' ')}" fill="#FF5A1F" opacity="0.85" />
    `;
  }

  function renderRateStrip() {
    document.querySelectorAll('[data-rate-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-rate-mode') === state.rateMode);
    });

    document.getElementById('segBcvVal').textContent = 'Bs. ' + fmtNum(state.rates.bcv, 2);
    document.getElementById('segParVal').textContent = 'Bs. ' + fmtNum(state.rates.paralelo, 2);
    document.getElementById('segManVal').textContent = state.rateMode === 'manual'
      ? 'Bs. ' + fmtNum(state.rates.manual, 2)
      : 'Editar';

    const drawer = document.getElementById('manualRateDrawer');
    drawer.classList.toggle('open', state.rateMode === 'manual');

    const manInput = document.getElementById('manualRateInput');
    if (document.activeElement !== manInput) {
      manInput.value = fmtNum(state.rates.manual, 2);
    }

    const dot = document.getElementById('rateStatusDot');
    dot.className = state.rates.isLive ? 'status-dot' : 'status-dot cached';
  }

  function renderCalculator() {
    const activeProfile = state.tariffs[state.courier] || state.tariffs.perla;

    document.querySelectorAll('[data-courier]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-courier') === state.courier);
    });

    document.getElementById('lblModAir').textContent = 'Aéreo · $' + fmtNum(activeProfile.airRateLb, 2) + '/lb';
    document.getElementById('lblModSea').textContent = 'Marítimo · $' + fmtNum(activeProfile.seaRateCf, 0) + '/ft³';

    document.querySelectorAll('[data-modality]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-modality') === state.modality);
    });

    document.querySelectorAll('[data-preset]').forEach(c => {
      c.classList.toggle('active', c.getAttribute('data-preset') === state.activePreset);
    });

    const priceEl = document.getElementById('inputStorePrice');
    if (document.activeElement !== priceEl) priceEl.value = state.storePriceUsd;

    const weightEl = document.getElementById('inputWeight');
    if (document.activeElement !== weightEl) {
      const dispW = state.weightUnit === 'lb' ? state.weightLb : (state.weightLb / LB_PER_KG);
      weightEl.value = Number(dispW.toFixed(2));
    }
    document.getElementById('btnWeightUnit').textContent = state.weightUnit.toUpperCase();
    document.getElementById('weightEquivLabel').textContent = state.weightUnit === 'lb'
      ? fmtNum(state.weightLb / LB_PER_KG, 2) + ' kg'
      : fmtNum(state.weightLb, 2) + ' lb';

    const factor = state.dimUnit === 'in' ? 1 : CM_PER_IN;
    const elL = document.getElementById('dimL');
    const elW = document.getElementById('dimW');
    const elH = document.getElementById('dimH');
    if (document.activeElement !== elL) elL.value = Number((state.dimLIn * factor).toFixed(1));
    if (document.activeElement !== elW) elW.value = Number((state.dimWIn * factor).toFixed(1));
    if (document.activeElement !== elH) elH.value = Number((state.dimHIn * factor).toFixed(1));
    document.getElementById('btnDimUnit').textContent = state.dimUnit.toUpperCase();

    renderIsometricSvg();

    const q = computeQuote(state.courier, state.modality);

    document.getElementById('isoVolLb').textContent = fmtNum(q.volLb, 2) + ' lb';
    document.getElementById('isoCubicFt').textContent = fmtNum(q.cubicFeet, 2) + ' ft³';

    const rateTag = state.rateMode === 'bcv' ? 'BCV' : state.rateMode === 'paralelo' ? 'Ref.' : 'Manual';
    document.getElementById('heroCourierLabel').textContent =
      q.profile.shortName.toUpperCase() + ' · ' + (state.modality === 'air' ? 'AÉREO' : 'MARÍTIMO');
    document.getElementById('heroRulePill').textContent = q.ruleLabel;
    document.getElementById('heroTotalUsd').textContent = fmtUsd(q.grandTotalUsd);
    document.getElementById('heroTotalBs').textContent = fmtBs(q.grandTotalBs) + ' (' + rateTag + ')';

    document.getElementById('bkStore').textContent = fmtUsd(q.storeTotalUsd);
    document.getElementById('bkEta').textContent = q.eta;
    document.getElementById('bkFreight').textContent = fmtUsd(q.freightUsd);
    document.getElementById('bkFreightBs').textContent = fmtBs(q.freightBsBcv) + ' BCV';

    // Single non-redundant Smart Tip (prioritizes free extra lbs, else BCV savings)
    const tipBox = document.getElementById('smartTipBox');
    const tipTxt = document.getElementById('smartTipText');
    if (state.modality === 'air' && q.freeExtraLb >= 0.3) {
      tipBox.classList.add('show');
      tipTxt.innerHTML = `Te caben <strong>+${fmtNum(q.freeExtraLb, 2)} lb</strong> extra pagando el mismo flete mínimo.`;
    } else if (q.freightSavingsUsd >= 0.5) {
      tipBox.classList.add('show');
      tipTxt.innerHTML = `Pagando el flete en Bs. BCV equivale a <strong>${fmtUsd(q.effectiveFreightUsd)}</strong> a tasa ref. (ahorras <strong>${fmtUsd(q.freightSavingsUsd)}</strong>).`;
    } else {
      tipBox.classList.remove('show');
    }
  }

  function renderCompareView() {
    const container = document.getElementById('compareList');
    if (!container) return;

    document.getElementById('compareSummaryBadge').textContent =
      fmtUsd(state.storePriceUsd) + ' · ' + fmtNum(state.weightLb, 2) + ' lb';

    const scenarios = [
      computeQuote('perla', 'air'),
      computeQuote('zoom', 'air'),
      computeQuote('custom', 'air'),
      computeQuote('perla', 'sea'),
      computeQuote('zoom', 'sea')
    ];

    scenarios.sort((a, b) => a.grandTotalUsd - b.grandTotalUsd);

    container.innerHTML = scenarios.map((sc, idx) => {
      const isWinner = idx === 0;
      const modName = sc.modality === 'air' ? 'Aéreo' : 'Marítimo';
      return `
        <div class="compare-card ${isWinner ? 'winner' : ''}">
          <div class="compare-row-top">
            <div style="min-width:0;">
              ${isWinner ? '<span class="winner-pill">Mejor precio</span>' : ''}
              <div style="font-weight:700;font-size:0.9rem;">${sc.profile.shortName} · ${modName}</div>
              <div style="font-size:0.73rem;color:var(--text-secondary);">Flete ${fmtUsd(sc.freightUsd)} (${sc.ruleLabel}) · ${sc.eta}</div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-family:var(--font-mono);font-size:1.14rem;font-weight:800;">${fmtUsd(sc.grandTotalUsd)}</div>
              <div style="font-family:var(--font-mono);font-size:0.7rem;color:var(--accent);">${fmtBs(sc.grandTotalBs)}</div>
            </div>
          </div>
          <button type="button" class="btn-secondary" style="height:36px;width:100%;font-size:0.76rem;"
            data-apply-courier="${sc.profile.id}" data-apply-mod="${sc.modality}">
            Usar esta tarifa
          </button>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-apply-courier]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.courier = btn.getAttribute('data-apply-courier');
        state.modality = btn.getAttribute('data-apply-mod');
        switchTab('calc');
        renderAll();
        showToast('Casillero aplicado');
      });
    });
  }

  function renderSavedView() {
    const badge = document.getElementById('savedCountBadge');
    if (badge) {
      badge.textContent = state.history.length;
      badge.classList.toggle('show', state.history.length > 0);
    }

    const listEl = document.getElementById('savedItemsList');
    const consBox = document.getElementById('consolidatorCard');
    if (!listEl) return;

    if (state.history.length === 0) {
      consBox.classList.remove('show');
      listEl.innerHTML = `
        <div class="card" style="text-align:center;padding:24px 14px;color:var(--text-secondary);font-size:0.79rem;">
          Guarda paquetes desde <strong>Calcular</strong> para compararlos o simular un envío consolidado.
        </div>
      `;
      return;
    }

    const selected = state.history.filter(item => state.selectedHistoryIds.includes(item.id));
    if (selected.length >= 2) {
      const sumStore = selected.reduce((acc, i) => acc + (Number(i.storeTotalUsd) || 0), 0);
      const sumWeightLb = selected.reduce((acc, i) => acc + (Number(i.weightLb) || 0), 0);
      const sumSeparateFreight = selected.reduce((acc, i) => acc + (Number(i.freightUsd) || 0), 0);
      const cq = computeQuote(state.courier, state.modality, {
        storePriceUsd: sumStore,
        usTaxPct: 0,
        extraFeeUsd: 0,
        weightLb: sumWeightLb,
        dimLIn: 0, dimWIn: 0, dimHIn: 0
      });
      const savedUsd = Math.max(0, sumSeparateFreight - cq.freightUsd);
      consBox.classList.add('show');
      consBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;font-weight:700;color:var(--emerald);">
          <span>CONSOLIDADO (${selected.length} PAQUETES)</span>
          <span style="font-family:var(--font-mono);">${fmtNum(sumWeightLb, 2)} lb</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:1.22rem;font-weight:800;">
          Total juntos: ${fmtUsd(cq.grandTotalUsd)}
        </div>
        <div style="font-size:0.74rem;color:var(--text-secondary);">
          Un solo flete de <strong>${fmtUsd(cq.freightUsd)}</strong> en lugar de ${fmtUsd(sumSeparateFreight)}.
          ${savedUsd > 0 ? ` <strong style="color:var(--emerald);">Ahorras ${fmtUsd(savedUsd)}</strong>` : ''}
        </div>
      `;
    } else {
      consBox.classList.remove('show');
    }

    listEl.innerHTML = state.history.map(item => {
      const checked = state.selectedHistoryIds.includes(item.id) ? 'checked' : '';
      return `
        <div class="saved-item">
          <input type="checkbox" class="check-box" data-check-id="${item.id}" ${checked} aria-label="Seleccionar">
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(item.title || 'Paquete')}
            </div>
            <div style="font-size:0.7rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(item.courierName)} · ${fmtNum(item.weightLb, 2)} lb
            </div>
          </div>
          <div style="text-align:right;font-family:var(--font-mono);">
            <div style="font-weight:800;font-size:0.88rem;">${fmtUsd(item.grandTotalUsd)}</div>
            <div style="font-size:0.66rem;color:var(--text-muted);">Flete ${fmtUsd(item.freightUsd)}</div>
          </div>
          <button type="button" class="icon-btn" style="width:32px;height:32px;" data-del-id="${item.id}" aria-label="Eliminar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14"/></svg>
          </button>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-check-id]').forEach(chk => {
      chk.addEventListener('change', () => {
        const id = chk.getAttribute('data-check-id');
        if (chk.checked) {
          if (!state.selectedHistoryIds.includes(id)) state.selectedHistoryIds.push(id);
        } else {
          state.selectedHistoryIds = state.selectedHistoryIds.filter(x => x !== id);
        }
        renderSavedView();
      });
    });

    listEl.querySelectorAll('[data-del-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-id');
        state.history = state.history.filter(x => x.id !== id);
        state.selectedHistoryIds = state.selectedHistoryIds.filter(x => x !== id);
        saveHistory();
        renderSavedView();
        showToast('Eliminado');
      });
    });
  }

  function renderTariffsEditor() {
    document.querySelectorAll('[data-edit-courier]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-edit-courier') === state.editingCourier);
    });

    const t = state.tariffs[state.editingCourier] || state.tariffs.perla;
    const fields = {
      editAirLb: t.airRateLb,
      editAirMin: t.airMinUsd,
      editSeaCf: t.seaRateCf,
      editSeaMin: t.seaMinUsd
    };
    Object.keys(fields).forEach(id => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) el.value = fields[id];
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]
    ));
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-view').forEach(v => {
      v.classList.toggle('active', v.id === 'view-' + tabId);
    });
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.getAttribute('data-tab') === tabId);
    });
    const scroller = document.getElementById('appScroll');
    if (scroller) scroller.scrollTop = 0;
  }

  function buildShareText() {
    const q = computeQuote(state.courier, state.modality);
    return [
      `📦 *COTIZACIÓN ESCALA*`,
      `• Casillero: ${q.profile.shortName} (${state.modality === 'air' ? 'Aéreo' : 'Marítimo'})`,
      `• Peso: ${fmtNum(q.realLb, 2)} lb (${fmtNum(q.realKg, 2)} kg)`,
      `• Compra: ${fmtUsd(q.storeTotalUsd)}`,
      `• Flete: ${fmtUsd(q.freightUsd)} (${q.ruleLabel})`,
      `• *TOTAL: ${fmtUsd(q.grandTotalUsd)}* (${fmtBs(q.grandTotalBs)})`
    ].join('\n');
  }

  function renderAll() {
    renderRateStrip();
    renderCalculator();
    renderCompareView();
    renderSavedView();
    renderTariffsEditor();
  }

  function initEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
    });

    document.querySelectorAll('[data-rate-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.rateMode = btn.getAttribute('data-rate-mode');
        renderAll();
        if (state.rateMode === 'manual') {
          const inp = document.getElementById('manualRateInput');
          inp.focus();
          inp.select();
        }
      });
    });

    document.getElementById('manualRateInput').addEventListener('input', e => {
      const val = parseFloat(e.target.value);
      if (val > 0) {
        state.rates.manual = val;
        saveRates();
        renderAll();
      }
    });

    document.getElementById('btnRefreshRate').addEventListener('click', () => syncExchangeRates(true));

    document.querySelectorAll('[data-courier]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.courier = btn.getAttribute('data-courier');
        state.editingCourier = state.courier;
        renderAll();
      });
    });

    document.querySelectorAll('[data-modality]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modality = btn.getAttribute('data-modality');
        renderAll();
      });
    });

    const chipsWrap = document.getElementById('presetChips');
    chipsWrap.innerHTML = QUICK_PRESETS.map(p =>
      `<button type="button" class="chip ${p.id === state.activePreset ? 'active' : ''}" data-preset="${p.id}">${p.label}</button>`
    ).join('');

    chipsWrap.querySelectorAll('[data-preset]').forEach(chip => {
      chip.addEventListener('click', () => {
        const found = QUICK_PRESETS.find(p => p.id === chip.getAttribute('data-preset'));
        if (!found) return;
        state.activePreset = found.id;
        state.itemTitle = found.title;
        state.storePriceUsd = found.price;
        state.weightLb = found.weightLb;
        state.dimLIn = found.l;
        state.dimWIn = found.w;
        state.dimHIn = found.h;
        renderAll();
      });
    });

    document.getElementById('inputStorePrice').addEventListener('input', e => {
      state.activePreset = '';
      state.storePriceUsd = Math.max(0, parseFloat(e.target.value) || 0);
      renderAll();
    });

    document.getElementById('inputWeight').addEventListener('input', e => {
      state.activePreset = '';
      const raw = Math.max(0, parseFloat(e.target.value) || 0);
      state.weightLb = state.weightUnit === 'lb' ? raw : raw * LB_PER_KG;
      renderAll();
    });

    document.getElementById('btnWeightMinus').addEventListener('click', () => {
      state.activePreset = '';
      const stepLb = state.weightUnit === 'lb' ? 0.5 : 0.5 * LB_PER_KG;
      state.weightLb = Math.max(0.1, Number((state.weightLb - stepLb).toFixed(3)));
      renderAll();
    });

    document.getElementById('btnWeightPlus').addEventListener('click', () => {
      state.activePreset = '';
      const stepLb = state.weightUnit === 'lb' ? 0.5 : 0.5 * LB_PER_KG;
      state.weightLb = Number((state.weightLb + stepLb).toFixed(3));
      renderAll();
    });

    document.getElementById('btnWeightUnit').addEventListener('click', () => {
      state.weightUnit = state.weightUnit === 'lb' ? 'kg' : 'lb';
      renderAll();
    });

    // Accordions
    const accBtn = document.getElementById('btnDimsAccordion');
    const accBody = document.getElementById('dimsAccordionBody');
    accBtn.addEventListener('click', () => {
      const open = accBody.classList.toggle('open');
      accBtn.setAttribute('aria-expanded', String(open));
    });

    const legBtn = document.getElementById('btnLegalAccordion');
    const legBody = document.getElementById('legalAccordionBody');
    legBtn.addEventListener('click', () => {
      const open = legBody.classList.toggle('open');
      legBtn.setAttribute('aria-expanded', String(open));
    });

    ['dimL', 'dimW', 'dimH'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => {
        const factor = state.dimUnit === 'in' ? 1 : CM_PER_IN;
        state.dimLIn = (parseFloat(document.getElementById('dimL').value) || 0) / factor;
        state.dimWIn = (parseFloat(document.getElementById('dimW').value) || 0) / factor;
        state.dimHIn = (parseFloat(document.getElementById('dimH').value) || 0) / factor;
        renderAll();
      });
    });

    document.getElementById('btnDimUnit').addEventListener('click', () => {
      state.dimUnit = state.dimUnit === 'in' ? 'cm' : 'in';
      renderAll();
    });

    document.querySelectorAll('[data-box]').forEach(b => {
      b.addEventListener('click', () => {
        const parts = b.getAttribute('data-box').split('x').map(Number);
        state.dimLIn = parts[0];
        state.dimWIn = parts[1];
        state.dimHIn = parts[2];
        renderAll();
      });
    });

    document.getElementById('selectUsTax').addEventListener('change', e => {
      state.usTaxPct = parseFloat(e.target.value) || 0;
      renderAll();
    });

    document.getElementById('inputExtraFee').addEventListener('input', e => {
      state.extraFeeUsd = Math.max(0, parseFloat(e.target.value) || 0);
      renderAll();
    });

    // Share
    document.getElementById('btnShareQuote').addEventListener('click', async () => {
      const text = buildShareText();
      if (navigator.share) {
        try { await navigator.share({ title: 'Cotización ESCALA', text }); return; } catch (_) {}
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast('Copiado para WhatsApp');
      } catch (_) {
        showToast('No se pudo copiar');
      }
    });

    // Clean Save Modal
    const saveModal = document.getElementById('saveQuoteModal');
    const saveInput = document.getElementById('inputSaveName');
    document.getElementById('btnOpenSaveModal').addEventListener('click', () => {
      saveInput.value = state.itemTitle || ('Paquete ' + fmtNum(state.weightLb, 1) + ' lb');
      saveModal.classList.add('open');
      setTimeout(() => { saveInput.focus(); saveInput.select(); }, 50);
    });
    document.getElementById('btnCancelSave').addEventListener('click', () => saveModal.classList.remove('open'));
    document.getElementById('btnConfirmSave').addEventListener('click', () => {
      const q = computeQuote(state.courier, state.modality);
      const name = (saveInput.value || 'Paquete').trim();
      state.itemTitle = name;
      const entry = {
        id: 'q_' + Date.now(),
        title: name,
        courierId: state.courier,
        courierName: q.profile.shortName + ' (' + (state.modality === 'air' ? 'Aéreo' : 'Marítimo') + ')',
        weightLb: q.realLb,
        storeTotalUsd: q.storeTotalUsd,
        freightUsd: q.freightUsd,
        grandTotalUsd: q.grandTotalUsd
      };
      state.history.unshift(entry);
      if (state.history.length > 50) state.history.pop();
      if (state.selectedHistoryIds.length < 10) state.selectedHistoryIds.push(entry.id);
      saveHistory();
      saveModal.classList.remove('open');
      renderSavedView();
      showToast('Guardado en historial');
    });

    // Single-Courier Tariff Editor
    document.querySelectorAll('[data-edit-courier]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingCourier = btn.getAttribute('data-edit-courier');
        renderTariffsEditor();
      });
    });

    document.getElementById('btnSaveTariffs').addEventListener('click', () => {
      const cid = state.editingCourier;
      const def = DEFAULT_TARIFFS[cid];
      state.tariffs[cid].airRateLb = Math.max(0.1, parseFloat(document.getElementById('editAirLb').value) || def.airRateLb);
      state.tariffs[cid].airMinUsd = Math.max(0, parseFloat(document.getElementById('editAirMin').value) || def.airMinUsd);
      state.tariffs[cid].seaRateCf = Math.max(0.1, parseFloat(document.getElementById('editSeaCf').value) || def.seaRateCf);
      state.tariffs[cid].seaMinUsd = Math.max(0, parseFloat(document.getElementById('editSeaMin').value) || def.seaMinUsd);
      saveTariffs();
      renderAll();
      showToast('Tarifas de ' + state.tariffs[cid].shortName + ' guardadas');
    });

    document.getElementById('btnResetTariffs').addEventListener('click', () => {
      const cid = state.editingCourier;
      state.tariffs[cid] = JSON.parse(JSON.stringify(DEFAULT_TARIFFS[cid]));
      saveTariffs();
      renderAll();
      showToast('Tarifas de ' + state.tariffs[cid].shortName + ' restauradas');
    });

    // Reset Data Modal
    const resetModal = document.getElementById('resetDataModal');
    document.getElementById('btnOpenResetModal').addEventListener('click', () => resetModal.classList.add('open'));
    document.getElementById('btnCancelReset').addEventListener('click', () => resetModal.classList.remove('open'));
    document.getElementById('btnConfirmReset').addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEYS.RATES);
        localStorage.removeItem(STORAGE_KEYS.TARIFFS);
        localStorage.removeItem(STORAGE_KEYS.HISTORY);
      } catch (_) {}
      state.tariffs = JSON.parse(JSON.stringify(DEFAULT_TARIFFS));
      state.history = [];
      state.selectedHistoryIds = [];
      resetModal.classList.remove('open');
      renderAll();
      showToast('Datos locales eliminados');
    });

    function updateOnlineBanner() {
      const b = document.getElementById('offlineBanner');
      if (b) b.classList.toggle('active', !navigator.onLine);
    }
    window.addEventListener('online', () => { updateOnlineBanner(); syncExchangeRates(false); });
    window.addEventListener('offline', updateOnlineBanner);
    updateOnlineBanner();

    const installBtn = document.getElementById('btnInstallApp');
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      installBtn.classList.add('visible');
    });
    installBtn.addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      installBtn.classList.remove('visible');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadPersistedState();
    initEvents();
    renderAll();
    syncExchangeRates(false);

    if ('serviceWorker' in navigator) {
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js?v=2.2').catch(() => {});
    }
  });
})();
