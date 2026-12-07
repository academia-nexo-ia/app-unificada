// ===== Academia Nexo IA · app.js =====
// SPA: login -> dashboard (4 productos) -> simulador.
// Auth + acceso por Firestore. NUNCA usar la palabra "quiz": siempre "simulador".

import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ---------- Config ----------
const ADMIN_UIDS = ["dCNgmvvNeVhjkbkcgL7Q0IReFLw2", "g59fJDu0Zie2s7YZFlVCXlI3mzp2"];

const HOTMART_MAESTRO = "https://pay.hotmart.com/X106434037V";
const MPAGO_INGLES = "https://mpago.la/11Pjx7R";

const MESES_INFO = {
  1: "Septiembre", 2: "Octubre", 3: "Noviembre", 4: "Diciembre",
  5: "Enero", 6: "Febrero", 7: "Marzo", 8: "Abril", 9: "Mayo"
};

// Bancos de preguntas por producto (rutas relativas, sin "/" inicial).
// Cada archivo JSON usa el esquema del fuente: { preguntas: [ {pregunta, options{A-D}, correctAnswer, explanation, topic} ] }
const SIMULADORES = {
  maestro: { titulo: "Maestro de Bolsillo", banks: ["data/matematicas_mes1.json"] },
  exani:   { titulo: "Simulador EXANI-I",   banks: ["data/exani_i.json"] },
  ingles:  { titulo: "Simulador Inglés",    banks: ["data/ingles.json"] },
  reto:    { titulo: "Reto de Materias",    banks: ["data/reto_materias.json"] }
};

// ---------- Estado ----------
let userData = null;   // snapshot de Firestore
let isAdmin = false;
let currentSim = null; // { questions, index, score, answered }

// ---------- Helpers DOM ----------
const $ = (id) => document.getElementById(id);
function show(viewId) {
  ["view-login", "view-loading", "view-dashboard", "view-simulator"].forEach((v) =>
    $(v).classList.add("hidden")
  );
  $(viewId).classList.remove("hidden");
}

// ---------- Login ----------
async function iniciarSesion() {
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  const err = $("login-error");
  const loading = $("login-loading");
  err.style.display = "none";
  $("login-aviso").style.display = "none";
  loading.style.display = "block";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged toma el control de la navegación.
  } catch (e) {
    if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(e.code)) {
      err.textContent = "Correo o contraseña incorrectos.";
    } else if (e.code === "auth/too-many-requests") {
      err.textContent = "Demasiados intentos. Espera unos minutos o usa \"¿Olvidaste tu contraseña?\".";
    } else {
      err.textContent = "Error al iniciar sesión. Intenta de nuevo.";
    }
    err.style.display = "block";
  }
  loading.style.display = "none";
}

async function recuperarContrasena() {
  const email = $("email").value.trim().toLowerCase();
  const err = $("login-error");
  const aviso = $("login-aviso");
  err.style.display = "none";
  aviso.style.display = "none";
  if (!email) {
    err.textContent = "Escribe primero tu correo electrónico arriba y luego da clic en \"¿Olvidaste tu contraseña?\".";
    err.style.display = "block";
    return;
  }
  try {
    auth.languageCode = "es";
    await sendPasswordResetEmail(auth, email);
    aviso.textContent = "Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva. Revisa tu bandeja y la carpeta de spam.";
    aviso.style.display = "block";
  } catch (e) {
    if (e.code === "auth/invalid-email") {
      err.textContent = "El correo no es válido. Revísalo e intenta de nuevo.";
    } else if (e.code === "auth/too-many-requests") {
      err.textContent = "Demasiados intentos. Espera unos minutos e intenta de nuevo.";
    } else {
      err.textContent = "No se pudo enviar el correo. Intenta de nuevo en unos minutos.";
    }
    err.style.display = "block";
  }
}

async function cerrarSesion() {
  await signOut(auth);
}

// ---------- Acceso / permisos ----------
function tieneMeses(data) {
  const meses = [...new Set([...(data?.meses_acceso || []), ...(data?.meses || [])])];
  return meses.sort((a, b) => a - b);
}

function productoContiene(data, clave) {
  const p = (data?.producto || "").toLowerCase();
  return p.includes(clave);
}

