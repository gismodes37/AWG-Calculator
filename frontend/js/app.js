/**
 * Calculadora AWG — App Module (Principal)
 * Orquesta la inicialización, slider/dropdown sync, modo técnico,
 * sistema métrico/imperial, y la visualización de datos.
 */
document.addEventListener('DOMContentLoaded', async () => {
    // ═══ ESTADO GLOBAL ═══
    let awgData = [];          // Datos AWG RAW (desde api.js)
    let structuredData = [];   // Datos formateados
    let currentIndex = 13;     // Índice actual (AWG 10 por defecto)
    let isMetric = true;
    let isTechnical = false;

    // ═══ INICIALIZACIÓN ═══
    await AWGApi.init();

    // Cargar datos
    const rawResult = await AWGApi.getAllAWG();
    structuredData = rawResult.data;

    // También cargar datos RAW para cálculos
    awgData = await AWGApi.getRawData();

    if (structuredData.length === 0) {
        console.error('[APP] No se pudieron cargar datos AWG');
        return;
    }

    // Inicializar componentes
    _initDropdowns();
    _initSlider();
    _initSwitches();
    _initMmSearch();
    _updateDisplay(currentIndex);

    // Inicializar módulos
    VoltageDropCalculator.init(() => awgData);
    CableSelector.init(() => awgData);

    console.log(`[APP] Inicializado con ${structuredData.length} calibres AWG (fuente: ${rawResult.source})`);

    // ═══════════════════════════════════════════
    // MODO TOGGLE: AWG Slider ↔ mm² Search
    // ═══════════════════════════════════════════
    function _initMmSearch() {
        const btnAwg = document.getElementById('btnModeAwg');
        const btnMm = document.getElementById('btnModeMm');
        const sliderPanel = document.getElementById('awgSliderPanel');
        const mmPanel = document.getElementById('mmSearchPanel');
        const btnSearch = document.getElementById('btnSearchMm');

        if (!btnAwg || !btnMm) return;

        // Toggle entre modos
        btnAwg.addEventListener('click', () => {
            btnAwg.classList.add('active');
            btnMm.classList.remove('active');
            sliderPanel.classList.remove('hidden');
            mmPanel.classList.remove('active');
        });

        btnMm.addEventListener('click', () => {
            btnMm.classList.add('active');
            btnAwg.classList.remove('active');
            sliderPanel.classList.add('hidden');
            mmPanel.classList.add('active');
        });

        // Búsqueda por mm
        if (btnSearch) {
            btnSearch.addEventListener('click', _searchByMm);
        }

        // También buscar al presionar Enter en los inputs
        const mmDiam = document.getElementById('mmDiameter');
        const mmArea = document.getElementById('mmArea');

        [mmDiam, mmArea].forEach(input => {
            if (!input) return;
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') _searchByMm();
            });
        });
    }

    function _searchByMm() {
        const diamInput = parseFloat(document.getElementById('mmDiameter').value);
        const areaInput = parseFloat(document.getElementById('mmArea').value);

        if (!diamInput && !areaInput) {
            // Ocultar resultado
            document.getElementById('mmResult').style.display = 'none';
            return;
        }

        let bestIndex = -1;
        let bestDiff = Infinity;
        let searchMode = '';

        if (diamInput > 0) {
            // Buscar por diámetro
            searchMode = 'diameter';
            structuredData.forEach((item, idx) => {
                const diff = Math.abs(item.physical.diameter_mm - diamInput);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestIndex = idx;
                }
            });
        } else if (areaInput > 0) {
            // Buscar por área mm²
            searchMode = 'area';
            structuredData.forEach((item, idx) => {
                const diff = Math.abs(item.physical.area_mm2 - areaInput);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestIndex = idx;
                }
            });
        }

        if (bestIndex < 0) return;

        const match = structuredData[bestIndex];
        const phys = match.physical;

        // Determinar precisión de la coincidencia
        let precision, isExact;
        if (searchMode === 'diameter') {
            precision = (bestDiff / diamInput) * 100;
        } else {
            precision = (bestDiff / areaInput) * 100;
        }
        isExact = precision < 1; // menos de 1% de diferencia

        // Mostrar resultado
        const resultEl = document.getElementById('mmResult');
        resultEl.style.display = '';
        resultEl.style.animation = 'none';
        resultEl.offsetHeight; // reflow
        resultEl.style.animation = 'fadeInUp 0.3s ease both';

        document.getElementById('mmResultAwg').textContent = `AWG ${match.awg}`;
        document.getElementById('mmResultDiameter').textContent = `${phys.diameter_mm} mm`;
        document.getElementById('mmResultArea').textContent = `${phys.area_mm2} mm²`;

        const matchEl = document.getElementById('mmResultMatch');
        if (isExact) {
            matchEl.innerHTML = `<span class="mm-exact-badge exact"><i class="bi bi-check-circle-fill"></i> Exacta</span>`;
        } else {
            matchEl.innerHTML = `<span class="mm-exact-badge approx"><i class="bi bi-info-circle-fill"></i> Aproximada (${precision.toFixed(1)}%)</span>`;
        }

        // Actualizar selección global al cable encontrado
        currentIndex = bestIndex;
        _syncSlider(bestIndex);
        _syncDropdown(bestIndex);
        _updateDisplay(bestIndex);
    }

    // ═══════════════════════════════════════════
    // DROPDOWNS
    // ═══════════════════════════════════════════
    function _initDropdowns() {
        const selects = [
            document.getElementById('awgDropdown'),
            document.getElementById('vdAwg'),
        ];

        selects.forEach(select => {
            if (!select) return;
            select.innerHTML = '';
            structuredData.forEach((item, idx) => {
                const opt = document.createElement('option');
                opt.value = item.awg;
                opt.textContent = `AWG ${item.awg}`;
                opt.dataset.index = idx;
                if (idx === currentIndex) opt.selected = true;
                select.appendChild(opt);
            });
        });

        // Evento para dropdown principal
        const mainDropdown = document.getElementById('awgDropdown');
        if (mainDropdown) {
            mainDropdown.addEventListener('change', (e) => {
                const idx = parseInt(e.target.selectedOptions[0].dataset.index);
                currentIndex = idx;
                _syncSlider(idx);
                _updateDisplay(idx);
            });
        }
    }

    // ═══════════════════════════════════════════
    // SLIDER
    // ═══════════════════════════════════════════
    function _initSlider() {
        const slider = document.getElementById('awgSlider');
        if (!slider) return;

        slider.max = structuredData.length - 1;
        slider.value = currentIndex;

        slider.addEventListener('input', (e) => {
            const idx = parseInt(e.target.value);
            currentIndex = idx;
            _syncDropdown(idx);
            _updateDisplay(idx);
        });
    }

    function _syncSlider(index) {
        const slider = document.getElementById('awgSlider');
        if (slider) slider.value = index;
    }

    function _syncDropdown(index) {
        const dropdown = document.getElementById('awgDropdown');
        if (dropdown) dropdown.selectedIndex = index;
    }

    // ═══════════════════════════════════════════
    // SWITCHES (Métrico / Técnico)
    // ═══════════════════════════════════════════
    function _initSwitches() {
        // Métrico toggle — desktop y mobile sincronizados
        const metricDesktop = document.getElementById('switchMetric');
        const metricMobile = document.getElementById('switchMetricMobile');

        [metricDesktop, metricMobile].forEach(sw => {
            if (!sw) return;
            sw.addEventListener('change', (e) => {
                isMetric = e.target.checked;
                // Sincronizar el otro switch
                if (metricDesktop) metricDesktop.checked = isMetric;
                if (metricMobile) metricMobile.checked = isMetric;
                _updateDisplay(currentIndex);
            });
        });

        // Técnico toggle — desktop y mobile sincronizados
        const techDesktop = document.getElementById('switchTechnical');
        const techMobile = document.getElementById('switchTechnicalMobile');

        [techDesktop, techMobile].forEach(sw => {
            if (!sw) return;
            sw.addEventListener('change', (e) => {
                isTechnical = e.target.checked;
                // Sincronizar
                if (techDesktop) techDesktop.checked = isTechnical;
                if (techMobile) techMobile.checked = isTechnical;
                _toggleTechnicalMode(isTechnical);
            });
        });
    }

    function _toggleTechnicalMode(enabled) {
        const fields = document.querySelectorAll('.technical-field');
        fields.forEach(f => {
            f.style.display = enabled ? '' : 'none';
        });

        // Llenar tabla completa si modo técnico
        if (enabled) {
            _fillFullTable();
        }
    }

    // ═══════════════════════════════════════════
    // ACTUALIZAR VISUALIZACIÓN
    // ═══════════════════════════════════════════
    function _updateDisplay(index) {
        const item = structuredData[index];
        if (!item) return;

        const phys = item.physical;
        const elec = item.electrical;

        // ── Stats bar ──
        document.getElementById('statCalibre').textContent = item.awg;
        document.getElementById('statDiameter').textContent = isMetric
            ? `${phys.diameter_mm} mm`
            : `${phys.diameter_inch} in`;
        document.getElementById('statCurrent').textContent =
            elec.max_current > 0 ? `${elec.max_current} A` : '—';
        document.getElementById('statResistance').textContent = isMetric
            ? elec.resistance_mohm_m.toFixed(elec.resistance_mohm_m < 1 ? 4 : 2)
            : elec.resistance_mohm_ft.toFixed(elec.resistance_mohm_ft < 1 ? 4 : 2);

        // Actualizar label de resistencia
        const statResLabel = document.querySelector('#statResistance')
            ?.closest('.stat-info')?.querySelector('.stat-label');
        if (statResLabel) {
            statResLabel.textContent = isMetric ? 'mΩ/m' : 'mΩ/ft';
        }

        // ── Card: Propiedades Físicas ──
        document.getElementById('infoDiameter').textContent = isMetric
            ? `${phys.diameter_mm} mm`
            : `${phys.diameter_inch} in`;
        document.getElementById('infoDiameterInch').textContent = `${phys.diameter_inch} in`;
        document.getElementById('infoArea').textContent = isMetric
            ? `${phys.area_mm2} mm²`
            : `${phys.area_kcmil} kcmil`;
        document.getElementById('infoAreaKcmil').textContent = `${phys.area_kcmil} kcmil`;

        // Cable visual — escalar círculo proporcionalmente
        _updateCableVisual(phys.diameter_mm);

        // ── Card: Propiedades Eléctricas ──
        document.getElementById('infoResistance').textContent = isMetric
            ? `${elec.resistance_mohm_m} mΩ/m`
            : `${elec.resistance_mohm_ft} mΩ/ft`;
        document.getElementById('infoResistanceFt').textContent = `${elec.resistance_mohm_ft} mΩ/ft`;
        document.getElementById('infoMaxCurrent').textContent =
            elec.max_current > 0 ? `${elec.max_current} A` : '—';

        // Barra de corriente
        const maxPossibleCurrent = 230; // AWG 4/0
        const pct = elec.max_current > 0
            ? (elec.max_current / maxPossibleCurrent) * 100
            : 0;
        document.getElementById('currentProgressBar').style.width = `${pct}%`;

        // ── Card: Frecuencia ──
        document.getElementById('infoFrequency').textContent = item.frequency || '—';
        _updateWaveVisual(item.frequency);
    }

    // ═══════════════════════════════════════════
    // VISUALIZACIONES
    // ═══════════════════════════════════════════
    function _updateCableVisual(diameterMm) {
        const circle = document.getElementById('cableCircle');
        const label = document.getElementById('cableScaleLabel');
        if (!circle) return;

        // Escalar: AWG 4/0 (11.684mm) → 80px, AWG 36 (0.127mm) → 6px
        const minSize = 6;
        const maxSize = 80;
        const ratio = Math.log(diameterMm + 1) / Math.log(12);
        const size = Math.max(minSize, Math.min(maxSize, ratio * maxSize));

        circle.style.width = `${size}px`;
        circle.style.height = `${size}px`;

        if (label) label.textContent = `∅ ${diameterMm} mm`;
    }

    function _updateWaveVisual(freqStr) {
        const path = document.getElementById('wavePath');
        if (!path || !freqStr) return;

        // Parsear frecuencia para determinar ondas por visual
        let freqHz = 0;
        if (freqStr.includes('kHz')) {
            freqHz = parseFloat(freqStr) * 1000;
        } else if (freqStr.includes('Hz')) {
            freqHz = parseFloat(freqStr);
        }

        // Más frecuencia = más ondas en el SVG
        const waves = Math.max(1, Math.min(15, Math.log2(freqHz / 30)));
        const width = 200;
        const height = 60;
        const midY = height / 2;
        const amplitude = 18;

        let d = `M 0 ${midY}`;
        const step = width / (waves * 2);

        for (let i = 0; i < waves * 2; i++) {
            const x = (i + 1) * step;
            const y = midY + (i % 2 === 0 ? -amplitude : amplitude);
            d += ` Q ${x - step / 2} ${y}, ${x} ${midY}`;
        }

        path.setAttribute('d', d);
    }

    // ═══════════════════════════════════════════
    // TABLA COMPLETA (Modo Técnico)
    // ═══════════════════════════════════════════
    function _fillFullTable() {
        const tbody = document.getElementById('awgTableBody');
        if (!tbody || tbody.children.length > 0) return;

        structuredData.forEach((item, idx) => {
            const tr = document.createElement('tr');
            if (idx === currentIndex) tr.classList.add('active-row');

            const phys = item.physical;
            const elec = item.electrical;

            tr.innerHTML = `
                <td><strong>${item.awg}</strong></td>
                <td>${phys.diameter_mm} mm</td>
                <td>${phys.area_mm2} mm²</td>
                <td>${elec.resistance_mohm_m} mΩ/m</td>
                <td>${elec.max_current > 0 ? elec.max_current + ' A' : '—'}</td>
                <td>${item.frequency}</td>
            `;

            tr.style.cursor = 'pointer';
            tr.addEventListener('click', () => {
                currentIndex = idx;
                _syncSlider(idx);
                _syncDropdown(idx);
                _updateDisplay(idx);

                // Highlight row
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('active-row'));
                tr.classList.add('active-row');
            });

            tbody.appendChild(tr);
        });
    }
});
