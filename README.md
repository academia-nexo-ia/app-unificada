# App Unificada - Academia Nexo IA

Plataforma unificada con 4 productos: **Maestro de Bolsillo**, **Reto de Materias**,
**Simulador de Inglés** y **Simulador EXANI-I** (próximamente).

Todo el texto está en español y el diseño es *mobile-first*.
Dependencias externas: solo Firebase CDN, TailwindCSS CDN y Font Awesome CDN.

## Estructura

```
index.html            Login (Firebase email/contraseña) + registro
dashboard.html        Panel con las 4 tarjetas de producto (con descripcion)
firebase-config.js    Configuracion compartida de Firebase + ADMIN_UIDS + PAY_LINKS
style.css             Estilos compartidos
maestro/              Maestro de Bolsillo (5 materias x 4 meses)
  mes1..mes4.html     Selector de mes (muestra las 5 materias del mes)
  matematicas.html, espanol.html, historia.html, quimica.html, civica.html  (simuladores, leen ?mes=N)
  data/               20 JSON: <materia>_mes<1-4>.json
reto/                 Reto de Materias (6 materias, simulador de una sola vez)
  index.html          Selector de las 6 materias
  matematicas.html ... ingles.html  (simuladores)
  data/               6 JSON: <materia>.json
ingles/               Simulador de Inglés (200 preguntas, 3 niveles)
  index.html          Selector de nivel (basico / intermedio / avanzado)
  simulador.html      El simulador (lee ?nivel=)
  data/               basico.json, intermedio.json, avanzado.json
exani/
  index.html          Pagina "Proximamente"
```

## IMPORTANTE: datos reales

Los archivos dentro de `data/` son **PLACEHOLDER** (estructura correcta + 3 preguntas de ejemplo).
Copia los JSON reales desde tus repos de GitHub:

- **Maestro de Bolsillo** → repo `Maestrodebolsillo`: los archivos `*_mes1.json` … `*_mes4.json`
  van a `maestro/data/` con el nombre `<materia>_mes<n>.json`.
- **Reto de Materias** → repo `Maestrodebolsillo`, carpeta `regularizacion/data/*.json`
  van a `reto/data/` (matematicas, espanol, historia, quimica, civica, ingles).
- **Simulador de Inglés** → repo `academia-nexo-ingles`. Divide las 200 preguntas en
  `ingles/data/basico.json`, `intermedio.json` y `avanzado.json` (o ajusta el nivel que uses).

Esquema JSON esperado (todos los archivos):

```json
{
  "questions": [
    {
      "id": 1,
      "pregunta": "…",
      "options": { "A": "…", "B": "…", "C": "…", "D": "…" },
      "correctAnswer": "A",
      "explanation": "…",
      "subject": "…",
      "topic": "…",
      "level": "…"
    }
  ]
}
```

## Control de acceso (Firebase)

- Coleccion `usuarios`, documento = UID del usuario.
- `meses_acceso`: arreglo de enteros (1-9) → desbloquea los meses de Maestro de Bolsillo.
- `producto`: cadena. `reto_de_materias` desbloquea el Reto de Materias;
  `simulador_ingles` desbloquea el Simulador de Inglés.
- **Administradores** (acceso total sin revisar Firestore):
  - `dCNgmvvNeVhjkbkcgL7Q0IReFLw2`
  - `g59fJDu0Zie2s7YZFlVCXlI3mzp2`

> Nota: el desbloqueo del **Simulador de Inglés** usa `producto == "simulador_ingles"`.
> Si tu webhook usa otro valor, ajustalo en `dashboard.html` y `ingles/index.html`.

## Pagos

`PAY_LINKS` en `firebase-config.js` tiene enlaces de ejemplo (`#`).
Reemplaza `hotmart` y `mercado_pago` por tus enlaces reales de compra.

## Como regenerar el codigo

El codigo fuente de esta app se genera con `build/generate.py`:

```
python3 build/generate.py
```

Edita `build/generate.py` y vuelve a ejecutar para regenerar todas las paginas.
La carpeta `build/` NO forma parte de la app publicada.
