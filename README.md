# GRE y TOEFL · Práctica diaria

App personal de práctica diaria para el GRE y el TOEFL iBT. Funciona en el navegador de cualquier compu y se puede instalar en el celular como app.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app completa: preguntas, sesiones, progreso y conexión con Drive. |
| `manifest.webmanifest` | Nombre, colores e íconos que usa el celular al instalarla. |
| `sw.js` | Guarda una copia de la app para que abra sin internet. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Íconos para Android y la pestaña del navegador. |
| `apple-touch-icon.png` | Ícono para iPhone. |

Los siete archivos van juntos en la raíz del repositorio. El script de Google (respaldo en Drive) no va aquí: se instala desde Ajustes dentro de la app.

## Publicar en GitHub Pages

1. En github.com crea un repositorio público llamado `gre-practica`.
2. **Add file > Upload files**, arrastra todos los archivos juntos, este README incluido, y da clic en **Commit changes**.
3. **Settings > Pages**: **Deploy from a branch**, rama `main`, carpeta `/ (root)`, **Save**.
4. Espera 1 o 2 minutos y recarga **Settings > Pages**. Usa el link que aparece en "Your site is live at" (termina en `github.io/gre-practica/`).

## Instalar en el celular

- **iPhone:** abre el link en Safari, toca **Compartir** y luego **Agregar a inicio**.
- **Android:** abre el link en Chrome, toca el menú de tres puntos y luego **Instalar app** o **Agregar a la pantalla principal**.

En iPhone, la app instalada guarda sus datos aparte de Safari. Ábrela desde el ícono, ve a Ajustes y conecta Drive con la misma URL y clave que en tus compus para que cargue tu progreso.

En las compus no hace falta instalar nada: abre el link como cualquier página.

## Actualizar la app

Sube el `index.html` nuevo al repositorio (Add file > Upload files) y reemplaza el anterior. La app busca primero la versión de internet, así que la próxima vez que la abras con conexión verás la nueva.

Si algún día cambias los íconos, cambia también `practica-v1` por `practica-v2` en `sw.js` para que el celular los vuelva a descargar.

## Sin internet

La app abre y puedes practicar sin conexión. Tu progreso queda guardado en el dispositivo y se sube a Drive solo cuando vuelve el internet, siempre que el respaldo automático esté activado en Ajustes.
