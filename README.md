# Calculadora AWG — Selector y Análisis de Cables Eléctricos

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.10+"/>
  <img src="https://img.shields.io/badge/Django-5.1-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django 5.1"/>
  <img src="https://img.shields.io/badge/DRF-3.15-A30000?style=for-the-badge&logo=django&logoColor=white" alt="Django REST Framework 3.15"/>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white" alt="Bootstrap 5.3"/>
  <img src="https://img.shields.io/badge/Capacitor-6.0-119EFF?style=for-the-badge&logo=capacitor&logoColor=white" alt="Capacitor 6.0"/>
  <img src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA"/>
  <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL"/>
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
  <img src="https://img.shields.io/badge/license-MIT-green?style=for-the-badge" alt="MIT License"/>
</p>

![AWG Calculator Screenshot](assets/screenshot.png)

Una herramienta integral para el cálculo de calibres de cables eléctricos basados en el estándar AWG (American Wire Gauge), diseñada para ingenieros, electricistas y entusiastas del sector eléctrico.

## 🚀 Características
- **Cálculo de Calibres**: Determina el calibre óptimo basado en corriente, caída de tensión y longitud.
- **Análisis de Capacidad**: Verifica si un cable existente cumple con los requisitos de carga.
- **Base de Datos AWG**: Información actualizada sobre las propiedades físicas y eléctricas de los cables.
- **Multiplataforma**: Disponible como aplicación web, PWA offline y aplicación móvil (Android).
- **Modo Técnico**: Tabla completa con todos los calibres y propiedades detalladas.
- **Búsqueda por mm²**: Encuentra el equivalente AWG más cercano por diámetro o sección transversal.

## 🛠️ Stack Tecnológico
- **Frontend**: HTML5, CSS3 Moderno, JavaScript Vanilla, Bootstrap 5.3.
- **Backend**: Django 5.1 + Django REST Framework + django-cors-headers.
- **Base de Datos**: SQLite (desarrollo) / MySQL (producción).
- **Mobile**: Capacitor 6.0 para empaquetado nativo Android.
- **PWA**: Service Workers, manifest JSON y funcionamiento offline.

## 📁 Estructura del Proyecto
```text
CalculadoraAWG/
├── backend/          # Servidor API Django
│   ├── awg/          # App principal (Lógica y Modelos)
│   └── config/       # Configuración de Django
├── frontend/         # Interfaz de usuario (PWA)
│   ├── css/
│   ├── js/
│   └── data/
├── docs/             # Documentación técnica adicional
└── capacitor.config.ts # Configuración de Capacitor
```

## ⚙️ Instalación y Configuración

### 1. Backend (Django)
Asegúrate de tener Python 3.10+ instalado.
```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### 2. Frontend
El frontend es estático y puede servirse con cualquier servidor web.
```bash
# Usando el script incluido (requiere Python)
npm start
```

### 3. Móvil (Capacitor)
Para generar el proyecto de Android:
```bash
npm install
npm run cap:add
npm run cap:sync
npm run cap:open
```

## 📜 Licencia
Este proyecto está bajo la Licencia MIT. Consulta el archivo [LICENSE](LICENSE) para más detalles.

## 👥 Autores
- **AWG Calculator Team** - *Desarrollo Inicial*
