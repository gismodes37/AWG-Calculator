"""
Calculadora AWG — API Views
Endpoints REST para consulta, cálculo y recomendación de cables AWG.
Soporta DC, AC Monofásico y AC Trifásico.
"""
import math
from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import AWG
from .serializers import AWGStructuredSerializer

# Constantes de fórmula
FACTOR_MAP = {
    'dc': 2,
    'ac_mono': 2,
    'ac_tri': math.sqrt(3),
}

CIRCUIT_LABELS = {
    'dc': 'Corriente Continua (DC)',
    'ac_mono': 'AC Monofásico',
    'ac_tri': 'AC Trifásico',
}


def _compute_vd(circuit_type, length, current, resistance, power_factor=1):
    """Calcular caída de tensión según tipo de circuito."""
    factor = FACTOR_MAP.get(circuit_type, 2)
    return (factor * length * current * resistance * power_factor) / 1000


class AWGListView(generics.ListAPIView):
    """GET /api/awg/ — Listar todos los calibres AWG."""
    queryset = AWG.objects.all()
    serializer_class = AWGStructuredSerializer


class AWGDetailView(generics.RetrieveAPIView):
    """GET /api/awg/<awg>/ — Detalle de un calibre específico."""
    serializer_class = AWGStructuredSerializer
    lookup_field = 'awg'

    def get_queryset(self):
        return AWG.objects.all()


@api_view(['POST'])
def voltage_drop_calculate(request):
    """
    POST /api/calculate/voltage-drop/
    Calcula la caída de tensión.

    Body JSON:
    {
        "awg": "10",
        "voltage": 220,
        "current": 15,
        "length": 30,
        "circuit_type": "dc",        // opcional: "dc", "ac_mono", "ac_tri" (default: "dc")
        "power_factor": 0.85         // opcional (solo AC, default: 1)
    }
    """
    try:
        awg_label = request.data.get('awg')
        voltage = float(request.data.get('voltage', 0))
        current = float(request.data.get('current', 0))
        length = float(request.data.get('length', 0))
        circuit_type = request.data.get('circuit_type', 'dc')
        power_factor = float(request.data.get('power_factor', 1))

        if not awg_label or voltage <= 0 or current <= 0 or length <= 0:
            return Response(
                {'error': 'Todos los campos son obligatorios y deben ser positivos.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if circuit_type not in FACTOR_MAP:
            return Response(
                {'error': f'Tipo de circuito inválido: "{circuit_type}". Use: dc, ac_mono, ac_tri.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if circuit_type != 'dc' and (power_factor <= 0 or power_factor > 1):
            return Response(
                {'error': 'El factor de potencia debe estar entre 0.01 y 1.00.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            cable = AWG.objects.get(awg=awg_label)
        except AWG.DoesNotExist:
            return Response(
                {'error': f'Calibre AWG "{awg_label}" no encontrado.'},
                status=status.HTTP_404_NOT_FOUND
            )

        resistance = cable.resistance_mohm_m
        vd = _compute_vd(circuit_type, length, current, resistance, power_factor)
        vd_percent = (vd / voltage) * 100

        if vd_percent <= 3:
            estado = 'aceptable'
        elif vd_percent <= 5:
            estado = 'advertencia'
        else:
            estado = 'peligro'

        return Response({
            'awg': awg_label,
            'circuit_type': circuit_type,
            'circuit_label': CIRCUIT_LABELS.get(circuit_type, 'DC'),
            'power_factor': power_factor if circuit_type != 'dc' else None,
            'voltage': voltage,
            'current': current,
            'length': length,
            'resistance_mohm_m': resistance,
            'voltage_drop': round(vd, 4),
            'voltage_drop_percent': round(vd_percent, 2),
            'status': estado,
        })

    except (ValueError, TypeError) as e:
        return Response(
            {'error': f'Error en los datos proporcionados: {str(e)}'},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['POST'])
def cable_recommendation(request):
    """
    POST /api/recommend/
    Recomienda el calibre AWG más delgado que cumple con los criterios.

    Body JSON:
    {
        "voltage": 220,
        "current": 15,
        "length": 30,
        "max_drop_percent": 3,
        "circuit_type": "dc",        // opcional: "dc", "ac_mono", "ac_tri" (default: "dc")
        "power_factor": 0.85         // opcional (solo AC, default: 1)
    }
    """
    try:
        voltage = float(request.data.get('voltage', 0))
        current = float(request.data.get('current', 0))
        length = float(request.data.get('length', 0))
        max_drop = float(request.data.get('max_drop_percent', 3))
        circuit_type = request.data.get('circuit_type', 'dc')
        power_factor = float(request.data.get('power_factor', 1))

        if voltage <= 0 or current <= 0 or length <= 0 or max_drop <= 0:
            return Response(
                {'error': 'Todos los campos son obligatorios y deben ser positivos.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if circuit_type not in FACTOR_MAP:
            return Response(
                {'error': f'Tipo de circuito inválido: "{circuit_type}". Use: dc, ac_mono, ac_tri.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if circuit_type != 'dc' and (power_factor <= 0 or power_factor > 1):
            return Response(
                {'error': 'El factor de potencia debe estar entre 0.01 y 1.00.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        cables = AWG.objects.filter(max_current__gt=0).order_by('sort_order')
        alternatives = []

        for cable in cables:
            vd = _compute_vd(circuit_type, length, current, cable.resistance_mohm_m, power_factor)
            vd_percent = (vd / voltage) * 100

            alternatives.append({
                'awg': cable.awg,
                'voltage_drop': round(vd, 4),
                'voltage_drop_percent': round(vd_percent, 2),
                'max_current': cable.max_current,
                'area_mm2': cable.area_mm2,
                'meets_criteria': vd_percent <= max_drop and current <= cable.max_current,
            })

        # Encontrar el cable más delgado que cumpla (iterar desde el más delgado)
        best = None
        for alt in reversed(alternatives):
            if alt['meets_criteria']:
                best = alt
                break

        if best is None:
            return Response({
                'recommendation': None,
                'message': 'No se encontró un cable AWG que cumpla con los criterios especificados.',
                'alternatives': alternatives[:10],
            })

        return Response({
            'recommendation': best,
            'input': {
                'voltage': voltage,
                'current': current,
                'length': length,
                'max_drop_percent': max_drop,
                'circuit_type': circuit_type,
                'power_factor': power_factor if circuit_type != 'dc' else None,
            },
            'alternatives': [a for a in alternatives if a['awg'] != best['awg']][:5],
        })

    except (ValueError, TypeError) as e:
        return Response(
            {'error': f'Error en los datos proporcionados: {str(e)}'},
            status=status.HTTP_400_BAD_REQUEST
        )