function accesoProductos(data) {
  const meses = tieneMeses(data);
  return {
    maestro: isAdmin || meses.length > 0,
    exani: isAdmin || productoContiene(data, "exani_i"),
    ingles: isAdmin || productoContiene(data, "ingles"),
    reto: isAdmin || productoContiene(data, "reto_de_materias"),
    meses
  };
}

// ---------- Dashboard ----------
function renderDashboard(user) {
  const acc = accesoProductos(userData);
  $("welcome-msg").textContent = `Hola, ${user.email}. Estos son tus productos.`;

  // Maestro de Bolsillo
  const sm = $("state-maestro");
  if (acc.maestro) {
    const chips = (acc.meses.length ? acc.meses : [1, 2, 3, 4, 5, 6, 7, 8, 9])
      .map((m) => `<span class="chip">${MESES_INFO[m] || "Mes " + m}</span>`).join("");
    sm.innerHTML = `<div class="meses-chips">${chips}</div>
      <button class="btn btn-primary" data-open="maestro">Abrir simulador</button>`;
  } else {
    sm.innerHTML = `<span class="badge badge-lock">Sin acceso</span>
      <a class="btn btn-outline btn-block" href="${HOTMART_MAESTRO}" target="_blank" rel="noopener">Ver planes en Hotmart</a>`;
  }

  renderSimpleProduct("exani", acc.exani, "exani", null);
  renderSimpleProduct("ingles", acc.ingles, "ingles", MPAGO_INGLES);
  renderSimpleProduct("reto", acc.reto, "reto", null);

  show("view-dashboard");
}

function renderSimpleProduct(stateId, hasAccess, key, buyUrl) {
  const el = $("state-" + stateId);
  if (hasAccess) {
    el.innerHTML = `<span class="badge badge-ok">Tienes acceso</span>
      <button class="btn btn-primary btn-block" data-open="${key}">Abrir simulador</button>`;
  } else if (buyUrl) {
    el.innerHTML = `<span class="badge badge-lock">Sin acceso</span>
      <a class="btn btn-outline btn-block" href="${buyUrl}" target="_blank" rel="noopener">Comprar acceso</a>`;
  } else {
    el.innerHTML = `<span class="badge badge-lock">Sin acceso</span>`;
  }
}

// ---------- Simulador ----------
async function abrirSimulador(key) {
  const cfg = SIMULADORES[key];
  if (!cfg) return;
  $("sim-title").textContent = cfg.titulo;
  show("view-simulator");
  $("sim-progress-wrap").classList.add("hidden");
  $("sim-question").classList.add("hidden");
  $("sim-results").classList.add("hidden");

  let questions = [];
  try {
    questions = await cargarPreguntas(cfg.banks);
  } catch (e) {
    // sin banco disponible
  }

  if (!questions.length) {
    $("sim-results").classList.remove("hidden");
    $("results-icon").textContent = "📭";
    $("results-title").textContent = "Aún no hay preguntas";
    $("results-score").textContent = "";
    $("results-msg").textContent = "Este simulador todavía no tiene preguntas cargadas. Pronto estarán disponibles.";
    return;
  }

  currentSim = { questions, index: 0, score: 0, answered: false };
  $("sim-progress-wrap").classList.remove("hidden");
  $("sim-results").classList.add("hidden");
  renderPregunta();
}

async function cargarPreguntas(banks) {
  const todas = [];
  for (const file of banks) {
    try {
      const res = await fetch(file);
      if (!res.ok) continue;
      const json = await res.json();
      const lista = json.preguntas || [];
      lista.forEach((q) => todas.push(q));
    } catch (e) {
      /* banco no disponible, se omite */
    }
  }
  return todas;
}

