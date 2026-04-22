/**
 * Calculadora AWG — Calculator Module
 * Cálculos de caída de tensión para DC, AC Monofásico y AC Trifásico
 * Con tooltip interactivo de fórmula
 *
 * Fórmulas:
 *   DC:          Vd = (2 × L × I × R) / 1000
 *   AC Mono:     Vd = (2 × L × I × R × cos φ) / 1000
 *   AC Trifásico: Vd = (√3 × L × I × R × cos φ) / 1000
 */
const VoltageDropCalculator = (() => {

    const FORMULAS = {
        dc: {
            label: 'Corriente Continua (DC)',
            short: 'DC',
            formula: 'Vd = (2 × L × I × R) / 1000',
            icon: '⎓',
            needsPF: false,
            factorLabel: '2',
            factorDesc: 'Ida y vuelta del conductor',
            note: 'En DC se usa factor 2 porque la corriente recorre el cable de ida y vuelta. Se divide entre 1000 para convertir mΩ a Ω.',
        },
        ac_mono: {
            label: 'AC Monofásico',
            short: 'AC 1Φ',
            formula: 'Vd = (2 × L × I × R × cos φ) / 1000',
            icon: '∿',
            needsPF: true,
            factorLabel: '2',
            factorDesc: 'Ida y vuelta (fase + neutro)',
            note: 'En AC monofásico el factor es 2 (fase y neutro). El cos φ representa el desfase entre tensión y corriente debido a cargas inductivas.',
        },
        ac_tri: {
            label: 'AC Trifásico',
            short: 'AC 3Φ',
            formula: 'Vd = (√3 × L × I × R × cos φ) / 1000',
            icon: '∿',
            needsPF: true,
            factorLabel: '√3',
            factorDesc: 'Factor trifásico (1.732)',
            note: 'En AC trifásico se usa √3 ≈ 1.732 en lugar de 2, ya que las tres fases están desfasadas 120° entre sí, reduciendo la caída efectiva.',
        },
    };

    /**
     * Actualizar el tooltip de fórmula según el tipo de circuito seleccionado.
     * @param {string} circuitType - 'dc', 'ac_mono', 'ac_tri'
     * @param {Object} [values] - Valores actuales del formulario (opcional, para post-cálculo)
     */
    function _updateFormulaTooltip(circuitType, values) {
        const config = FORMULAS[circuitType] || FORMULAS.dc;

        // Actualizar la fórmula visible en el display
        const formulaCode = document.getElementById('vdFormulaCode');
        if (formulaCode) {
            formulaCode.textContent = config.formula;
        }

        // Actualizar tooltip header
        const tooltipTitle = document.getElementById('vdTooltipTitle');
        if (tooltipTitle) {
            tooltipTitle.textContent = `Caída de Tensión — ${config.label}`;
        }

        // Actualizar la fórmula grande del tooltip
        const tooltipFormula = document.getElementById('vdTooltipFormula');
        if (tooltipFormula) {
            tooltipFormula.textContent = config.formula;
        }

        // Construir filas de variables
        const tooltipVars = document.getElementById('vdTooltipVars');
        if (tooltipVars) {
            let rows = '';

            // Vd - resultado
            rows += _buildVarRow('Vd', 'Caída de tensión (Voltios)',
                values ? `${values.vd.toFixed(4)} V` : null);

            // Factor multiplicador
            rows += _buildVarRow(config.factorLabel, config.factorDesc,
                circuitType === 'ac_tri' ? '1.7321' : '2');

            // Longitud
            rows += _buildVarRow('L', 'Longitud del cable (metros)',
                values ? `${values.length} m` : null);

            // Corriente
            rows += _buildVarRow('I', 'Corriente eléctrica (Amperios)',
                values ? `${values.current} A` : null);

            // Resistencia
            rows += _buildVarRow('R', 'Resistencia del conductor (mΩ/m)',
                values ? `${values.resistance} mΩ/m` : null);

            // Factor de potencia (solo AC)
            if (config.needsPF) {
                rows += _buildVarRow('cos φ', 'Factor de potencia',
                    values ? `${values.powerFactor}` : null);
            }

            // Divisor (1000)
            rows += _buildVarRow('÷1000', 'Conversión de mΩ a Ω', null);

            tooltipVars.innerHTML = rows;
        }

        // Si tenemos valores, agregar sección de cálculo paso a paso
        const tooltipNote = document.getElementById('vdTooltipNote');
        if (tooltipNote) {
            if (values && values.vd !== undefined) {
                // Mostrar el cálculo paso a paso con valores reales
                let stepFormula;
                if (circuitType === 'ac_tri') {
                    stepFormula = `(1.7321 × ${values.length} × ${values.current} × ${values.resistance}` +
                        (config.needsPF ? ` × ${values.powerFactor}` : '') + `) / 1000`;
                } else {
                    stepFormula = `(2 × ${values.length} × ${values.current} × ${values.resistance}` +
                        (config.needsPF ? ` × ${values.powerFactor}` : '') + `) / 1000`;
                }

                tooltipNote.innerHTML = `
                    <div class="formula-tooltip-calc">
                        <i class="bi bi-pencil-square me-1"></i>
                        <strong>Valores aplicados:</strong>
                    </div>
                    <div class="formula-tooltip-step">
                        ${stepFormula} = <strong>${values.vd.toFixed(4)} V</strong>
                    </div>
                    <div class="formula-tooltip-pct">
                        <i class="bi bi-percent me-1"></i>
                        Porcentaje: (${values.vd.toFixed(4)} / ${values.voltage}) × 100 = <strong>${values.vdPercent.toFixed(2)}%</strong>
                    </div>
                `;
            } else {
                tooltipNote.innerHTML = `<i class="bi bi-lightbulb me-1"></i> ${config.note}`;
            }
        }
    }

    /**
     * Construir una fila de variable para el tooltip.
     */
    function _buildVarRow(symbol, desc, value) {
        return `
            <div class="formula-var-row">
                <span class="formula-var-symbol">${symbol}</span>
                <span class="formula-var-desc">= ${desc}</span>
                ${value ? `<span class="formula-var-value">${value}</span>` : ''}
            </div>
        `;
    }

    /**
     * Calcular caída de tensión según tipo de circuito.
     */
    function calculate({ voltage, current, length, resistance, circuitType = 'dc', powerFactor = 1 }) {
        if (!voltage || !current || !length || !resistance) {
            return { error: 'Todos los campos son obligatorios.' };
        }
        if (voltage <= 0 || current <= 0 || length <= 0 || resistance <= 0) {
            return { error: 'Los valores deben ser positivos.' };
        }

        const config = FORMULAS[circuitType] || FORMULAS.dc;

        if (config.needsPF && (!powerFactor || powerFactor <= 0 || powerFactor > 1)) {
            return { error: 'El factor de potencia debe estar entre 0.01 y 1.00.' };
        }

        let vd, formulaText;

        switch (circuitType) {
            case 'ac_mono':
                vd = (2 * length * current * resistance * powerFactor) / 1000;
                formulaText = `(2 × ${length} × ${current} × ${resistance} × ${powerFactor}) / 1000 = ${vd.toFixed(4)} V`;
                break;
            case 'ac_tri':
                vd = (Math.sqrt(3) * length * current * resistance * powerFactor) / 1000;
                formulaText = `(√3 × ${length} × ${current} × ${resistance} × ${powerFactor}) / 1000 = ${vd.toFixed(4)} V`;
                break;
            case 'dc':
            default:
                vd = (2 * length * current * resistance) / 1000;
                formulaText = `(2 × ${length} × ${current} × ${resistance}) / 1000 = ${vd.toFixed(4)} V`;
                break;
        }

        const vdPercent = (vd / voltage) * 100;
        const deliveredVoltage = voltage - vd;

        let status, statusText, statusDetail;
        if (vdPercent <= 3) {
            status = 'ok';
            statusText = 'Aceptable';
            statusDetail = 'La caída de tensión está dentro del rango óptimo (≤3%). El cable es adecuado para esta instalación.';
        } else if (vdPercent <= 5) {
            status = 'warn';
            statusText = 'Advertencia';
            statusDetail = 'La caída de tensión está entre 3% y 5%. Considere usar un cable de mayor calibre para mayor eficiencia.';
        } else {
            status = 'danger';
            statusText = 'Peligro';
            statusDetail = 'La caída de tensión excede el 5%. Se recomienda usar un cable de calibre significativamente mayor.';
        }

        return {
            voltage_drop: vd,
            voltage_drop_percent: vdPercent,
            delivered_voltage: deliveredVoltage,
            status,
            statusText,
            statusDetail,
            formula: formulaText,
            circuitType,
            circuitLabel: config.label,
            powerFactor: config.needsPF ? powerFactor : null,
        };
    }

    /**
     * Calcular caída de tensión para el módulo Selector (versión simplificada).
     */
    function calculateVd(circuitType, length, current, resistance, powerFactor) {
        switch (circuitType) {
            case 'ac_mono':
                return (2 * length * current * resistance * powerFactor) / 1000;
            case 'ac_tri':
                return (Math.sqrt(3) * length * current * resistance * powerFactor) / 1000;
            case 'dc':
            default:
                return (2 * length * current * resistance) / 1000;
        }
    }

    /**
     * Mostrar resultados en el DOM.
     */
    function displayResult(result, awgLabel, resistance, calcParams) {
        if (result.error) {
            _showError(result.error);
            return;
        }

        // Mostrar card de resultado, ocultar placeholder
        document.getElementById('vdResultCard').style.display = '';
        document.getElementById('vdPlaceholder').style.display = 'none';

        // Valor principal
        document.getElementById('vdResultValue').textContent =
            `${result.voltage_drop.toFixed(4)} V`;

        // Porcentaje
        const pctEl = document.getElementById('vdPercentValue');
        pctEl.textContent = `${result.voltage_drop_percent.toFixed(2)}%`;

        pctEl.className = 'result-percent-value';
        if (result.status === 'ok') pctEl.style.color = 'var(--success)';
        else if (result.status === 'warn') pctEl.style.color = 'var(--warning)';
        else pctEl.style.color = 'var(--danger)';

        // Barra de progreso
        const bar = document.getElementById('vdPercentBar');
        const pctClamped = Math.min(result.voltage_drop_percent, 100);
        bar.style.width = `${pctClamped}%`;

        if (result.status === 'ok') {
            bar.style.background = 'linear-gradient(90deg, var(--success), #9ABF15)';
        } else if (result.status === 'warn') {
            bar.style.background = 'linear-gradient(90deg, var(--warning), #F7C948)';
        } else {
            bar.style.background = 'linear-gradient(90deg, var(--danger), #E74C3C)';
        }

        // Badge de estado
        const badge = document.getElementById('vdStatusBadge');
        badge.className = `status-badge ${result.status}`;

        let icon;
        if (result.status === 'ok') icon = 'check-circle-fill';
        else if (result.status === 'warn') icon = 'exclamation-triangle-fill';
        else icon = 'x-octagon-fill';

        badge.innerHTML = `<i class="bi bi-${icon}"></i><span>${result.statusText}</span>`;
        document.getElementById('vdStatusDetail').textContent = result.statusDetail;

        // Detalles del cálculo
        document.getElementById('vdDetailAwg').textContent = `AWG ${awgLabel}`;
        document.getElementById('vdDetailResistance').textContent = `${resistance} mΩ/m`;
        document.getElementById('vdDetailFormula').textContent = result.formula;
        document.getElementById('vdDetailDelivered').textContent =
            `${result.delivered_voltage.toFixed(2)} V`;

        // Tipo de circuito
        const circuitEl = document.getElementById('vdDetailCircuit');
        if (circuitEl) {
            let circuitInfo = result.circuitLabel;
            if (result.powerFactor) {
                circuitInfo += ` (cos φ = ${result.powerFactor})`;
            }
            circuitEl.textContent = circuitInfo;
        }

        // Actualizar tooltip con los valores calculados
        if (calcParams) {
            _updateFormulaTooltip(result.circuitType, {
                vd: result.voltage_drop,
                vdPercent: result.voltage_drop_percent,
                voltage: calcParams.voltage,
                length: calcParams.length,
                current: calcParams.current,
                resistance: resistance,
                powerFactor: calcParams.powerFactor || 1,
            });
        }

        // Animar la aparición
        const card = document.getElementById('vdResultCard');
        card.style.animation = 'none';
        card.offsetHeight;
        card.style.animation = 'fadeInUp 0.4s ease both';
    }

    function _showError(msg) {
        const placeholder = document.getElementById('vdPlaceholder');
        placeholder.style.display = '';
        document.getElementById('vdResultCard').style.display = 'none';

        placeholder.querySelector('.placeholder-title').textContent = 'Error';
        placeholder.querySelector('.placeholder-text').textContent = msg;
        placeholder.querySelector('.placeholder-icon').innerHTML =
            '<i class="bi bi-exclamation-triangle"></i>';
    }

    /**
     * Inicializar eventos del calculador.
     */
    function init(getAWGDataFn) {
        const btn = document.getElementById('btnCalculateVd');
        if (!btn) return;

        const circuitSelect = document.getElementById('vdCircuitType');
        const pfGroup = document.getElementById('vdPowerFactorGroup');

        // Inicializar tooltip con estado por defecto
        _updateFormulaTooltip('dc');

        if (circuitSelect) {
            circuitSelect.addEventListener('change', () => {
                const type = circuitSelect.value;
                const config = FORMULAS[type] || FORMULAS.dc;

                // Mostrar/ocultar factor de potencia
                if (pfGroup) {
                    pfGroup.style.display = config.needsPF ? '' : 'none';
                }

                // Actualizar tooltip (sin valores — modo informativo)
                _updateFormulaTooltip(type);
            });
        }

        // Toggle del selector de cable
        const selCircuitSelect = document.getElementById('selCircuitType');
        const selPfGroup = document.getElementById('selPowerFactorGroup');

        if (selCircuitSelect) {
            selCircuitSelect.addEventListener('change', () => {
                const type = selCircuitSelect.value;
                const config = FORMULAS[type] || FORMULAS.dc;
                if (selPfGroup) {
                    selPfGroup.style.display = config.needsPF ? '' : 'none';
                }
            });
        }

        btn.addEventListener('click', async () => {
            const awgLabel = document.getElementById('vdAwg').value;
            const voltage = parseFloat(document.getElementById('vdVoltage').value);
            const current = parseFloat(document.getElementById('vdCurrent').value);
            const length = parseFloat(document.getElementById('vdLength').value);
            const circuitType = circuitSelect ? circuitSelect.value : 'dc';
            const powerFactor = parseFloat(document.getElementById('vdPowerFactor')?.value) || 1;

            if (!awgLabel) {
                _showError('Selecciona un calibre AWG.');
                return;
            }

            const allData = await getAWGDataFn();
            const cable = allData.find(d => d.awg === awgLabel);

            if (!cable) {
                _showError(`No se encontró el calibre AWG "${awgLabel}".`);
                return;
            }

            const resistance = cable.resistance_mohm_m;
            const result = calculate({ voltage, current, length, resistance, circuitType, powerFactor });
            displayResult(result, awgLabel, resistance, { voltage, current, length, powerFactor });
        });
    }

    return { calculate, calculateVd, displayResult, init, FORMULAS };
})();
