# Calculadora AWG — Guía para Generar APK con Capacitor

## Requisitos

- **Node.js** 18+ y npm
- **Android Studio** (con Android SDK instalado)
- **Java JDK** 17+ (incluido con Android Studio)

---

## 1. Instalar Dependencias de Node

```bash
cd c:\xampp\htdocs\CalculadoraAWG
npm install
```

## 2. Inicializar Capacitor

```bash
npx cap init "Calculadora AWG" com.awg.calculator --web-dir frontend
```

> Si el archivo `capacitor.config.ts` ya existe, este paso se puede omitir.

## 3. Agregar Plataforma Android

```bash
npx cap add android
```

## 4. Sincronizar el Frontend

Cada vez que modifiques archivos en `frontend/`, ejecutar:

```bash
npx cap sync
```

## 5. Abrir en Android Studio

```bash
npx cap open android
```

Esto abrirá el proyecto en Android Studio.

## 6. Generar APK

### APK de Debug

En Android Studio:

1. Ir a **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. El APK se genera en:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

### APK de Release (firmado)

1. Ir a **Build → Generate Signed Bundle / APK**
2. Seleccionar **APK**
3. Crear o seleccionar un keystore
4. Seleccionar build type **release**
5. El APK firmado se genera en:
   ```
   android/app/build/outputs/apk/release/app-release.apk
   ```

---

## 7. Personalizar la App

### Cambiar ícono

Reemplazar los íconos en:
```
android/app/src/main/res/mipmap-*/
```

### Cambiar Splash Screen

Modificar en `capacitor.config.ts`:
```typescript
plugins: {
    SplashScreen: {
        launchShowDuration: 2000,
        backgroundColor: '#1A1D2E',
    }
}
```

### Permisos

Para funcionalidad offline no se requieren permisos adicionales.

---

## Troubleshooting

| Problema | Solución |
|----------|----------|
| `cap sync` falla | Verificar que `webDir` en `capacitor.config.ts` apunta a `frontend` |
| API no funciona en emulador | Usar `10.0.2.2` en lugar de `localhost` para el host de API |
| Build falla | Actualizar Android Studio y SDK Tools |

---

## Comandos Rápidos

```bash
npm run cap:sync    # Sincronizar frontend → Android
npm run cap:open    # Abrir en Android Studio
```
