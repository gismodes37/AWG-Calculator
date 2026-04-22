"""
Calculadora AWG — API Views
Endpoints REST para consulta, cálculo y recomendación de cables AWG.
"""
from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import AWG
from .serializers import AWGStructuredSerializer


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
    Calcula la caída de tensión: Vd = (2 × L × I × R) / 1000

    Body JSON:
    {
        "awg": "10",
        "voltage": 220,
        "current": 15,
        "length": 30
    }
    """
    try:
        awg_label = request.data.get('awg')
        voltage = float(request.data.get('voltage', 0))
        current = float(request.data.get('current', 0))
        length = float(request.data.get('length', 0))

        if not awg_label or voltage <= 0 or current <= 0 or length <= 0:
            return Response(
                {'error': 'Todos los campos son obligatorios y deben ser positivos.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            cable = AWG.objects.get(awg=awg_label)
        except AWG.DoesNotExist:
            return Response(
                {'error': f'Calibre AWG "{awg_label}" no encontrado.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Fórmula: Vd = (2 × L × I × R) / 1000
        resistance = cable.resistance_mohm_m  # mΩ/m
        vd = (2 * length * current * resistance) / 1000
        vd_percent = (vd / voltage) * 100

        # Determinar estado
        if vd_percent <= 3:
            estado = 'aceptable'
        elif vd_percent <= 5:
            estado = 'advertencia'
        else:
            estado = 'peligro'

        return Response({
            'awg': awg_label,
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
    Recomienda el calibre AWG mínimo que cumple con el % máximo de caída.

    Body JSON:
    {
        "voltage": 220,
        "current": 15,
        "length": 30,
        "max_drop_percent": 3
    }
    """
    try:
        voltage = float(request.data.get('voltage', 0))
        current = float(request.data.get('current', 0))
        length = float(request.data.get('length', 0))
        max_drop = float(request.data.get('max_drop_percent', 3))

        if voltage <= 0 or current <= 0 or length <= 0 or max_drop <= 0:
            return Response(
                {'error': 'Todos los campos son obligatorios y deben ser positivos.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Iterar sobre cables de menor a mayor (sort_order ASC = mayor a menor grosor)
        cables = AWG.objects.filter(max_current__gt=0).order_by('sort_order')
        recommendation = None
        alternatives = []

        for cable in cables:
            vd = (2 * length * current * cable.resistance_mohm_m) / 1000
            vd_percent = (vd / voltage) * 100

            entry = {
                'awg': cable.awg,
                'voltage_drop': round(vd, 4),
                'voltage_drop_percent': round(vd_percent, 2),
                'max_current': cable.max_current,
                'area_mm2': cable.area_mm2,
                'meets_criteria': vd_percent <= max_drop and current <= cable.max_current,
            }

            if vd_percent <= max_drop and current <= cable.max_current:
                if recommendation is None:
                    # Buscar el más delgado que cumpla (iterar en reversa)
                    pass
                recommendation = entry
            alternatives.append(entry)

        # Encontrar el cable más delgado que cumpla — iterar desde el más delgado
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
            },
            'alternatives': [a for a in alternatives if a['awg'] != best['awg']][:5],
        })

    except (ValueError, TypeError) as e:
        return Response(
            {'error': f'Error en los datos proporcionados: {str(e)}'},
            status=status.HTTP_400_BAD_REQUEST
        )