function renderPregunta() {
  const q = currentSim.questions[currentSim.index];
  const total = currentSim.questions.length;
  currentSim.answered = false;

  $("sim-counter").textContent = `Pregunta ${currentSim.index + 1} de ${total}`;
  $("sim-score").textContent = `Aciertos: ${currentSim.score}`;
  $("sim-fill").style.width = `${(currentSim.index / total) * 100}%`;
  $("sim-topic").textContent = q.topic || q.subject || "Pregunta";
  $("sim-question-text").textContent = q.pregunta;

  const box = $("sim-options");
  box.innerHTML = "";
  const keys = Object.keys(q.options || {});
  keys.forEach((k) => {
    const b = document.createElement("button");
    b.className = "option";
    b.dataset.key = k;
    b.innerHTML = `<span class="opt-key">${k}</span>${q.options[k]}`;
    b.addEventListener("click", () => responder(k, b));
    box.appendChild(b);
  });

  $("sim-explanation").classList.add("hidden");
  $("sim-next").classList.add("hidden");
  $("sim-question").classList.remove("hidden");
}

function responder(key, btn) {
  if (currentSim.answered) return;
  currentSim.answered = true;
  const q = currentSim.questions[currentSim.index];
  const correcto = q.correctAnswer;
  const botones = $("sim-options").querySelectorAll(".option");

  botones.forEach((b) => {
    b.disabled = true;
    if (b.dataset.key === correcto) b.classList.add("correct");
    else if (b.dataset.key === key) b.classList.add("wrong");
  });

  if (key === correcto) currentSim.score++;
  $("sim-score").textContent = `Aciertos: ${currentSim.score}`;

  if (q.explanation) {
    $("sim-explanation-text").textContent = q.explanation;
    $("sim-explanation").classList.remove("hidden");
  }

  const next = $("sim-next");
  const esUltima = currentSim.index === currentSim.questions.length - 1;
  next.textContent = esUltima ? "Ver resultados" : "Siguiente";
  next.classList.remove("hidden");
}

function siguiente() {
  if (currentSim.index === currentSim.questions.length - 1) {
    mostrarResultados();
  } else {
    currentSim.index++;
    renderPregunta();
  }
}

function mostrarResultados() {
  const total = currentSim.questions.length;
  const score = currentSim.score;
  const pct = Math.round((score / total) * 100);
  $("sim-progress-wrap").classList.add("hidden");
  $("sim-question").classList.add("hidden");
  $("sim-results").classList.remove("hidden");

  $("results-score").textContent = `${score} / ${total}  (${pct}%)`;
  let icon = "🎉", msg = "¡Excelente trabajo! Sigue así.";
  if (pct < 60) { icon = "💪"; msg = "No te rindas: repasa las explicaciones e inténtalo de nuevo."; }
  else if (pct < 85) { icon = "👍"; msg = "¡Vas muy bien! Un repaso más y lo dominas."; }
  $("results-icon").textContent = icon;
  $("results-msg").textContent = msg;
}

function reiniciarSimulador() {
  if (!currentSim) return;
  currentSim.index = 0;
  currentSim.score = 0;
  $("sim-results").classList.add("hidden");
  $("sim-progress-wrap").classList.remove("hidden");
  renderPregunta();
}

// ---------- Arranque / auth ----------
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    userData = null;
    isAdmin = false;
    show("view-login");
    return;
  }
  show("view-loading");
  try {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    userData = snap.exists() ? snap.data() : {};
    isAdmin = ADMIN_UIDS.includes(user.uid);
    renderDashboard(user);
  } catch (e) {
    $("view-loading").innerHTML =
      '<p class="muted" style="color:#fff">Error al cargar tus datos. Recarga la página.</p>';
  }
});

// ---------- Eventos ----------
$("btn-login").addEventListener("click", iniciarSesion);
$("password").addEventListener("keydown", (e) => { if (e.key === "Enter") iniciarSesion(); });
$("btn-recuperar").addEventListener("click", (e) => { e.preventDefault(); recuperarContrasena(); });
$("btn-logout").addEventListener("click", cerrarSesion);
$("btn-sim-exit").addEventListener("click", () => {
  currentSim = null;
  if (auth.currentUser) renderDashboard(auth.currentUser);
});
$("sim-next").addEventListener("click", siguiente);
$("btn-sim-restart").addEventListener("click", reiniciarSimulador);
$("btn-sim-back").addEventListener("click", () => {
  currentSim = null;
  if (auth.currentUser) renderDashboard(auth.currentUser);
});

// Delegación: botones "Abrir simulador" en el dashboard
$("product-grid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-open]");
  if (btn) abrirSimulador(btn.dataset.open);
});
