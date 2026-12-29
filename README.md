# wifituga

Portal público de herramientas y proyectos independientes creados por Manuel Zambrano, **wifituga**.

## Herramientas

### Watuy

Analizador forense de mensajería para Windows: chats de WhatsApp y Microsoft Teams, e historial de llamadas. Trabaja sobre copias verificadas y genera informes reproducibles.

- [Conocer Watuy](https://wifituga.github.io/watuy-downloads/)
- [Descargar la versión estable](https://github.com/wifituga/watuy-downloads/releases/latest)

### Tachuy

Analizador forense de la Papelera de Reciclaje de Windows ($I, $R, INFO2). Correlaciona
metadato y contenido recuperado y nunca inventa una fecha o ruta original que no pueda confirmar.

- [Conocer Tachuy](https://wifituga.github.io/tachuy-downloads/)
- [Descargar la versión estable](https://github.com/wifituga/tachuy-downloads/releases/latest)

## Cómo está hecho el portal

HTML, CSS y JavaScript sin dependencias ni compilación.

- `escena.js` dibuja todo el pixel art: la superficie, el suelo de cada sección, los hallazgos y el esqueleto. De día o de noche según el tema del sistema.
- `app.js` pone al día las versiones. La de Watuy es la más nueva entre `latest.json` y `publicada.json`, en `watuy-downloads/watuy/`.
- `assets/portada.png` es la imagen que se ve al compartir el enlace.

Para añadir una herramienta, copia una sección `estrato` de `index.html` y dibuja su pieza en `PIEZAS`, dentro de `escena.js`.

Tipografías: Jersey 10 y Atkinson Hyperlegible Next, con licencia SIL Open Font License 1.1.

## Enlaces

- [Portal](https://wifituga.github.io/)
- [Perfil de GitHub](https://github.com/wifituga)

© 2026 Manuel Zambrano — by wifituga.
