/**
 * Calculadora AWG — API Module
 * Consumo de API REST con fallback offline a JSON local.
 */
const AWGApi = (() => {
    // Configuración
    const API_BASE = 'http://localhost:8000/api';
    const LOCAL_JSON = 'data/awg.json';

    let _cachedData = null;
    let _isOnline = navigator.onLine;

    // ── Detectar cambios de conexión ──
    window.addEventListener('online', () => {
        _isOnline = true;
        _updateConnectionUI(true);
    });

    window.addEventListener('offline', () => {
        _isOnline = false;
        _updateConnectionUI(false);
    });

    function _updateConnectionUI(online) {
        const badge = document.getElementById('connectionBadge');
        if (!badge) return;
        if (online) {
            badge.classList.remove('offline');
            badge.innerHTML = '<i class="bi bi-wifi"></i><span class="d-none d-sm-inline">Online</span>';
        } else {
            badge.classList.add('offline');
            badge.innerHTML = '<i class="bi bi-wifi-off"></i><span class="d-none d-sm-inline">Offline</span>';
        }
    }

    // ── Cargar datos desde JSON local ──
    async function _loadLocalData() {
        if (_cachedData) return _cachedData;
        try {
            const resp = await fetch(LOCAL_JSON);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            _cachedData = await resp.json();
            console.log(`[AWG API] Datos locales cargados: ${_cachedData.length} registros`);
            return _cachedData;
        } catch (err) {
            console.error('[AWG API] Error cargando datos locales:', err);
            return [];
        }
    }

    // ── Intentar API, fallback a local ──
    async function _fetchWithFallback(endpoint) {
        if (_isOnline) {
            try {
                const resp = await fetch(`${API_BASE}${endpoint}`, {
                    headers: { 'Accept': 'application/json' },
                    signal: AbortSignal.timeout(5000),
                });
                if (resp.ok) {
                    const data = await resp.json();
                    return { data, source: 'api' };
                }
            } catch (err) {
                console.warn('[AWG API] API no disponible, usando datos locales:', err.message);
            }
        }

        // Fallback a JSON local
        const localData = await _loadLocalData();
        return { data: localData, source: 'local' };
    }

    // ── Transformar datos locales al formato estructurado ──
    function _structureData(raw) {
        return {
            awg: raw.awg,
            sort_order: raw.sort_order,
            physical: {
                diameter_mm: raw.diameter_mm,
                diameter_inch: raw.diameter_inch,
                area_mm2: raw.area_mm2,
                area_kcmil: raw.area_kcmil,
            },
            electrical: {
                resistance_mohm_m: raw.resistance_mohm_m,
                resistance_mohm_ft: raw.resistance_mohm_ft,
                max_current: raw.max_current,
            },
            frequency: raw.max_frequency,
        };
    }

    // ═══ MÉTODOS PÚBLICOS ═══

    /**
     * Obtener todos los calibres AWG.
     * @returns {Promise<{data: Array, source: string}>}
     */
    async function getAllAWG() {
        const result = await _fetchWithFallback('/awg/');

        if (result.source === 'local') {
            result.data = result.data.map(_structureData);
        }

        return result;
    }

    /**
     * Obtener un calibre AWG específico.
     * @param {string} awg - Calibre (e.g. "10", "4/0")
     * @returns {Promise<{data: Object|null, source: string}>}
     */
    async function getAWG(awg) {
        // Intentar API primero
        if (_isOnline) {
            try {
                const resp = await fetch(`${API_BASE}/awg/${encodeURIComponent(awg)}/`, {
                    headers: { 'Accept': 'application/json' },
                    signal: AbortSignal.timeout(5000),
                });
                if (resp.ok) {
                    return { data: await resp.json(), source: 'api' };
                }
            } catch (err) {
                // Fallback
            }
        }

        // Buscar en datos locales
        const localData = await _loadLocalData();
        const found = localData.find(item => item.awg === awg);
        return {
            data: found ? _structureData(found) : null,
            source: 'local',
        };
    }

    /**
     * Obtener datos RAW (sin estructura) para cálculos locales.
     * @returns {Promise<Array>}
     */
    async function getRawData() {
        const data = await _loadLocalData();
        return data;
    }

    /**
     * Estado de conexión actual.
     * @returns {boolean}
     */
    function isOnline() {
        return _isOnline;
    }

    /**
     * Inicializar — precargar datos.
     */
    async function init() {
        _updateConnectionUI(_isOnline);
        await _loadLocalData();
    }

    return {
        getAllAWG,
        getAWG,
        getRawData,
        isOnline,
        init,
    };
})();
