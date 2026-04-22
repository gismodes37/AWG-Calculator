"""
Calculadora AWG — Modelo de datos
Tabla completa de especificaciones de cables AWG (American Wire Gauge)
"""
from django.db import models


class AWG(models.Model):
    """
    Modelo que almacena las especificaciones técnicas de cada calibre AWG.
    Soporta formatos especiales como '4/0', '3/0', '2/0', '1/0'.
    """
    awg = models.CharField(
        max_length=10,
        unique=True,
        verbose_name='Calibre AWG',
        help_text='Designación AWG (ej: "4/0", "10", "14")'
    )
    sort_order = models.IntegerField(
        default=0,
        verbose_name='Orden',
        help_text='Orden numérico para clasificación (menor = cable más grueso)'
    )
    diameter_mm = models.FloatField(
        verbose_name='Diámetro (mm)',
        help_text='Diámetro del conductor en milímetros'
    )
    diameter_inch = models.FloatField(
        verbose_name='Diámetro (pulgadas)',
        help_text='Diámetro del conductor en pulgadas'
    )
    area_mm2 = models.FloatField(
        verbose_name='Área (mm²)',
        help_text='Área de sección transversal en mm²'
    )
    area_kcmil = models.FloatField(
        verbose_name='Área (kcmil)',
        help_text='Área de sección transversal en kcmil'
    )
    resistance_mohm_m = models.FloatField(
        verbose_name='Resistencia (mΩ/m)',
        help_text='Resistencia en miliohms por metro (cobre, 20°C)'
    )
    resistance_mohm_ft = models.FloatField(
        verbose_name='Resistencia (mΩ/ft)',
        help_text='Resistencia en miliohms por pie (cobre, 20°C)'
    )
    max_current = models.FloatField(
        default=0,
        verbose_name='Corriente máxima (A)',
        help_text='Capacidad de corriente máxima recomendada (NEC, 60°C, cobre)'
    )
    max_frequency = models.CharField(
        max_length=20,
        verbose_name='Frecuencia máxima',
        help_text='Frecuencia máxima recomendada para 100% de profundidad de piel'
    )

    class Meta:
        ordering = ['sort_order']
        verbose_name = 'Cable AWG'
        verbose_name_plural = 'Cables AWG'

    def __str__(self):
        return f'AWG {self.awg}'
