# 📷 Escáner QR 24/7 con Firebase

## 🔥 Descripción
Aplicación web para escanear códigos QR que funciona 24/7 sin necesidad de servidor propio.

## 🚀 Características
- Escanea códigos QR con la cámara del dispositivo
- Guarda cada escaneo en Firestore
- Historial en tiempo real
- Dashboard con estadísticas
- Compartible con un enlace

## 📦 Tecnologías
- Firebase (Hosting + Firestore)
- HTML5 + CSS3 + JavaScript
- Librería html5-qrcode

## ⚙️ Configuración
1. Crea un proyecto en https://console.firebase.google.com
2. Habilita Firestore Database (modo de prueba para empezar)
3. Registra una app web y copia el objeto `firebaseConfig`
4. Pega esos valores en `public/scanner.js` y `public/dashboard.html`
5. Reemplaza `TU_PROYECTO` en `.firebaserc`

## 🚀 Desplegar
```bash
npm install -g firebase-tools
firebase login
firebase init      # Hosting + Firestore, usa tu proyecto existente
firebase deploy
```

## ⚠️ Seguridad
Las reglas de `firestore.rules` incluidas (`allow read, write: if true`) son solo
para pruebas: cualquiera con el enlace puede leer y escribir en la base de datos.
Antes de compartir el enlace en serio, restringe las reglas (por ejemplo, exigiendo
autenticación o limitando la escritura).
