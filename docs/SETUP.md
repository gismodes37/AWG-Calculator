# Calculadora AWG — Guía de Instalación y Ejecución

## Requisitos Previos

- **Python** 3.12+ (ya instalado)
- **Node.js** 18+ (para Capacitor, opcional)
- **pip** (instalador de paquetes Python)

---

## 1. Configurar el Backend (Django)

### 1.1 Crear entorno virtual

```bash
cd c:\xampp\htdocs\CalculadoraAWG\backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/Mac
```

### 1.2 Instalar dependencias

```bash
pip install -r requirements.txt
```

### 1.3 Crear base de datos y migrar

```bash
python manage.py makemigrations awg
python manage.py migrate
```

### 1.4 Cargar datos AWG

```bash
python manage.py load_awg_data
```

### 1.5 Crear superusuario (opcional, para admin)

```bash
python manage.py createsuperuser
```

### 1.6 Ejecutar servidor de desarrollo

```bash
python manage.py runserver
```

El backend estará disponible en: `http://localhost:8000`

### Verificar API

- Lista: `http://localhost:8000/api/awg/`
- Detalle: `http://localhost:8000/api/awg/10/`
- Admin: `http://localhost:8000/admin/`

---

## 2. Ejecutar el Frontend

### Opción A: Servidor Python simple

```bash
cd c:\xampp\htdocs\CalculadoraAWG\frontend
python -m http.server 8080
```

Abrir: `http://localhost:8080`

### Opción B: Usando XAMPP

Dado que el proyecto está en `c:\xampp\htdocs\CalculadoraAWG\frontend`,
simplemente acceder a:

```
http://localhost/CalculadoraAWG/frontend/
```

### Opción C: Modo offline

Abrir directamente `frontend/index.html` en el navegador.
Los datos se cargarán desde `data/awg.json` automáticamente.

---

## 3. Producción (cPanel)

### 3.1 Base de datos MariaDB

1. En cPanel → MySQL Databases, crear la base de datos
2. Crear usuario y asignar permisos
3. Configurar variables de entorno:

```bash
export DATABASE_ENGINE=mysql
export DATABASE_NAME=tu_usuario_calculadora_awg
export DATABASE_USER=tu_usuario_db
export DATABASE_PASSWORD=tu_password
export DATABASE_HOST=localhost
export DJANGO_DEBUG=False
export DJANGO_ALLOWED_HOSTS=tu-dominio.com,www.tu-dominio.com
```

### 3.2 Desplegar backend

```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py load_awg_data
python manage.py collectstatic --noinput
```

### 3.3 Configurar Passenger (wsgi)

En cPanel, configurar la aplicación Python apuntando a `backend/config/wsgi.py`

---

## Notas

- El frontend funciona de forma 100% independiente (offline) gracias a `data/awg.json`
- La API es opcional — mejora la experiencia pero el frontend no la requiere
- Los datos AWG son técnicos verificados para cobre a 20°C
