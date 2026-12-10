# Nuestro Pequeño Mundo

Aplicación web privada, interactiva y completamente en español diseñada para parejas. Combina una experiencia inicial misteriosa con ambientación navideña, un juego breve sobre la historia de la pareja, un espacio privado continuo (contador en vivo, fechas importantes, galería de recuerdos, cartas desbloqueables y planes pendientes), una sección de sorpresas con ruleta de citas y un panel privado de administración.

---

## Características principales

1. **Inicio — La Experiencia Misteriosa:** Portada navideña luminosa, mensaje personalizado y acceso opcional con código secreto de pareja.
2. **Nuestra Historia — Juego Interactivo:** 6 preguntas o acertijos configurables (con pistas amables) que revelan recuerdos y desbloquean una sorpresa final.
3. **Nuestro Espacio:**
   - Contador de tiempo juntos actualizado segundo a segundo.
   - Calendario de fechas importantes (próximas con cuenta regresiva e historial).
   - Galería de recuerdos con categorías y visor ampliado.
   - Cartas y mensajes (inmediatas y selladas por fecha).
   - Lista de planes pendientes con estado interactivo.
4. **Sorpresas:** Mensajes sorpresa interactivos, cartas desbloqueables y ruleta animada de citas.
5. **Panel Privado de Administración:** Protegido con contraseña para editar recuerdos, fechas, cartas, preguntas, planes, sorpresas, ruleta, código de pareja y temática sin tocar código.
6. **Sistema de Temáticas Extensible:** Incluye la temática **Navidad Luminosa** y una arquitectura desacoplada en `src/themes/themeRegistry.ts` lista para agregar nuevas temporadas (San Valentín, Carnavales, Cumpleaños, Aniversario) sin alterar tus datos.

---

## Ejecución en local

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Crea tu archivo de variables de entorno a partir del ejemplo:
   ```bash
   cp .env.example .env
   ```
   Edita `.env` y define tu contraseña privada en `ADMIN_PASSWORD` (por defecto en pruebas es `navidad2026`).
3. Inicia la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```
4. Abre `http://localhost:3000` en tu navegador.
   - Para entrar al panel privado, pulsa **Acceso privado** al pie de la portada o visita `http://localhost:3000/admin`.

### Comandos útiles

- `npm run build` — Compila la aplicación para producción en `dist/`.
- `npm start` — Ejecuta el servidor completo (`server.ts`) en modo producción.
- `npm run lint` — Verifica los tipos de TypeScript.
- `npm test` — Ejecuta las pruebas unitarias de la lógica principal.

---

## Cómo subirlo a GitHub

1. Descomprime o abre la carpeta del proyecto en tu computadora.
2. Inicializa el repositorio y realiza tu primer commit:
   ```bash
   git init
   git add .
   git commit -m "Versión inicial de Nuestro Pequeño Mundo"
   ```
3. Crea un repositorio nuevo (preferiblemente **privado**) en GitHub, enlázalo y súbelo:
   ```bash
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/nuestro-pequeno-mundo.git
   git push -u origin main
   ```

> **Nota de seguridad:** El archivo `.gitignore` ya excluye `.env*` y `data/*.json` para que tus contraseñas o datos personales locales no se publiquen por accidente si no lo deseas.

---

## Publicar directamente con GitHub Pages (automático)

El repositorio ya incluye el flujo `.github/workflows/deploy.yml` para que **no tengas que compilar nada en tu computadora**:

1. Sube esta carpeta a tu repositorio en GitHub (en la rama `main` o `master`).
2. En tu repositorio de GitHub, entra a **Settings → Pages**.
3. En **Build and deployment → Source**, elige **GitHub Actions**.
4. Listo: GitHub compilará y publicará la página automáticamente en `https://TU-USUARIO.github.io/TU-REPOSITORIO/` cada vez que hagas `push`.

### Sincronización en la nube (celular, PC y GitHub Pages)
La aplicación está conectada a **Firebase Firestore** para que cualquier edición realizada desde el celular o la PC en `/#admin` se sincronice al instante para todos los visitantes sin necesidad de volver a subir archivos:
1. En Firebase Console, entra a **Authentication → Sign-in method** y activa **Correo electrónico/contraseña**.
2. En **Authentication → Users → Add user**, crea tu usuario administrador y contraseña.
3. Abre `/#admin` en la página publicada, inicia sesión con ese usuario y contraseña, y pulsa **Guardar cambios** tras editar cualquier sección.
*(También puedes usar **Exportar JSON** en **General y Temática** para guardar una copia de respaldo en `public/world-data.json`.)*

### Alternativa con servidor Node (Render, Railway, Fly.io o VPS)
Si prefieres que los cambios desde `/admin` se guarden directamente en servidor sin exportar JSON:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Variables de entorno:** `ADMIN_PASSWORD`, `SESSION_SECRET`, `NODE_ENV=production`

---

## Cómo agregar nuevas temáticas en el futuro

Toda la apariencia vive desacoplada en `src/themes/themeRegistry.ts`. Para sumar una nueva temporada:
1. Define un nuevo objeto `ThemeDefinition` con sus colores (`tokens`), nombre y efecto ambiental.
2. Regístralo dentro de `THEME_REGISTRY`.
3. Selecciónalo desde el Panel Privado en **General y Temática** sin modificar tus recuerdos, cartas ni fechas guardadas.
