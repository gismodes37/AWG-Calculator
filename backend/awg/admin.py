"""
Calculadora AWG — Configuración del Admin
"""
from django.contrib import admin
from .models import AWG


@admin.register(AWG)
class AWGAdmin(admin.ModelAdmin):
    list_display = [
        'awg', 'diameter_mm', 'area_mm2',
        'resistance_mohm_m', 'max_current', 'max_frequency'
    ]
    list_filter = ['max_frequency']
    search_fields = ['awg']
    ordering = ['sort_order']
