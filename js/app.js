/* ==========================================================================
   ESCALA v2.1 — Core Application Engine (Play Store TWA & PWA Ready)
   100% Local Privacy · Offline Resilient · Editable Courier Profiles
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
      name: 'Perla Cargo (Ref.)',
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
      name: 'Zoom Casillero (Ref.)',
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
    { id: 'minipc', label: 'Mini PC · 3 lb', title: 'Mini PC Multifuncional', price: 93.57, weightLb: 3.0, l: 7, w: 7, h: 4 },
    { id: 'phone', label: 'Smartphone · 1.2 lb', title: 'Smartphone + Accesorios', price: 249.00, weightLb: 1.2, l: 8, w: 5, h: 3 },
    { id: 'laptop', label: 'Laptop · 5.5 lb', title: 'Laptop 14 pulgadas', price: 520.00, weightLb: 5.5, l: 16, w: 12, h: 4 },
    { id: 'shoes', label: 'Calzado · 2.8 lb', title: 'Par de Zapatos Deportivos', price: 68.00, weightLb: 2.8, l: 13, w: 9, h: 5 },
    { id: 'consolidated', label: 'Caja Grande · 18 lb', title: 'Compra Consolidada Hogar', price: 185.00, weightLb: 18.0, l: 18, w: 14, h: 12 }
  ];

  const state = {
    activeTab: 'calc',
    rateMode: 'bcv', // 'bcv' | 'paralelo' | 'manual'
    rates: {
      bcv: 95.50,
      paralelo: 112.00,
      manual: 95.50,
      updatedAt: null,
      isLive: false
    },
    courier: 'perla',
    modality: 'air', // 'air' | 'sea'
    itemTitle: 'Mini PC Multifuncional',
    storePriceUsd: 93.57,
    usTaxPct: 0,
    extraFeeUsd: 0,
    weightUnit: 'lb', // 'lb' | 'kg'
    weightLb: 3.00,
    dimUnit: 'in', // 'in' | 'cm'
    dimLIn: 7.0,
    dimWIn: 7.0,
    dimHIn: 4.0,
    activePreset: 'minipc',
    tariffs: JSON.parse(JSON.stringify(DEFAULT_TARIFFS)),
    history: [],
    selectedHistoryIds: [],
    deferredInstallPrompt: null
  };

  // --- Helpers ---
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
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // --- Storage Load / Save ---
  function loadPersistedState() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        applyTheme(savedTheme);
      }
      const savedRates = JSON.parse(localStorage.getItem(STORAGE_KEYS.RATES) || 'null');
      if (savedRates && savedRates.bcv > 0) {
        state.rates = Object.assign({}, state.rates, savedRates, { isLive: false });
      }
      const savedTariffs = JSON.parse(localStorage.getItem(STORAGE_KEYS.TARIFFS) || 'null');
      if (savedTariffs && savedTariffs.perla && savedTariffs.zoom) {
        state.tariffs = Object.assign({}, DEFAULT_TARIFFS, savedTariffs);
      }
      const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
      if (Array.isArray(savedHistory)) {
        state.history = savedHistory;
      }
    } catch (e) {
      console.warn('Storage read fallback', e);
    }
  }

  function saveRates() {
    try {
      localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(state.rates));
    } catch (_) {}
  }

  function saveTariffs() {
    try {
      localStorage.setItem(STORAGE_KEYS.TARIFFS, JSON.stringify(state.tariffs));
    } catch (_) {}
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
    } catch (_) {}
  }

  // --- Theme ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#F1F5F9' : '#07090E');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch (_) {}
  }

  // --- Live Exchange Rate Sync (Multi-source + Timeout + Offline Cache) ---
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
      // Fallback endpoint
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
      if (!state.rates.manual || state.rates.manual === 95.50) {
        state.rates.manual = state.rates.bcv;
      }
      saveRates();
      if (manualTrigger) showToast('Tasa sincronizada correctamente');
    } else if (manualTrigger) {
      showToast('Sin conexión: usando última tasa guardada');
    }

    if (btn) btn.classList.remove('spinning');
    renderAll();
  }

  // --- Core Shipping Calculation Engine ---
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
    let billableLb = Math.max(realLb, volLb);
    let freeExtraLb = 0;

    if (modality === 'air') {
      const rawAir = billableLb * profile.airRateLb;
      if (rawAir < profile.airMinUsd) {
        freightUsd = profile.airMinUsd;
        ruleLabel = 'Tarifa mínima aérea';
        if (profile.airRateLb > 0) {
          const maxCoveredLb = profile.airMinUsd / profile.airRateLb;
          freeExtraLb = Math.max(0, maxCoveredLb - billableLb);
        }
      } else {
        freightUsd = rawAir;
        ruleLabel = volLb > realLb ? 'Peso volumétrico' : 'Peso real (' + fmtNum(realLb, 2) + ' lb)';
      }
    } else {
      const rawSea = cubicFeet * profile.seaRateCf;
      if (rawSea < profile.seaMinUsd) {
        freightUsd = profile.seaMinUsd;
        ruleLabel = 'Tarifa mínima marítima';
      } else {
        freightUsd = rawSea;
        ruleLabel = fmtNum(cubicFeet, 2) + ' ft³ marítimo';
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

    // Optimization calculation when paying courier Bs invoice at BCV using Reference currency
    let effectiveFreightUsd = freightUsd;
    let freightSavingsUsd = 0;
    if (refRate > bcvRate && freightUsd > 0) {
      effectiveFreightUsd = freightBsBcv / refRate;
      freightSavingsUsd = Math.max(0, freightUsd - effectiveFreightUsd);
    }
    const effectiveGrandTotalUsd = storeTotalUsd + effectiveFreightUsd;

    return {
      profile,
      modality,
      storeUsd,
      taxUsd,
      extraUsd,
      storeTotalUsd,
      realLb,
      realKg: realLb / LB_PER_KG,
      volLb,
      cubicFeet,
      billableLb,
      freeExtraLb,
      freightUsd,
      ruleLabel,
      grandTotalUsd,
      grandTotalBs,
      freightBsBcv,
      effectiveFreightUsd,
      freightSavingsUsd,
      effectiveGrandTotalUsd,
      eta: modality === 'air' ? profile.airEta : profile.seaEta
    };
  }

  // --- Isometric SVG Wireframe Updater ---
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

    const cx = 55;
    const cy = 54;
    const cos30 = 0.866;
    const sin30 = 0.5;

    function pt(x, y, z) {
      const px = cx + (x - y) * cos30;
      const py = cy + (x + y) * sin30 - z;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    }

    const topPts = [pt(0, 0, nh), pt(nl, 0, nh), pt(nl, nw, nh), pt(0, nw, nh)].join(' ');
    const leftPts = [pt(0, nw, nh), pt(nl, nw, nh), pt(nl, nw, 0), pt(0, nw, 0)].join(' ');
    const rightPts = [pt(nl, nw, nh), pt(nl, 0, nh), pt(nl, 0, 0), pt(nl, nw, 0)].join(' ');
    const tapePts = [
      pt(nl * 0.42, 0, nh),
      pt(nl * 0.58, 0, nh),
      pt(nl * 0.58, nw, nh),
      pt(nl * 0.42, nw, nh)
    ].join(' ');

    svg.innerHTML = `
      <polygon points="${leftPts}" fill="rgba(148,163,184,0.18)" stroke="currentColor" stroke-width="1.4" />
      <polygon points="${rightPts}" fill="rgba(148,163,184,0.09)" stroke="currentColor" stroke-width="1.4" />
      <polygon points="${topPts}" fill="rgba(255,90,31,0.22)" stroke="#FF5A1F" stroke-width="1.5" />
      <polygon points="${tapePts}" fill="#FF5A1F" opacity="0.85" />
    `;
  }

  // --- Render Functions ---
  function renderRateStrip() {
    document.querySelectorAll('[data-rate-mode]').forEach(btn => {
      const mode = btn.getAttribute('data-rate-mode');
      btn.classList.toggle('active', mode === state.rateMode);
    });

    document.getElementById('segBcvVal').textContent = 'Bs. ' + fmtNum(state.rates.bcv, 2);
    document.getElementById('segParVal').textContent = 'Bs. ' + fmtNum(state.rates.paralelo, 2);

    const rateInput = document.getElementById('activeRateInput');
    if (document.activeElement !== rateInput) {
      rateInput.value = fmtNum(getActiveRate(), 2);
    }

    const dot = document.getElementById('rateStatusDot');
    const txt = document.getElementById('rateStatusText');
    if (state.rates.isLive) {
      dot.className = 'status-dot';
      txt.textContent = 'BCV sincronizado · Brecha ref: +' +
        fmtNum(Math.max(0, ((state.rates.paralelo - state.rates.bcv) / state.rates.bcv) * 100), 1) + '%';
    } else {
      dot.className = 'status-dot cached';
      txt.textContent = 'Modo local / caché · Editable manualmente';
    }
  }

  function renderCalculator() {
    // Courier & Modality buttons
    document.querySelectorAll('[data-courier]').forEach(b => {
      const id = b.getAttribute('data-courier');
      b.classList.toggle('active', id === state.courier);
      const sub = b.querySelector('.seg-sub');
      if (sub && state.tariffs[id]) {
        sub.textContent = state.modality === 'air'
          ? '$' + fmtNum(state.tariffs[id].airRateLb, 2) + '/lb'
          : '$' + fmtNum(state.tariffs[id].seaRateCf, 0) + '/ft³';
      }
    });

    document.querySelectorAll('[data-modality]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-modality') === state.modality);
    });

    // Presets
    document.querySelectorAll('[data-preset]').forEach(c => {
      c.classList.toggle('active', c.getAttribute('data-preset') === state.activePreset);
    });

    // Inputs
    const priceEl = document.getElementById('inputStorePrice');
    if (document.activeElement !== priceEl) priceEl.value = state.storePriceUsd;

    const titleEl = document.getElementById('inputItemTitle');
    if (document.activeElement !== titleEl) titleEl.value = state.itemTitle;

    const weightEl = document.getElementById('inputWeight');
    if (document.activeElement !== weightEl) {
      const dispW = state.weightUnit === 'lb' ? state.weightLb : (state.weightLb / LB_PER_KG);
      weightEl.value = Number(dispW.toFixed(2));
    }
    document.getElementById('btnWeightUnit').textContent = state.weightUnit.toUpperCase();
    const eqText = state.weightUnit === 'lb'
      ? fmtNum(state.weightLb / LB_PER_KG, 2) + ' kg'
      : fmtNum(state.weightLb, 2) + ' lb';
    document.getElementById('weightEquivLabel').textContent = 'Equivale a ' + eqText;

    // Dimensions
    const factor = state.dimUnit === 'in' ? 1 : CM_PER_IN;
    const elL = document.getElementById('dimL');
    const elW = document.getElementById('dimW');
    const elH = document.getElementById('dimH');
    if (document.activeElement !== elL) elL.value = Number((state.dimLIn * factor).toFixed(1));
    if (document.activeElement !== elW) elW.value = Number((state.dimWIn * factor).toFixed(1));
    if (document.activeElement !== elH) elH.value = Number((state.dimHIn * factor).toFixed(1));
    document.getElementById('btnDimUnit').textContent = state.dimUnit === 'in' ? 'PULG (in)' : 'CM';

    renderIsometricSvg();

    const q = computeQuote(state.courier, state.modality);

    document.getElementById('isoVolLb').textContent = fmtNum(q.volLb, 2) + ' lb';
    document.getElementById('isoCubicFt').textContent = fmtNum(q.cubicFeet, 2) + ' ft³';

    // Smart Minimum Capacity Banner
    const insightEl = document.getElementById('minCapacityBanner');
    const insightTxt = document.getElementById('minCapacityText');
    if (state.modality === 'air' && q.freeExtraLb >= 0.25) {
      insightEl.style.display = 'flex';
      insightTxt.innerHTML = `<strong>Capacidad disponible en tu tarifa mínima:</strong> puedes agregar hasta <strong>+${fmtNum(q.freeExtraLb, 2)} lb (${fmtNum(q.freeExtraLb / LB_PER_KG, 2)} kg)</strong> adicionales pagando el mismo flete de ${fmtUsd(q.freightUsd)}.`;
    } else {
      insightEl.style.display = 'none';
    }

    // Hero Results
    document.getElementById('heroCourierLabel').textContent =
      q.profile.shortName.toUpperCase() + ' · ' + (state.modality === 'air' ? 'AÉREO' : 'MARÍTIMO');
    document.getElementById('heroRulePill').textContent = q.ruleLabel;
    document.getElementById('heroTotalUsd').textContent = fmtUsd(q.grandTotalUsd);
    document.getElementById('heroTotalBs').textContent = fmtBs(q.grandTotalBs) +
      ' (' + (state.rateMode === 'bcv' ? 'BCV' : state.rateMode === 'paralelo' ? 'Ref.' : 'Manual') + ')';

    document.getElementById('bkStore').textContent = fmtUsd(q.storeTotalUsd);
    document.getElementById('bkFreight').textContent = fmtUsd(q.freightUsd);
    document.getElementById('bkFreightBsBcv').textContent = fmtBs(q.freightBsBcv);
    document.getElementById('bkEta').textContent = q.eta;

    const optBox = document.getElementById('optArbitrageBox');
    if (q.freightSavingsUsd >= 0.35) {
      optBox.style.display = 'flex';
      document.getElementById('optEffectiveText').innerHTML =
        `Pagando el flete en Bs. a tasa BCV (${fmtBs(q.freightBsBcv)}), el envío equivale a <span class="opt-highlight">${fmtUsd(q.effectiveFreightUsd)}</span> a tasa de referencia (ahorro estimado de <span class="opt-highlight">${fmtUsd(q.freightSavingsUsd)}</span> · Total efectivo: <span class="opt-highlight">${fmtUsd(q.effectiveGrandTotalUsd)}</span>).`;
    } else {
      optBox.style.display = 'none';
    }
  }

  function renderCompareView() {
    const container = document.getElementById('compareList');
    if (!container) return;

    const scenarios = [
      computeQuote('perla', 'air'),
      computeQuote('zoom', 'air'),
      computeQuote('perla', 'sea'),
      computeQuote('zoom', 'sea'),
      computeQuote('custom', state.modality)
    ];

    scenarios.sort((a, b) => a.grandTotalUsd - b.grandTotalUsd);
    const bestPrice = scenarios[0].grandTotalUsd;

    container.innerHTML = scenarios.map((sc, idx) => {
      const isWinner = idx === 0;
      const diff = sc.grandTotalUsd - bestPrice;
      const modName = sc.modality === 'air' ? 'Aéreo Express' : 'Marítimo Consolidado';
      return `
        <div class="compare-card ${isWinner ? 'winner' : ''}">
          ${isWinner ? '<span class="winner-tag">Opción más económica</span>' : ''}
          <div class="compare-head">
            <div>
              <div style="font-weight:700;font-size:0.96rem;">${sc.profile.name}</div>
              <div style="font-size:0.76rem;color:var(--text-secondary);">${modName} · ${sc.eta}</div>
            </div>
            <div style="text-align:right;">
              <div class="compare-price">${fmtUsd(sc.grandTotalUsd)}</div>
              <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--accent);">${fmtBs(sc.grandTotalBs)}</div>
            </div>
          </div>
          <div class="breakdown-list" style="padding:8px 10px;">
            <div class="breakdown-row">
              <span>Flete (${sc.ruleLabel})</span>
              <strong>${fmtUsd(sc.freightUsd)}</strong>
            </div>
            <div class="breakdown-row">
              <span>Diferencia vs. mejor opción</span>
              <strong>${isWinner ? 'Mejor tarifa' : '+' + fmtUsd(diff)}</strong>
            </div>
          </div>
          <button type="button" class="btn-secondary" style="min-height:42px;width:100%;"
            data-apply-courier="${sc.profile.id}" data-apply-mod="${sc.modality}">
            Seleccionar en Calculadora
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
        showToast('Casillero aplicado en calculadora');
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
      consBox.style.display = 'none';
      listEl.innerHTML = `
        <div class="card" style="text-align:center;padding:28px 16px;color:var(--text-secondary);">
          <div style="font-weight:700;color:var(--text-primary);margin-bottom:4px;">Sin cotizaciones guardadas</div>
          <div style="font-size:0.8rem;">Guarda paquetes desde la pestaña Calcular para compararlos o simular un solo envío consolidado.</div>
        </div>
      `;
      return;
    }

    // Consolidator calculation for selected items
    const selected = state.history.filter(item => state.selectedHistoryIds.includes(item.id));
    if (selected.length >= 2) {
      const sumStore = selected.reduce((acc, i) => acc + (Number(i.storeTotalUsd) || 0), 0);
      const sumWeightLb = selected.reduce((acc, i) => acc + (Number(i.weightLb) || 0), 0);
      const sumSeparateFreight = selected.reduce((acc, i) => acc + (Number(i.freightUsd) || 0), 0);
      const consolidatedQuote = computeQuote(state.courier, state.modality, {
        storePriceUsd: sumStore,
        usTaxPct: 0,
        extraFeeUsd: 0,
        weightLb: sumWeightLb,
        dimLIn: 0,
        dimWIn: 0,
        dimHIn: 0
      });
      const savedByConsolidating = Math.max(0, sumSeparateFreight - consolidatedQuote.freightUsd);
      consBox.style.display = 'flex';
      consBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--emerald);">
            Simulación Consolidado (${selected.length} paquetes)
          </span>
          <span class="card-badge">${fmtNum(sumWeightLb, 2)} lb totales</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:1.35rem;font-weight:800;">
          Total juntos: ${fmtUsd(consolidatedQuote.grandTotalUsd)}
        </div>
        <div style="font-size:0.78rem;color:var(--text-secondary);">
          Flete consolidado en ${consolidatedQuote.profile.shortName}: <strong>${fmtUsd(consolidatedQuote.freightUsd)}</strong>
          (por separado pagarías <strong>${fmtUsd(sumSeparateFreight)}</strong>).
          ${savedByConsolidating > 0 ? `<br><span style="color:var(--emerald);font-weight:700;">Ahorro por consolidar: ${fmtUsd(savedByConsolidating)}</span>` : ''}
        </div>
      `;
    } else {
      consBox.style.display = 'none';
    }

    listEl.innerHTML = state.history.map(item => {
      const checked = state.selectedHistoryIds.includes(item.id) ? 'checked' : '';
      return `
        <div class="saved-item">
          <div class="saved-left">
            <input type="checkbox" class="check-box" data-check-id="${item.id}" ${checked} aria-label="Incluir en consolidado">
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(item.title || 'Paquete')}
              </div>
              <div style="font-size:0.73rem;color:var(--text-secondary);">
                ${escapeHtml(item.courierName)} · ${fmtNum(item.weightLb, 2)} lb · Flete ${fmtUsd(item.freightUsd)}
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            <div style="text-align:right;font-family:var(--font-mono);">
              <div style="font-weight:800;font-size:0.92rem;">${fmtUsd(item.grandTotalUsd)}</div>
              <div style="font-size:0.68rem;color:var(--text-muted);">Tienda ${fmtUsd(item.storeTotalUsd)}</div>
            </div>
            <button type="button" class="icon-btn" style="width:36px;height:36px;" data-del-id="${item.id}" aria-label="Eliminar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14"/></svg>
            </button>
          </div>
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
        showToast('Cotización eliminada');
      });
    });
  }

  function renderTariffsInputs() {
    ['perla', 'zoom', 'custom'].forEach(cid => {
      const t = state.tariffs[cid];
      if (!t) return;
      const map = {
        airRateLb: document.getElementById(`t_${cid}_airLb`),
        airMinUsd: document.getElementById(`t_${cid}_airMin`),
        seaRateCf: document.getElementById(`t_${cid}_seaCf`),
        seaMinUsd: document.getElementById(`t_${cid}_seaMin`)
      };
      Object.keys(map).forEach(k => {
        if (map[k] && document.activeElement !== map[k]) {
          map[k].value = t[k];
        }
      });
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function buildShareText() {
    const q = computeQuote(state.courier, state.modality);
    const lines = [
      `📦 *COTIZACIÓN ESCALA VE*`,
      `Artículo: ${state.itemTitle || 'Importación Personal'}`,
      `Casillero: ${q.profile.name} (${state.modality === 'air' ? 'Aéreo' : 'Marítimo'})`,
      `Peso: ${fmtNum(q.realLb, 2)} lb (${fmtNum(q.realKg, 2)} kg) · Regla: ${q.ruleLabel}`,
      `────────────────────`,
      `• Compra tienda: ${fmtUsd(q.storeTotalUsd)}`,
      `• Flete estimado: ${fmtUsd(q.freightUsd)} (${fmtBs(q.freightBsBcv)} a BCV)`,
      `• *TOTAL ESTIMADO: ${fmtUsd(q.grandTotalUsd)}* (${fmtBs(q.grandTotalBs)})`
    ];
    if (q.freightSavingsUsd >= 0.35) {
      lines.push(`• Costo efectivo pagando flete en Bs. BCV: *${fmtUsd(q.effectiveGrandTotalUsd)}*`);
    }
    return lines.join('\n');
  }

  function renderAll() {
    renderRateStrip();
    renderCalculator();
    renderCompareView();
    renderSavedView();
    renderTariffsInputs();
  }

  // --- Event Bindings ---
  function initEvents() {
    // Bottom Navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    // Theme Switcher
    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next);
      showToast(next === 'light' ? 'Tema Titanium Daylight activado' : 'Tema Obsidian OLED activado');
    });

    // Rate Mode Selector
    document.querySelectorAll('[data-rate-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.rateMode = btn.getAttribute('data-rate-mode');
        renderAll();
        if (state.rateMode === 'manual') {
          const inp = document.getElementById('activeRateInput');
          inp.focus();
          inp.select();
        }
      });
    });

    document.getElementById('activeRateInput').addEventListener('input', e => {
      const val = parseFloat(e.target.value);
      if (val > 0) {
        state.rateMode = 'manual';
        state.rates.manual = val;
        saveRates();
        renderAll();
      }
    });

    document.getElementById('btnRefreshRate').addEventListener('click', () => syncExchangeRates(true));

    // Courier & Modality
    document.querySelectorAll('[data-courier]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.courier = btn.getAttribute('data-courier');
        renderAll();
      });
    });

    document.querySelectorAll('[data-modality]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modality = btn.getAttribute('data-modality');
        renderAll();
      });
    });

    // Quick Presets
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

    // Store Price & Title
    document.getElementById('inputStorePrice').addEventListener('input', e => {
      state.activePreset = '';
      state.storePriceUsd = Math.max(0, parseFloat(e.target.value) || 0);
      renderAll();
    });

    document.getElementById('inputItemTitle').addEventListener('input', e => {
      state.itemTitle = e.target.value;
    });

    // Weight Stepper & Unit Toggle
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

    // Dimensions Accordion
    const accBtn = document.getElementById('btnDimsAccordion');
    const accBody = document.getElementById('dimsAccordionBody');
    accBtn.addEventListener('click', () => {
      const open = accBody.classList.toggle('open');
      accBtn.setAttribute('aria-expanded', String(open));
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

    // Box Quick Sizes
    document.querySelectorAll('[data-box]').forEach(b => {
      b.addEventListener('click', () => {
        const parts = b.getAttribute('data-box').split('x').map(Number);
        state.dimLIn = parts[0];
        state.dimWIn = parts[1];
        state.dimHIn = parts[2];
        renderAll();
      });
    });

    // US Sales Tax & Extra Fee
    document.getElementById('selectUsTax').addEventListener('change', e => {
      state.usTaxPct = parseFloat(e.target.value) || 0;
      renderAll();
    });

    document.getElementById('inputExtraFee').addEventListener('input', e => {
      state.extraFeeUsd = Math.max(0, parseFloat(e.target.value) || 0);
      renderAll();
    });

    // Share / Copy Quote
    document.getElementById('btnShareQuote').addEventListener('click', async () => {
      const text = buildShareText();
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Cotización ESCALA', text });
          return;
        } catch (_) {}
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast('Resumen copiado para WhatsApp');
      } catch (_) {
        showToast('No se pudo copiar automáticamente');
      }
    });

    // Save Quote to History
    document.getElementById('btnSaveQuote').addEventListener('click', () => {
      const q = computeQuote(state.courier, state.modality);
      const entry = {
        id: 'q_' + Date.now(),
        title: (state.itemTitle || 'Paquete sin nombre').trim(),
        courierId: state.courier,
        courierName: q.profile.shortName + ' (' + (state.modality === 'air' ? 'Aéreo' : 'Marítimo') + ')',
        weightLb: q.realLb,
        storeTotalUsd: q.storeTotalUsd,
        freightUsd: q.freightUsd,
        grandTotalUsd: q.grandTotalUsd,
        createdAt: new Date().toISOString()
      };
      state.history.unshift(entry);
      if (state.history.length > 50) state.history.pop();
      if (state.selectedHistoryIds.length < 10) {
        state.selectedHistoryIds.push(entry.id);
      }
      saveHistory();
      renderSavedView();
      showToast('Guardado en tu historial');
    });

    // Save Edited Tariffs
    document.getElementById('btnSaveTariffs').addEventListener('click', () => {
      ['perla', 'zoom', 'custom'].forEach(cid => {
        state.tariffs[cid].airRateLb = Math.max(0.1, parseFloat(document.getElementById(`t_${cid}_airLb`).value) || DEFAULT_TARIFFS[cid].airRateLb);
        state.tariffs[cid].airMinUsd = Math.max(0, parseFloat(document.getElementById(`t_${cid}_airMin`).value) || DEFAULT_TARIFFS[cid].airMinUsd);
        state.tariffs[cid].seaRateCf = Math.max(0.1, parseFloat(document.getElementById(`t_${cid}_seaCf`).value) || DEFAULT_TARIFFS[cid].seaRateCf);
        state.tariffs[cid].seaMinUsd = Math.max(0, parseFloat(document.getElementById(`t_${cid}_seaMin`).value) || DEFAULT_TARIFFS[cid].seaMinUsd);
      });
      saveTariffs();
      renderAll();
      showToast('Tarifas personalizadas guardadas');
    });

    document.getElementById('btnResetTariffs').addEventListener('click', () => {
      state.tariffs = JSON.parse(JSON.stringify(DEFAULT_TARIFFS));
      saveTariffs();
      renderAll();
      showToast('Tarifas de referencia restauradas');
    });

    // User Data Deletion Modal (Play Store Data Policy Compliance)
    const resetModal = document.getElementById('resetDataModal');
    document.getElementById('btnOpenResetModal').addEventListener('click', () => {
      resetModal.classList.add('open');
    });
    document.getElementById('btnCancelReset').addEventListener('click', () => {
      resetModal.classList.remove('open');
    });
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
      showToast('Todos los datos locales fueron eliminados');
    });

    // Offline / Online Listener
    function updateOnlineBanner() {
      const b = document.getElementById('offlineBanner');
      if (b) b.classList.toggle('active', !navigator.onLine);
    }
    window.addEventListener('online', () => {
      updateOnlineBanner();
      syncExchangeRates(false);
    });
    window.addEventListener('offline', updateOnlineBanner);
    updateOnlineBanner();

    // PWA Install Prompt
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

  // --- Boot ---
  document.addEventListener('DOMContentLoaded', () => {
    loadPersistedState();
    initEvents();
    renderAll();
    syncExchangeRates(false);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
