# Calculadora AWG — Selector y Análisis de Cables Eléctricos

![AWG Calculator Screenshot](assets/screenshot.png)

Una herramienta integral para el cálculo de calibres de cables eléctricos basados en el estándar AWG (American Wire Gauge), diseñada para ingenieros, electricistas y entusiastas del sector eléctrico.

## 🚀 Características
- **Cálculo de Calibres**: Determina el calibre óptimo basado en corriente, caída de tensión y longitud.
- **Análisis de Capacidad**: Verifica si un cable existente cumple con los requisitos de carga.
- **Base de Datos AWS**: Información actualizada sobre las propiedades físicas y eléctricas de los cables.
- **Multiplataforma**: Disponible como aplicación web y aplicación móvil (Android).

## 🛠️ Stack Tecnológico
- **Frontend**: HTML5, CSS3 Moderno, JavaScript Vanila.
- **Backend**: Django 5.1 + Django REST Framework.
- **Mobile**: Capacitor 6.0 para empaquetado nativo.
- **PWA**: Soporte para Service Workers y funcionamiento offline.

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
