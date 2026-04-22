"""
Calculadora AWG — Serializers
Formato de respuesta JSON estructurado con datos agrupados.
"""
from rest_framework import serializers
from .models import AWG


class AWGSerializer(serializers.ModelSerializer):
    """Serializer plano — todos los campos del modelo."""
    class Meta:
        model = AWG
        fields = '__all__'


class AWGStructuredSerializer(serializers.ModelSerializer):
    """
    Serializer con respuesta agrupada:
    {
        "awg": "10",
        "physical": { "diameter_mm": 2.588, "diameter_inch": 0.1019, "area_mm2": 5.261, "area_kcmil": 10.38 },
        "electrical": { "resistance_mohm_m": 3.277, "resistance_mohm_ft": 0.9989, "max_current": 30 },
        "frequency": "1200 Hz"
    }
    """
    physical = serializers.SerializerMethodField()
    electrical = serializers.SerializerMethodField()
    frequency = serializers.CharField(source='max_frequency')

    class Meta:
        model = AWG
        fields = ['awg', 'sort_order', 'physical', 'electrical', 'frequency']

    def get_physical(self, obj):
        return {
            'diameter_mm': obj.diameter_mm,
            'diameter_inch': obj.diameter_inch,
            'area_mm2': obj.area_mm2,
            'area_kcmil': obj.area_kcmil,
        }

    def get_electrical(self, obj):
        return {
            'resistance_mohm_m': obj.resistance_mohm_m,
            'resistance_mohm_ft': obj.resistance_mohm_ft,
            'max_current': obj.max_current,
        }
