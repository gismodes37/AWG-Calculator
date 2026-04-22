/**
 * Calculadora AWG — Cable Selector Module
 * Recomienda automáticamente el calibre AWG más eficiente
 * que cumple con los criterios del usuario.
 * Soporta DC, AC Monofásico y AC Trifásico.
 */
const CableSelector = (() => {

    /**
     * Encontrar el cable AWG óptimo.
     * @param {Object} params
     * @param {number} params.voltage - Voltaje del sistema (V)
     * @param {number} params.current - Corriente (A)
     * @param {number} params.length  - Longitud del cable (m)
     * @param {number} params.maxDropPercent - % máximo de caída
     * @param {string} params.circuitType - 'dc', 'ac_mono', 'ac_tri'
     * @param {number} params.powerFactor - Factor de potencia (0-1)
     * @param {Array}  params.awgData - Array con datos AWG RAW
     * @returns {Object} Resultado con recomendación y alternativas
     */
    function recommend({ voltage, current, length, maxDropPercent, circuitType = 'dc', powerFactor = 1, awgData }) {
        // Validar inputs
        if (!voltage || !current || !length || !maxDropPercent) {
            return { error: 'Todos los campos son obligatorios.' };
        }
        if (voltage <= 0 || current <= 0 || length <= 0 || maxDropPercent <= 0) {
            return { error: 'Los valores deben ser positivos.' };
        }

        // Validar factor de potencia para AC
        if (circuitType !== 'dc' && (!powerFactor || powerFactor <= 0 || powerFactor > 1)) {
            return { error: 'El factor de potencia debe estar entre 0.01 y 1.00.' };
        }

        // Filtrar cables con capacidad de corriente > 0 y ordenar por sort_order
        const cables = awgData
            .filter(c => c.max_current > 0)
            .sort((a, b) => a.sort_order - b.sort_order);

        // Calcular caída de tensión para cada cable según tipo de circuito
        const results = cables.map(cable => {
            const vd = VoltageDropCalculator.calculateVd(
                circuitType, length, current, cable.resistance_mohm_m, powerFactor
            );
            const vdPercent = (vd / voltage) * 100;
            const meetsDropCriteria = vdPercent <= maxDropPercent;
            const meetsCurrentCriteria = current <= cable.max_current;

            return {
                awg: cable.awg,
                area_mm2: cable.area_mm2,
                max_current: cable.max_current,
                resistance_mohm_m: cable.resistance_mohm_m,
                voltage_drop: vd,
                voltage_drop_percent: vdPercent,
                meets_criteria: meetsDropCriteria && meetsCurrentCriteria,
                meets_drop: meetsDropCriteria,
                meets_current: meetsCurrentCriteria,
            };
        });

        // Encontrar el cable más delgado que cumpla ambos criterios
        // (iterar desde el más delgado = mayor sort_order)
        let recommendation = null;
        for (let i = results.length - 1; i >= 0; i--) {
            if (results[i].meets_criteria) {
                recommendation = results[i];
                break;
            }
        }

        // Alternativas: mostrar 5 cables cercanos a la recomendación
        let alternatives = [];
        if (recommendation) {
            const recIdx = results.findIndex(r => r.awg === recommendation.awg);
            const start = Math.max(0, recIdx - 2);
            const end = Math.min(results.length, recIdx + 4);
            alternatives = results.slice(start, end).filter(a => a.awg !== recommendation.awg);
        } else {
            // Mostrar los 5 más grandes
            alternatives = results.slice(0, 5);
        }

        // Determinar la etiqueta del tipo de circuito
        const circuitLabels = {
            dc: 'DC',
            ac_mono: 'AC 1Φ',
            ac_tri: 'AC 3Φ',
        };

        return {
            recommendation,
            alternatives,
            input: { voltage, current, length, maxDropPercent, circuitType },
            circuitLabel: circuitLabels[circuitType] || 'DC',
        };
    }

    /**
     * Mostrar resultados en el DOM.
     * @param {Object} result
     */
    function displayResult(result) {
        if (result.error) {
            _showNoResult(result.error);
            return;
        }

        const selPlaceholder = document.getElementById('selPlaceholder');
        const selResultCard = document.getElementById('selResultCard');
        const selNoResult = document.getElementById('selNoResult');
        const selAlternatives = document.getElementById('selAlternatives');

        // Ocultar todo primero
        selPlaceholder.style.display = 'none';
        selResultCard.style.display = 'none';
        selNoResult.style.display = 'none';
        selAlternatives.style.display = 'none';

        if (!result.recommendation) {
            selNoResult.style.display = '';
            document.getElementById('selNoResultMsg').textContent =
                'No se encontró un cable AWG que cumpla con los criterios especificados. ' +
                'Intente aumentar el % máximo de caída o reducir la longitud/corriente.';
            selNoResult.style.animation = 'fadeInUp 0.4s ease both';

            // Mostrar alterativas si hay
            if (result.alternatives.length > 0) {
                selAlternatives.style.display = '';
                _renderAlternatives(result.alternatives, result.circuitLabel);
            }
            return;
        }

        // Mostrar recomendación
        selResultCard.style.display = '';
        selResultCard.style.animation = 'fadeInUp 0.4s ease both';

        const rec = result.recommendation;
        document.getElementById('recAwgValue').textContent = rec.awg;
        document.getElementById('recArea').textContent = `${rec.area_mm2} mm²`;
        document.getElementById('recMaxCurrent').textContent = `${rec.max_current} A`;
        document.getElementById('recVoltageDrop').textContent = `${rec.voltage_drop.toFixed(4)} V`;
        document.getElementById('recDropPercent').textContent = `${rec.voltage_drop_percent.toFixed(2)}%`;

        // Mostrar alternativas
        if (result.alternatives.length > 0) {
            selAlternatives.style.display = '';
            selAlternatives.style.animation = 'fadeInUp 0.5s ease both';
            _renderAlternatives(result.alternatives, result.circuitLabel);
        }
    }

    function _renderAlternatives(alternatives, circuitLabel) {
        const tbody = document.getElementById('selAlternativesBody');
        tbody.innerHTML = '';

        alternatives.forEach(alt => {
            const tr = document.createElement('tr');
            if (alt.meets_criteria) {
                tr.classList.add('active-row');
            }

            tr.innerHTML = `
                <td><strong>AWG ${alt.awg}</strong></td>
                <td>${alt.area_mm2}</td>
                <td>${alt.voltage_drop.toFixed(4)}</td>
                <td>${alt.voltage_drop_percent.toFixed(2)}%</td>
                <td>
                    <span class="badge-status ${alt.meets_criteria ? 'badge-ok' : 'badge-fail'}">
                        ${alt.meets_criteria ? '✓ Cumple' : '✗ No cumple'}
                    </span>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    function _showNoResult(msg) {
        document.getElementById('selPlaceholder').style.display = 'none';
        document.getElementById('selResultCard').style.display = 'none';
        document.getElementById('selAlternatives').style.display = 'none';

        const noResult = document.getElementById('selNoResult');
        noResult.style.display = '';
        document.getElementById('selNoResultMsg').textContent = msg;
    }

    /**
     * Inicializar eventos del selector.
     * @param {Function} getAWGDataFn - Función para obtener datos AWG RAW
     */
    function init(getAWGDataFn) {
        const btn = document.getElementById('btnRecommend');
        if (!btn) return;

        btn.addEventListener('click', async () => {
            const voltage = parseFloat(document.getElementById('selVoltage').value);
            const current = parseFloat(document.getElementById('selCurrent').value);
            const length = parseFloat(document.getElementById('selLength').value);
            const maxDropPercent = parseFloat(document.getElementById('selMaxDrop').value);
            const circuitType = document.getElementById('selCircuitType')?.value || 'dc';
            const powerFactor = parseFloat(document.getElementById('selPowerFactor')?.value) || 1;

            const awgData = await getAWGDataFn();

            const result = recommend({
                voltage, current, length, maxDropPercent, circuitType, powerFactor, awgData,
            });

            displayResult(result);
        });
    }

    return { recommend, displayResult, init };
})();
