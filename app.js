// Versión publicada de cada herramienta. El HTML ya trae un valor y un enlace
// que funcionan; esto solo los pone al día.
(() => {
  const poner = (nombre, version) => {
    if (!/^\d+\.\d+\.\d+$/.test(version)) return;
    for (const el of document.querySelectorAll(`[data-version="${nombre}"]`))
      el.textContent = version;
  };

  // Watuy publica sus datos en dos archivos: latest.json, que también lee la
  // aplicación, y publicada.json, para las versiones subidas a mano. Vale la más nueva.
  const leer = (archivo) =>
    fetch(`/watuy-downloads/watuy/${archivo}`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  const orden = (m) =>
    String(m?.version ?? "0")
      .split(".")
      .reduce((total, parte) => total * 1000 + Number(parte), 0);
  Promise.all([leer("latest.json"), leer("publicada.json")])
    .then(([firmada, manual]) => (orden(manual) > orden(firmada) ? manual : firmada))
    .then((m) => {
      poner("watuy", String(m.version));
      const url = m.platforms?.["windows-x86_64"]?.url ?? "";
      if (url.startsWith("https://github.com/wifituga/watuy-downloads/releases/download/"))
        document.querySelector('[data-descarga="watuy"]').href = url;
    })
    .catch(() => {});

  const CLAVE = "tachuy-version";
  const guardada = sessionStorage.getItem(CLAVE);
  if (guardada) poner("tachuy", guardada);
  else
    fetch("https://api.github.com/repos/wifituga/tachuy-downloads/releases/latest")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((release) => {
        const version = String(release.tag_name).replace(/^v/, "");
        poner("tachuy", version);
        sessionStorage.setItem(CLAVE, version);
      })
      .catch(() => {});
})();
