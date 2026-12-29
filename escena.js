// Pixel art de la portada. Todo se dibuja aquí, sin imágenes: la superficie con
// la tortuga, el suelo de cada sección, los hallazgos y el esqueleto.
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const oscuro = matchMedia("(prefers-color-scheme: dark)");

  const DIA = {
    cielo: ["#8fd3ee", "#8fd3ee", "#b4e4f0", "#e2f3e4", "#ffeec0"],
    astro: "#ffd24f",
    astroLuz: "#ffe68f",
    nube: "#ffffff",
    nubeSombra: "#cdeaf2",
    lejos: "#8ccfa0",
    lejosLuz: "#a9dfae",
    cerca: "#4faa62",
    cercaLuz: "#6cc06f",
    dino: "#66b486",
    hierba: "#6cc24a",
    hierbaLuz: "#98dc63",
    hierbaSombra: "#3b8a38",
  };
  const NOCHE = {
    cielo: ["#151a3d", "#151a3d", "#232658", "#3d3574", "#6b4a86"],
    astro: "#f6ecc9",
    astroLuz: "#fffaf0",
    nube: "#353a72",
    nubeSombra: "#2a2e62",
    lejos: "#33386f",
    lejosLuz: "#454b88",
    cerca: "#1f4a4f",
    cercaLuz: "#2b6260",
    dino: "#272b5b",
    hierba: "#2f7a4c",
    hierbaLuz: "#4a9c5b",
    hierbaSombra: "#1c5139",
  };
  const SUELOS = {
    tierra: { antes: null, luz: "#6e4a2d", sombra: "#4a2e1a", piedra: "#7d5a3b" },
    arcilla: { antes: "#5b3a22", luz: "#92422a", sombra: "#722e18", piedra: "#a8573a" },
    huevo: { antes: "#87391f", luz: "#7c3837", sombra: "#592223", piedra: "#874341" },
    piedra: { antes: "#6a2b2c", luz: "#523248", sombra: "#361d2f", piedra: "#5c3b52" },
    fondo: { antes: "#42263a", luz: "#2c2039", sombra: "#181020", piedra: "#352745" },
  };

  // --- Utilidades ---------------------------------------------------------
  const azar = (semilla) => () =>
    (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const trama = (x, y, v) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
  const lienzo = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d", { willReadFrequently: w < 400 });
  };
  const caja = (c, color, x, y, w = 1, h = 1) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const elipse = (c, color, cx, cy, rx, ry, filtro) => {
    c.fillStyle = color;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x - cx) / (rx + 0.35);
        const dy = (y - cy) / (ry + 0.35);
        if (dx * dx + dy * dy <= 1 && (!filtro || filtro(x, y, dx, dy)))
          c.fillRect(x, y, 1, 1);
      }
  };
  const linea = (c, color, x0, y0, x1, y1, g = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      caja(
        c,
        color,
        x0 + ((x1 - x0) * i) / n - (g - 1) / 2,
        y0 + ((y1 - y0) * i) / n - (g - 1) / 2,
        g,
        g,
      );
  };
  // Pinta un borde de un píxel alrededor de todo lo dibujado.
  const contorno = (c, color) => {
    const { width: w, height: h } = c.canvas;
    const a = c.getImageData(0, 0, w, h).data;
    const lleno = (x, y) =>
      x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
    c.fillStyle = color;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (
          !lleno(x, y) &&
          (lleno(x - 1, y) || lleno(x + 1, y) || lleno(x, y - 1) || lleno(x, y + 1))
        )
          c.fillRect(x, y, 1, 1);
  };
  const LETRAS = {
    $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
    I: ["111", "010", "010", "010", "010", "010", "111"],
    R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  };
  const texto = (c, color, palabra, x, y, k = 1) => {
    for (const letra of palabra) {
      const filas = LETRAS[letra];
      filas.forEach((fila, j) =>
        [...fila].forEach((b, i) => b === "1" && caja(c, color, x + i * k, y + j * k, k, k)),
      );
      x += (filas[0].length + 1) * k;
    }
  };

  // --- La tortuga ---------------------------------------------------------
  const TW = 121;
  const TH = 66;
  const poligono = (c, color, puntos, filtro) => {
    const xs = puntos.map((p) => p[0]);
    const ys = puntos.map((p) => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++)
      for (let x = Math.min(...xs); x < Math.max(...xs); x++) {
        let dentro = false;
        for (let a = 0, b = puntos.length - 1; a < puntos.length; b = a++) {
          const [x1, y1] = puntos[a];
          const [x2, y2] = puntos[b];
          if (y1 > y + 0.5 !== y2 > y + 0.5 && x + 0.5 < ((x2 - x1) * (y + 0.5 - y1)) / (y2 - y1) + x1)
            dentro = !dentro;
        }
        if (dentro && (!filtro || filtro(x, y))) caja(c, color, x, y);
      }
  };
  const tortuga = (ondas, parpadeo) => {
    const c = lienzo(TW, TH);
    const piel = "#97a352";
    const luz = "#b9c46d";
    const sombra = "#6d7a3a";
    const fondo = "#4f5b2d";
    const linea1 = "#16241a";

    // Patas del otro lado y cola
    poligono(c, fondo, [[35, 46], [46, 46], [45, 60], [35, 60]]);
    poligono(c, fondo, [[57, 46], [68, 46], [67, 60], [57, 60]]);
    poligono(c, sombra, [[14, 43], [14, 50], [3, 53], [8, 47]]);

    // Cuello, con sus pliegues
    const cuello = [[79, 32], [90, 25], [98, 16], [105, 29], [97, 39], [88, 47], [79, 47]];
    poligono(c, piel, cuello);
    poligono(c, sombra, cuello, (x, y) => y > 74 - x * 0.42);
    for (const [a, b, d, e] of [[88, 27, 93, 41], [92, 24, 98, 36], [96, 20, 102, 31]])
      linea(c, sombra, a, b, d, e);

    // Cabeza: cráneo plano, pico y ceja
    const cabeza = [[95, 17], [99, 13], [108, 12], [114, 15], [119, 20], [119, 25], [117, 28], [114, 26], [106, 29], [98, 30]];
    poligono(c, piel, cabeza);
    poligono(c, luz, cabeza, (x, y) => y < 15 || (y < 17 && x < 106));
    poligono(c, sombra, cabeza, (x, y) => y > 25);
    linea(c, linea1, 118, 23, 107, 24);
    linea(c, linea1, 106, 25, 104, 26);
    caja(c, linea1, 117, 19, 1, 1);
    if (parpadeo) caja(c, linea1, 107, 19, 5, 1);
    else {
      caja(c, "#f0c45a", 107, 18, 5, 3);
      caja(c, linea1, 109, 18, 2, 3);
    }
    caja(c, linea1, 106, 17, 7, 1);
    caja(c, sombra, 107, 21, 5, 1);
    for (const [x, y] of [[99, 19], [102, 21], [100, 24], [103, 17]]) caja(c, sombra, x, y, 2, 1);

    // Patas de este lado, con escamas y uñas
    const patas = [
      [[13, 45], [34, 45], [31, 54], [32, 62], [16, 62], [14, 54]],
      [[66, 45], [86, 45], [88, 53], [85, 62], [69, 62], [68, 54]],
    ];
    for (const pata of patas) {
      const izq = pata[0][0];
      poligono(c, piel, pata);
      poligono(c, sombra, pata, (x) => x < izq + 6);
      poligono(c, luz, pata, (x, y) => x > izq + 14 && y > 49 && y < 58 && (x + y) % 5 === 0);
      for (const [x, y] of [[9, 51], [13, 54], [9, 57], [15, 58]]) caja(c, sombra, izq + x, y, 3, 1);
      for (let k = 0; k < 4; k++) caja(c, "#e9ddb4", izq + 5 + k * 4, 60, 2, 2);
    }

    // Caparazón, con las ondas Wi-Fi del logotipo
    const cx = 49;
    const base = 44;
    for (let y = 11; y <= base; y++)
      for (let x = 7; x <= 91; x++) {
        const dx = (x - cx) / 41.4;
        const dy = (base - y) / 33.4;
        if (Math.abs(dx) ** 2.2 + dy ** 2 > 1) continue;
        const brillo = dy * 0.75 - dx * 0.55;
        let color = "#2f7a49";
        if (brillo > 0.66 || (brillo > 0.46 && trama(x, y, (brillo - 0.46) / 0.2))) color = "#4a9a58";
        if (brillo < 0.04 || (brillo < 0.22 && trama(x, y, 1 - (brillo - 0.04) / 0.18))) color = "#1f5839";
        const ox = x - cx;
        const oy = base - 3 - y;
        const d = Math.hypot(ox, oy);
        if (Math.abs(ox) <= oy * 1.12 + 1.5) {
          const onda = d < 4 ? 0 : Math.abs(d - 10.5) < 1.8 ? 1 : Math.abs(d - 18.5) < 1.8 ? 2 : Math.abs(d - 26.5) < 1.8 ? 3 : -1;
          if (onda >= 0) color = onda <= ondas ? "#f3e8c6" : "#5fae68";
        } else {
          // Juntas de las placas, a los lados de la señal
          const grados = (Math.atan2(Math.abs(ox), Math.max(oy, 0.1)) * 180) / Math.PI;
          if (d > 14 && (Math.abs(grados - 55) * d < 42 || Math.abs(grados - 73) * d < 42)) color = "#173f2a";
          if (Math.abs(d - 23) < 0.6 && grados > 55) color = "#173f2a";
        }
        caja(c, color, x, y);
      }
    // Borde de placas
    caja(c, "#8f6b2f", 5, 43, 88, 6);
    caja(c, "#c09a4c", 6, 43, 86, 1);
    caja(c, "#6b4d1f", 5, 47, 88, 2);
    for (let x = 14; x < 92; x += 10) caja(c, "#463114", x, 43, 1, 6);
    contorno(c, linea1);
    return c.canvas;
  };

  const dino = (color, paso) => {
    const c = lienzo(40, 24);
    elipse(c, color, 17, 13, 8, 5);
    linea(c, color, 22, 11, 29, 3, 3);
    caja(c, color, 28, 1, 6, 3);
    linea(c, color, 10, 12, 0, 16, 2);
    for (const [x, d] of [[11, 0], [14, 1], [19, 1], [22, 0]])
      caja(c, color, x + (d ? paso : -paso), 15, 2, 8);
    return c.canvas;
  };

  const nube = (P, w) => {
    const h = Math.round(w * 0.36);
    const c = lienzo(w, h);
    const forma = [[0.24, 0.72, 0.22, 0.28], [0.46, 0.46, 0.22, 0.46], [0.7, 0.62, 0.22, 0.36], [0.86, 0.8, 0.14, 0.2]];
    for (const [x, y, rx, ry] of forma) elipse(c, P.nube, x * w, y * h, rx * w, ry * h);
    c.globalCompositeOperation = "source-atop";
    for (let x = 0; x < w; x++)
      for (let y = Math.round(h * 0.66); y < h; y++)
        if (trama(x, y, (y - h * 0.62) / (h * 0.28))) caja(c, P.nubeSombra, x, y);
    return c.canvas;
  };

  // --- Superficie ---------------------------------------------------------
  const escena = document.querySelector("#escena");
  const boton = document.querySelector("#wifi");
  const saludo = document.querySelector("#saludo");
  let S = null;

  const alturaColina = (x, a, b, c) =>
    a + Math.sin(x / b + c) * a * 0.32 + Math.sin(x / (b * 0.41) + c * 2.3) * a * 0.16;

  const prepararSuperficie = () => {
    const rect = escena.getBoundingClientRect();
    const px = rect.width < 620 ? 3 : 4;
    const W = Math.ceil(rect.width / px);
    const H = Math.ceil(rect.height / px);
    const P = oscuro.matches ? NOCHE : DIA;
    const suelo = H - (rect.width < 860 ? 14 : 20);
    const estrecho = rect.width < 860;
    const tx = estrecho ? Math.round((W - TW) / 2) : Math.round(Math.min(W * 0.76, W / 2 + 92) - TW / 2);
    const sol = { x: tx + 48, y: suelo - (estrecho ? 44 : 54), r: estrecho ? 38 : 52 };
    const f = lienzo(W, H);
    const dado = azar(77);
    const textos = [...escena.parentElement.querySelectorAll("h1, .superficie-texto p")].map((el) => {
      const b = el.getBoundingClientRect();
      return [b.left / px - 2, (b.top - rect.top) / px, b.right / px + 2, (b.bottom - rect.top) / px];
    });

    // Cielo tramado
    const n = P.cielo.length - 1;
    for (let y = 0; y < suelo; y++) {
      const t = (y / suelo) * n;
      const i = Math.min(n - 1, Math.floor(t));
      const v = Math.max(0, Math.min(1, (t - i - 0.3) / 0.4));
      caja(f, P.cielo[i], 0, y, W, 1);
      if (v > 0) for (let x = 0; x < W; x++) if (trama(x, y, v)) caja(f, P.cielo[i + 1], x, y);
    }
    if (P === NOCHE)
      for (let i = 0; i < W * 0.4; i++) {
        const x = dado() * W;
        const y = dado() * suelo * 0.75;
        const color = dado() > 0.7 ? "#ffffff" : "#8f93cf";
        if (textos.every((b) => x < b[0] || x > b[2] || y < b[1] || y > b[3])) caja(f, color, x, y);
      }

    // Sol o luna
    elipse(f, P.astro, sol.x, sol.y, sol.r, sol.r);
    elipse(f, P.astroLuz, sol.x, sol.y, sol.r, sol.r, (x, y, dx, dy) => trama(x, y, -dy * 0.8 - dx * 0.4));
    if (P === NOCHE)
      for (const [dx, dy, r] of [[-28, -22, 6], [18, -34, 4], [30, -8, 7], [-8, -38, 3]])
        elipse(f, "#ddd0a4", sol.x + dx, sol.y + dy, r, r * 0.8);

    // Colinas
    const lejos = (x) => Math.round(suelo - alturaColina(x, estrecho ? 20 : 27, 47, 1.1));
    const cerca = (x) => Math.round(suelo - alturaColina(x, 12, 31, 4));
    const delante = lienzo(W, H);
    for (let x = 0; x < W; x++) {
      const y1 = lejos(x);
      caja(f, P.lejos, x, y1, 1, suelo - y1);
      caja(f, P.lejosLuz, x, y1, 1, 2);
      const y2 = cerca(x);
      caja(delante, P.cerca, x, y2, 1, suelo - y2);
      caja(delante, P.cercaLuz, x, y2, 1, 2);
      for (let y = y2 + 2; y < y2 + 7; y++) if (trama(x, y, 1 - (y - y2) / 7)) caja(delante, P.cercaLuz, x, y);
    }

    // Hierba y tierra
    caja(delante, SUELOS.tierra.sombra, 0, suelo, W, H);
    caja(delante, "#5b3a22", 0, suelo + 7, W, H);
    for (let x = 0; x < W; x++) {
      const largo = 4 + Math.round(Math.sin(x * 0.9) + dado() * 3);
      caja(delante, P.hierba, x, suelo, 1, largo);
      caja(delante, P.hierbaLuz, x, suelo, 1, 1);
      caja(delante, P.hierbaSombra, x, suelo + largo, 1, 1);
      if (dado() > 0.8) {
        const alto = 1 + Math.floor(dado() * 4);
        caja(delante, dado() > 0.5 ? P.hierba : P.hierbaSombra, x, suelo - alto, 1, alto);
      }
    }
    for (let i = 0; i < W / 26; i++) {
      const x = Math.round(dado() * W);
      const color = ["#fff1d2", "#ffcf4a", "#f38a6b"][i % 3];
      caja(delante, P.hierbaSombra, x, suelo - 4, 1, 4);
      caja(delante, color, x - 1, suelo - 6, 3, 1);
      caja(delante, color, x, suelo - 7, 1, 3);
    }

    S = {
      px, W, H, P, suelo, fondo: f.canvas, delante: delante.canvas, lejos,
      tx, ty: suelo - TH + 6,
      nubes: (estrecho
        ? [[0.03, suelo - 74, 34, 0.5], [0.72, suelo - 92, 34, 0.7]]
        : [[0.75, suelo * 0.06, 76, 0.5], [0.9, suelo * 0.32, 50, 0.7], [0.03, suelo * 0.71, 38, 0.9]]
      ).map(([x, y, w, v]) => ({ x: x * W, y, v, img: nube(P, w) })),
      dinos: [dino(P.dino, 0), dino(P.dino, 1)],
      wifi: [0, 1, 2, 3].map((o) => tortuga(o, false)),
      parpadeo: tortuga(3, true),
    };
    escena.width = W;
    escena.height = H;
    Object.assign(boton.style, {
      left: `${S.tx * px}px`, top: `${(S.ty + 4) * px}px`, width: `${TW * px}px`, height: `${(TH - 6) * px}px`,
    });
    Object.assign(saludo.style, {
      left: `${Math.min((S.tx + 90) * px, rect.width - 150)}px`, top: `${(S.ty + 8) * px}px`,
    });
  };

  const pintarSuperficie = (t) => {
    const c = escena.getContext("2d");
    const s = t / 1000;
    c.drawImage(S.fondo, 0, 0);
    for (const n of S.nubes)
      c.drawImage(n.img, Math.round(n.x + Math.sin(s * 0.12 * n.v) * 9), Math.round(n.y));
    const recorrido = S.W + 60;
    const dx = Math.round(((S.W * 0.46 + s * 1.6) % recorrido) - 40);
    const suelo = S.lejos(Math.max(0, Math.min(S.W - 1, dx + 17)));
    c.drawImage(S.dinos[quieto.matches ? 0 : Math.floor(s * 1.6) % 2], dx, suelo - 21);
    c.drawImage(S.delante, 0, 0);
    // La señal sube por el caparazón y se queda completa un rato.
    const fase = s % 5;
    const ondas = quieto.matches ? 3 : fase < 0.35 ? 0 : fase < 0.7 ? 1 : fase < 1.05 ? 2 : 3;
    const cierra = !quieto.matches && ((s + 1.4) % 4.3 < 0.16 || (s + 1.1) % 11 < 0.14);
    c.drawImage(cierra ? S.parpadeo : S.wifi[ondas], S.tx, S.ty);
  };

  const FRASES = ["Los dinosaurios existen :D", "Me llamo Wifi"];
  let frase = 0;
  let espera = 0;
  boton.addEventListener("click", () => {
    saludo.textContent = FRASES[frase++ % FRASES.length];
    saludo.classList.add("visible");
    clearTimeout(espera);
    espera = setTimeout(() => saludo.classList.remove("visible"), 3500);
  });

  // --- Suelos -------------------------------------------------------------
  const pintarSuelo = (el) => {
    const tipo = el.dataset.suelo;
    const T = SUELOS[tipo];
    const rect = el.getBoundingClientRect();
    const px = rect.width < 620 ? 3 : 4;
    const W = (el.width = Math.ceil(rect.width / px));
    const H = (el.height = Math.ceil(rect.height / px));
    const c = el.getContext("2d");
    const dado = azar(tipo.length * 7919 + 13);
    const textos = [...el.parentElement.querySelectorAll("h2, p, dl, .acciones, .pieza, .esqueleto, nav")].map((t) => {
      const b = t.getBoundingClientRect();
      return [(b.left - rect.left) / px, (b.top - rect.top) / px, (b.right - rect.left) / px, (b.bottom - rect.top) / px];
    });
    const libre = (x, y, r) =>
      textos.every(([a, b, d, e]) => x + r < a - 2 || x - r > d + 2 || y + r < b - 2 || y - r > e + 2);
    // Motas en todo el suelo y piedras solo donde no hay texto
    for (let i = 0; i < (W * H) / 210; i++)
      caja(c, dado() > 0.5 ? T.luz : T.sombra, dado() * W, dado() * H, 1 + dado() * 2, 1);
    for (let i = 0; i < (W * H) / 1300; i++) {
      const x = dado() * W;
      const y = 14 + dado() * (H - 20);
      const r = 2 + dado() * 6;
      if (!libre(x, y, r)) continue;
      elipse(c, T.sombra, x, y + 1, r, r * 0.62);
      elipse(c, T.piedra, x, y, r, r * 0.6);
      elipse(c, T.luz, x, y, r, r * 0.6, (a, b, dx, dy) => dy > 0.1 || dx > 0.5);
    }
    if (!T.antes) return;
    // Borde con el estrato de arriba
    let alto = 6;
    for (let x = 0; x < W; x++) {
      if (dado() > 0.55) alto = Math.max(2, Math.min(11, alto + Math.round(dado() * 4 - 2)));
      caja(c, T.antes, x, 0, 1, alto);
      caja(c, T.sombra, x, alto, 1, 2);
      if (dado() > 0.93) caja(c, T.antes, x, alto + 4 + dado() * 4, 2, 1);
    }
  };

  // --- Hallazgos ----------------------------------------------------------
  const monton = (c, color, luz, sombra, W, H, alto, semilla) => {
    const dado = azar(semilla);
    for (let x = 0; x < W; x++) {
      const t = Math.sin((x / W) * Math.PI);
      const h = Math.round(alto * Math.pow(t, 0.7) + Math.sin(x / 5) * 1.5 + Math.sin(x / 13 + 2) * 2);
      if (h <= 0) continue;
      caja(c, color, x, H - h, 1, h);
      caja(c, luz, x, H - h, 1, 1);
      if (dado() > 0.6) caja(c, luz, x, H - h + 2 + dado() * h, 2, 1);
      if (dado() > 0.6) caja(c, sombra, x, H - h + 2 + dado() * h, 2, 1);
    }
  };
  // Hueco excavado, detrás de cada pieza.
  const cueva = (c, color, borde, W, H, semilla) => {
    const pieza = lienzo(W, H);
    pieza.drawImage(c.canvas, 0, 0);
    c.clearRect(0, 0, W, H);
    const dado = azar(semilla);
    const giro = dado() * 6;
    for (const [tono, m] of [[borde, 0], [color, 3]])
      for (let y = m; y < H; y++)
        for (let x = m; x < W - m; x++) {
          const a = Math.atan2(y - H / 2, x - W / 2);
          const ruido = 1 + Math.sin(a * 5 + giro) * 0.03 + Math.sin(a * 11 + giro * 2) * 0.025;
          const dx = Math.abs(x - W / 2) / ((W / 2 - m) * 0.95 * ruido);
          const dy = Math.abs(y - H / 2) / ((H / 2 - m) * 0.95 * ruido);
          if (dx ** 3.2 + dy ** 3.2 <= 1) caja(c, tono, x, y);
        }
    c.drawImage(pieza.canvas, 0, 0);
  };
  const PIEZAS = {
    telefono(c) {
      const o = "#1b1310";
      caja(c, "#4a5068", 34, 5, 66, 120);
      caja(c, "#7a829e", 34, 5, 2, 120);
      caja(c, "#2f3347", 97, 5, 3, 120);
      caja(c, "#23263a", 38, 10, 58, 108);
      caja(c, "#e9f0e0", 40, 20, 54, 98);
      caja(c, "#2f7d5b", 40, 12, 54, 10);
      elipse(c, "#bfe5b4", 46, 16.5, 3, 3);
      caja(c, "#d9f0cf", 52, 15, 20, 1);
      caja(c, "#9fd0a8", 52, 18, 12, 1);
      const globo = (x, y, w, h, propio, lineas) => {
        caja(c, propio ? "#a9d8a0" : "#c9d2c0", x, y + 1, w, h);
        caja(c, propio ? "#c4ecb8" : "#ffffff", x, y, w, h);
        caja(c, propio ? "#c4ecb8" : "#ffffff", propio ? x + w : x - 1, y, 1, 2);
        lineas.forEach((l, i) => caja(c, "#61705f", x + 3, y + 3 + i * 3, l, 1));
      };
      globo(43, 26, 33, 12, false, [26, 18, 21]);
      globo(62, 42, 29, 9, true, [22, 14]);
      globo(43, 55, 20, 6, false, [13]);
      globo(43, 92, 30, 9, false, [23, 16]);
      globo(66, 105, 25, 7, true, [17]);
      // Grieta del cristal
      for (const [a, b, x, y] of [[94, 20, 86, 27], [86, 27, 88, 33], [86, 27, 78, 24], [88, 33, 82, 38]])
        linea(c, "#aab7a4", a, b, x, y);
      // Lupa sobre el hueco
      const lx = 82;
      const ly = 75;
      linea(c, o, lx + 17, ly + 17, lx + 47, ly + 45, 11);
      linea(c, "#a65a2c", lx + 18, ly + 18, lx + 46, ly + 44, 8);
      linea(c, "#cf8145", lx + 19, ly + 15, lx + 46, ly + 41, 2);
      elipse(c, o, lx, ly, 26, 26);
      elipse(c, "#f0b429", lx, ly, 25, 25);
      elipse(c, "#ffe08a", lx, ly, 25, 25, (x, y, dx, dy) => dx + dy < -0.7);
      elipse(c, o, lx, ly, 21, 21);
      elipse(c, "#f6fbec", lx, ly, 20, 20);
      for (let i = 0; i < 28; i += 4) {
        caja(c, "#a5531a", lx - 14 + i, ly - 10, 2, 1);
        caja(c, "#a5531a", lx - 14 + i, ly + 10, 2, 1);
      }
      for (let i = 0; i < 20; i += 4) {
        caja(c, "#a5531a", lx - 15, ly - 9 + i, 1, 2);
        caja(c, "#a5531a", lx + 14, ly - 9 + i, 1, 2);
      }
      texto(c, "#a5531a", "?", lx - 5, ly - 7, 2);
      contorno(c, o);
      cueva(c, "#3a2212", "#4a2e1a", 150, 130, 41);
      monton(c, "#5b3a22", "#7d5a3b", "#4a2e1a", 150, 130, 18, 41);
    },
    papelera(c) {
      const o = "#26100a";
      const hoja = (x, y, nombre, k, color) => {
        const w = 34;
        const h = 42;
        caja(c, "#d9c6a4", x + 2, y + 2, w, h);
        caja(c, "#fff6e2", x, y, w, h);
        for (let i = 0; i < 8; i++) caja(c, "#d9c6a4", x + w - 8, y + i, 8 - (7 - i), 1);
        texto(c, color, nombre, x + 5, y + 8, k);
        for (let i = 0; i < 4; i++) caja(c, "#cdb891", x + 5, y + 27 + i * 3, [24, 19, 22, 12][i], 1);
      };
      // Hoja que asoma y cesto
      caja(c, "#e8d8b8", 24, 28, 22, 30);
      caja(c, "#fff6e2", 21, 26, 22, 30);
      for (let i = 0; i < 5; i++) caja(c, "#cdb891", 24, 30 + i * 4, [15, 11, 14, 9, 13][i], 1);
      for (let y = 0; y < 72; y++) {
        const m = Math.round((y / 72) * 7);
        caja(c, "#a9bccb", 7 + m, 46 + y, 58 - m * 2, 1);
        caja(c, "#cfdde7", 7 + m, 46 + y, 5, 1);
        caja(c, "#7f94a6", 58 - m, 46 + y, 7, 1);
      }
      for (let i = 0; i < 6; i++) linea(c, "#7f94a6", 15 + i * 8.4, 56, 18.5 + i * 7, 114, 2);
      caja(c, "#dfe9f0", 4, 42, 64, 7);
      caja(c, "#8fa4b5", 4, 47, 64, 2);
      hoja(78, 14, "$I", 2, "#a53a17");
      hoja(108, 70, "$R", 2, "#1f5a78");
      contorno(c, o);
      // Vínculo entre las dos hojas
      for (const [x, y] of [[116, 32], [121, 34], [125, 38], [127, 43], [128, 49], [128, 55], [128, 61]]) {
        caja(c, o, x - 1, y - 1, 4, 4);
        caja(c, "#ffcf4a", x, y, 2, 2);
      }
      cueva(c, "#571f0f", "#6b2a15", 150, 130, 97);
      monton(c, "#87391f", "#a8573a", "#722e18", 150, 130, 20, 97);
    },
    huevo(c) {
      const cx = 35;
      for (let y = 6; y < 58; y++) {
        const t = (y - 6) / 52;
        const u = t * 2 - 1;
        const r = 18.5 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 + u * 0.17);
        for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
          const l = (x - cx) / 20 + t * 0.8;
          caja(c, l > 0.95 || (l > 0.7 && trama(x, y, (l - 0.7) * 4)) ? "#d8b98a" : "#fbe7bf", x, y);
        }
      }
      for (const [x, y, r] of [[27, 40, 4], [44, 44, 3], [30, 17, 3], [42, 14, 2], [36, 50, 3], [21, 31, 2]])
        elipse(c, "#c9764f", x, y, r, r * 0.8);
      // Grieta con dos ojos
      const g = [[17, 30], [22, 26], [26, 30], [31, 25], [36, 29], [41, 24], [46, 28], [53, 25]];
      for (let i = 0; i < g.length - 1; i++) {
        linea(c, "#2a1012", g[i][0], g[i][1], g[i + 1][0], g[i + 1][1], 2);
        linea(c, "#2a1012", g[i][0], g[i][1] + 6, g[i + 1][0], g[i + 1][1] + 5, 2);
      }
      for (let i = 1; i < g.length - 2; i++) caja(c, "#2a1012", g[i][0], Math.min(g[i][1], g[i + 1][1]) + 2, g[i + 1][0] - g[i][0], 7);
      caja(c, "#ffcf4a", 28, 29, 4, 4);
      caja(c, "#ffcf4a", 38, 29, 4, 4);
      caja(c, "#2a1012", 30, 30, 2, 3);
      caja(c, "#2a1012", 40, 30, 2, 3);
      contorno(c, "#2a1012");
      cueva(c, "#421518", "#541d1f", 70, 64, 55);
      monton(c, "#6a2b2c", "#874341", "#592223", 70, 64, 15, 55);
    },
  };

  // --- Esqueleto ----------------------------------------------------------
  const esqueleto = document.querySelector("#esqueleto");
  const pintarEsqueleto = () => {
    const ancho = esqueleto.clientWidth;
    const px = ancho < 620 ? 2 : ancho < 1000 ? 3 : 4;
    const W = Math.ceil(ancho / px);
    const k = Math.min(1.12, (W - 16) / 306);
    const H = Math.ceil(108 * k);
    esqueleto.width = W;
    esqueleto.height = H;
    const c = esqueleto.getContext("2d");
    const x0 = (W - 306 * k) / 2;
    const X = (x) => x0 + x * k;
    const Y = (y) => (y + 4) * k;
    const g = (v) => Math.max(1, Math.round(v * k));
    const HUESO = "#f3e3bf";
    const SOMBRA = "#c2a57c";
    const LEJOS = "#8d7466";

    const puntos = [[2, 84], [28, 78], [58, 62], [88, 46], [114, 38], [150, 33], [184, 38], [210, 40], [232, 30], [252, 16], [272, 9], [282, 9]];
    const columna = [];
    for (let i = 0; i < puntos.length - 1; i++) {
      const [a, b, d, e] = [puntos[i - 1] ?? puntos[i], puntos[i], puntos[i + 1], puntos[i + 2] ?? puntos[i + 1]];
      for (let j = 0; j < 40; j++) {
        const t = j / 40;
        const q = (m) => 0.5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t * t * t);
        columna.push([q(0), q(1)]);
      }
    }
    const hueso = (color, sombra, x1, y1, x2, y2, grueso) => {
      linea(c, sombra, X(x1) + 1, Y(y1), X(x2) + 1, Y(y2), g(grueso));
      linea(c, color, X(x1), Y(y1), X(x2), Y(y2), g(grueso));
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        elipse(c, sombra, X(x) + 1, Y(y) + 1, grueso * 0.85 * k, grueso * 0.75 * k);
        elipse(c, color, X(x), Y(y), grueso * 0.85 * k, grueso * 0.75 * k);
      }
    };
    const pata = (color, sombra, [x1, y1], [x2, y2], [x3, y3]) => {
      hueso(color, sombra, x1, y1, x2, y2, 4.6);
      hueso(color, sombra, x2, y2, x3, y3, 3.6);
      for (let i = 0; i < 3; i++) hueso(color, sombra, x3 + 1 + i * 3, y3 + 4, x3 + 3 + i * 3.6, y3 + 7, 2);
    };
    pata(LEJOS, "#6d5852", [122, 48], [131, 70], [125, 90]);
    pata(LEJOS, "#6d5852", [192, 50], [201, 70], [196, 90]);

    // Vértebras, con sus costillas
    for (const [x, y] of columna) caja(c, SOMBRA, X(x) - 1, Y(y) - 1, 2, g(2.2));
    let recorrido = 99;
    let previo = columna[0];
    for (const p of columna) {
      recorrido += Math.hypot(p[0] - previo[0], p[1] - previo[1]);
      previo = p;
      const [x, y] = p;
      const r = x < 88 ? 1.4 + (x / 88) * 1.8 : x < 206 ? 3.3 : 3.1 - ((x - 206) / 80) * 1.2;
      if (recorrido < r * 2 + 1.5) continue;
      recorrido = 0;
      const espina = x > 60 && x < 214 ? 1.5 + 4.5 * Math.sin(((x - 60) / 154) * Math.PI) : 1;
      caja(c, SOMBRA, X(x) - g(1.4), Y(y - r - espina), g(3), g(espina) + 2);
      caja(c, HUESO, X(x) - g(1.4), Y(y - r - espina), g(2), g(espina) + 2);
      if (x > 126 && x < 186) {
        const largo = 20 + 15 * Math.sin(((x - 118) / 76) * Math.PI);
        for (let j = 0; j <= largo; j++) {
          const t = j / largo;
          const rx = x - Math.sin(t * Math.PI * 0.86) * 7 + t * 2;
          caja(c, SOMBRA, X(rx) + 1, Y(y + 3 + j), g(1.8), g(1) + 1);
          caja(c, HUESO, X(rx), Y(y + 3 + j), g(1.8), g(1) + 1);
        }
      }
      elipse(c, SOMBRA, X(x), Y(y) + 1, (r + 0.4) * k, r * k);
      elipse(c, HUESO, X(x), Y(y), r * k, r * 0.86 * k);
    }
    // Cadera, omóplato y patas de este lado
    elipse(c, SOMBRA, X(113), Y(45), 11 * k, 7.6 * k);
    elipse(c, HUESO, X(112), Y(44), 10.4 * k, 7 * k);
    elipse(c, "#20162a", X(112), Y(45), 3 * k, 2.6 * k);
    hueso(HUESO, SOMBRA, 178, 38, 187, 52, 5);
    pata(HUESO, SOMBRA, [111, 48], [103, 70], [108, 90]);
    pata(HUESO, SOMBRA, [186, 52], [179, 71], [184, 90]);
    // Cráneo
    elipse(c, SOMBRA, X(289), Y(10), 8 * k, 6.4 * k);
    elipse(c, HUESO, X(288), Y(9), 8 * k, 6 * k);
    caja(c, HUESO, X(290), Y(7), 14 * k, 6 * k);
    caja(c, SOMBRA, X(290), Y(12.4), 14 * k, g(1));
    for (let i = 0; i < 5; i++) caja(c, HUESO, X(293 + i * 2.4), Y(13), g(1.2), g(1.8));
    linea(c, SOMBRA, X(285), Y(15), X(302), Y(18), g(2.6));
    linea(c, HUESO, X(285), Y(14.4), X(302), Y(17), g(2.2));
    elipse(c, "#20162a", X(289), Y(8), 2.7 * k, 2.4 * k);
    caja(c, "#20162a", X(299), Y(8), g(2), g(1.6));
    contorno(c, "#3a2a49");
    contorno(c, "#2c2039");
  };

  // --- Puesta en marcha ---------------------------------------------------
  const pintarTodo = () => {
    prepararSuperficie();
    pintarSuperficie(4000);
    document.querySelectorAll("[data-suelo]").forEach(pintarSuelo);
    if (esqueleto) pintarEsqueleto();
  };
  for (const el of document.querySelectorAll("[data-pieza]")) PIEZAS[el.dataset.pieza](el.getContext("2d"));
  pintarTodo();
  document.fonts?.ready.then(pintarTodo);

  let anchoPrevio = 0;
  let pendiente = 0;
  const medida = new ResizeObserver(() => {
    const clave = document.body.clientWidth * 1e5 + document.body.clientHeight;
    if (clave === anchoPrevio) return;
    anchoPrevio = clave;
    clearTimeout(pendiente);
    pendiente = setTimeout(pintarTodo, 120);
  });
  medida.observe(document.body);
  oscuro.addEventListener("change", pintarTodo);

  let visible = true;
  const vista = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  vista.observe(escena);
  let ultimo = 0;
  const bucle = (t) => {
    if (visible && !quieto.matches && t - ultimo > 90) {
      ultimo = t;
      pintarSuperficie(t + 4000);
    }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
})();
