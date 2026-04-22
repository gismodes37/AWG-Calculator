"""
Management command para cargar datos AWG desde JSON.
Uso: python manage.py load_awg_data
"""
import json
from pathlib import Path
from django.core.management.base import BaseCommand
from awg.models import AWG


class Command(BaseCommand):
    help = 'Carga los datos completos de la tabla AWG en la base de datos'

    def add_arguments(self, parser):
        parser.add_argument(
            '--file',
            type=str,
            default=None,
            help='Ruta al archivo JSON con datos AWG (por defecto: frontend/data/awg.json)'
        )
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Eliminar todos los registros existentes antes de cargar'
        )

    def handle(self, *args, **options):
        # Determinar ruta del archivo JSON
        if options['file']:
            json_path = Path(options['file'])
        else:
            json_path = Path(__file__).resolve().parent.parent.parent.parent.parent / 'frontend' / 'data' / 'awg.json'

        if not json_path.exists():
            self.stderr.write(self.style.ERROR(f'Archivo no encontrado: {json_path}'))
            return

        # Limpiar datos existentes si se solicita
        if options['clear']:
            deleted_count = AWG.objects.all().delete()[0]
            self.stdout.write(self.style.WARNING(f'Eliminados {deleted_count} registros existentes.'))

        # Cargar datos desde JSON
        with open(json_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

        created = 0
        updated = 0

        for item in data:
            obj, was_created = AWG.objects.update_or_create(
                awg=item['awg'],
                defaults={
                    'sort_order': item.get('sort_order', 0),
                    'diameter_mm': item['diameter_mm'],
                    'diameter_inch': item['diameter_inch'],
                    'area_mm2': item['area_mm2'],
                    'area_kcmil': item['area_kcmil'],
                    'resistance_mohm_m': item['resistance_mohm_m'],
                    'resistance_mohm_ft': item['resistance_mohm_ft'],
                    'max_current': item.get('max_current', 0),
                    'max_frequency': item.get('max_frequency', ''),
                }
            )
            if was_created:
                created += 1
            else:
                updated += 1

        self.stdout.write(self.style.SUCCESS(
            f'Carga completada: {created} creados, {updated} actualizados. '
            f'Total: {AWG.objects.count()} registros.'
        ))
