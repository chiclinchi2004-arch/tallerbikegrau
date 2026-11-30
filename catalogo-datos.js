/* ===========================================================
   DATOS DEL SITIO (los comparten index.html y catalogo.html)
   Acá se configura: WhatsApp, planilla de Google Sheets y productos.
   =========================================================== */

// WhatsApp del negocio: formato internacional, solo números.
// Ejemplo Argentina: 5492611234567
const WHATSAPP = "549XXXXXXXXXX";

function consultar(mensaje) {
  if (WHATSAPP.includes("X")) {
    alert("Primero configurá el número de WhatsApp en el archivo catalogo-datos.js, en la variable WHATSAPP.");
    return;
  }
  window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(mensaje), "_blank");
}

// ------------------------------------------------------------
// PLANILLA DE GOOGLE SHEETS (para que el dueño actualice solo)
// Pegá acá el link de "Publicar en la web" en formato CSV.
// Si lo dejás vacío, se usa la lista CATALOGO de más abajo.
// Columnas de la planilla: nombre, categoria, descripcion, precio, imagen, disponible
// ------------------------------------------------------------
const HOJA_URL = "";

// ------------------------------------------------------------
// PRODUCTOS DE RESPALDO: se usan si no hay planilla o si falla.
//   nombre, categoria, descripcion, precio (ej: "$25.000", o "" para "Consultar"),
//   imagen (ej: "fotos/casco.jpg", o "" para usar el ícono de la categoría).
// Las categorías se crean solas a partir de lo que escribas en "categoria".
// ------------------------------------------------------------
let CATALOGO = [
  { nombre: "Bicicleta mountain bike", categoria: "Bicicletas", descripcion: "Rodados 26, 27.5 y 29.", precio: "", imagen: "" },
  { nombre: "Bicicleta de ruta", categoria: "Bicicletas", descripcion: "Livianas, para asfalto y salidas largas.", precio: "", imagen: "" },
  { nombre: "Bicicleta urbana", categoria: "Bicicletas", descripcion: "Cómodas para el día a día.", precio: "", imagen: "" },
  { nombre: "Bicicleta infantil", categoria: "Bicicletas", descripcion: "Rodados 12 a 20.", precio: "", imagen: "" },
  { nombre: "Casco MTB", categoria: "Cascos y protección", descripcion: "Livianos y ventilados, varios talles.", precio: "", imagen: "" },
  { nombre: "Guantes de ciclismo", categoria: "Cascos y protección", descripcion: "Mejor agarre y menos vibración.", precio: "", imagen: "" },
  { nombre: "Cadenas", categoria: "Transmisión", descripcion: "Para 7, 8, 9, 10, 11 y 12 velocidades.", precio: "", imagen: "" },
  { nombre: "Piñones y cassettes", categoria: "Transmisión", descripcion: "Distintas relaciones y marcas.", precio: "", imagen: "" },
  { nombre: "Cubiertas", categoria: "Ruedas y cubiertas", descripcion: "MTB, ruta y urbanas.", precio: "", imagen: "" },
  { nombre: "Cámaras", categoria: "Ruedas y cubiertas", descripcion: "Todos los rodados y válvulas.", precio: "", imagen: "" },
  { nombre: "Kit de herramientas", categoria: "Herramientas", descripcion: "Llaves allen, desarmadores y más.", precio: "", imagen: "" },
  { nombre: "Bomba de pie", categoria: "Herramientas", descripcion: "Con manómetro, para todo tipo de válvula.", precio: "", imagen: "" },
  { nombre: "Luces delantera y trasera", categoria: "Accesorios", descripcion: "Recargables, para rodar con seguridad.", precio: "", imagen: "" },
  { nombre: "Candados", categoria: "Accesorios", descripcion: "De cable y de U, para cuidar tu bici.", precio: "", imagen: "" }
];

const ICONOS = { "Bicicletas": "🚲", "Cascos y protección": "🪖", "Transmisión": "⚙️", "Ruedas y cubiertas": "🛞", "Herramientas": "🧰", "Accesorios": "🔦" };

const norm = t => String(t == null ? "" : t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function esc(t) {
  return String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function parsearCSV(texto) {
  const filas = [];
  let fila = [], campo = "", enComillas = false;
  texto = texto.replace(/^\uFEFF/, "");
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; } else enComillas = false;
      } else campo += c;
    } else if (c === '"') enComillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo); filas.push(fila); fila = []; campo = "";
    } else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}

function filasAProductos(filas) {
  if (filas.length < 2) return [];
  const enc = filas[0].map(norm);
  const col = (...nombres) => enc.findIndex(h => nombres.includes(h));
  const iN = col("nombre", "producto"), iC = col("categoria"), iD = col("descripcion"),
        iP = col("precio"), iI = col("imagen", "foto"), iV = col("disponible", "stock");
  if (iN < 0) return [];
  const vistas = {}, out = [];
  for (const f of filas.slice(1)) {
    const nombre = (f[iN] || "").trim();
    if (!nombre) continue;
    if (iV >= 0 && ["no", "n", "0", "false", "agotado"].includes(norm(f[iV]))) continue;
    const cat = (iC >= 0 ? (f[iC] || "").trim() : "") || "Otros";
    const k = norm(cat);
    if (!vistas[k]) vistas[k] = cat;
    out.push({
      nombre: nombre,
      categoria: vistas[k],
      descripcion: iD >= 0 ? (f[iD] || "").trim() : "",
      precio: iP >= 0 ? (f[iP] || "").trim() : "",
      imagen: iI >= 0 ? (f[iI] || "").trim() : ""
    });
  }
  return out;
}

function formatearPrecio(v) {
  const t = String(v == null ? "" : v).trim();
  if (!t) return "Consultar";
  if (/^[\d.,]+$/.test(t)) {
    const n = parseFloat(t.replace(/\./g, "").replace(",", "."));
    if (isFinite(n)) return "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 2 });
  }
  return t;
}

function icono(cat) {
  const n = norm(cat);
  for (const k in ICONOS) if (norm(k) === n) return ICONOS[k];
  return "📦";
}

function tarjeta(p) {
  const arte = p.imagen
    ? '<img src="' + esc(p.imagen) + '" alt="' + esc(p.nombre) + '" loading="lazy">'
    : '<span class="emoji">' + icono(p.categoria) + "</span>";
  return '<article class="item"><div class="item-art">' + arte + '</div><div class="item-info">' +
    "<small>" + esc(p.categoria) + "</small><h3>" + esc(p.nombre) + "</h3><p>" + esc(p.descripcion) + "</p>" +
    '<div class="item-foot"><span class="item-price">' + esc(formatearPrecio(p.precio)) + "</span>" +
    '<button class="item-btn" data-nombre="' + esc(p.nombre) + '">Consultar →</button></div></div></article>';
}

// Lee la planilla (si hay link). Si falla, usa lo último que se cargó bien o la lista de respaldo.
async function cargarCatalogo() {
  if (!HOJA_URL) return CATALOGO;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(HOJA_URL, { signal: ctrl.signal, cache: "no-cache" });
    clearTimeout(t);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const lista = filasAProductos(parsearCSV(await r.text()));
    if (!lista.length) throw new Error("La planilla no tiene productos");
    CATALOGO = lista;
    try { localStorage.setItem("grau_catalogo", JSON.stringify(lista)); } catch (e) {}
  } catch (err) {
    console.warn("No se pudo leer la planilla, se usa la lista guardada:", err);
    try {
      const guardada = JSON.parse(localStorage.getItem("grau_catalogo"));
      if (Array.isArray(guardada) && guardada.length) CATALOGO = guardada;
    } catch (e) {}
  }
  return CATALOGO;
}
