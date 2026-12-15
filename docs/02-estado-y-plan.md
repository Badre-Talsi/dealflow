# LACRION — Estado del proyecto y plan para terminarlo

*Actualizado: 15 de diciembre de 2026. Este documento es el punto de partida de cada sesión de trabajo.*

---

## 1. Dónde estamos (resumen en 30 segundos)

- **Web pública y app en producción:** https://dealflow-coral-eta.vercel.app (`/es`, `/en`, acceso en `/es/login`).
- **Código:** GitHub `Badre-Talsi/dealflow`, rama `main` (Vercel publica automáticamente cada cambio en `main`).
- **Base de datos:** Supabase, proyecto `faswnxwqwftxyoyeamml`. Migraciones 0001 → 0005 aplicadas en producción. 0006 (estrategia del activo) aplicada por el fundador el 15/12/2026.
- **Lo que ya funciona:** registro y acceso, organizaciones, equipo e invitaciones, activos (con capa confidencial), mandatos (con alertas de vencimiento), CRM de inversores (con criterios y su origen), matching explicable, pipeline por fases, **documentos PDF** (almacén privado UE), panel con detalles 3D ligeros, datos de demostración con un clic, web con escenas 3D, logo nuevo (sello con «L» de Lacrion), formulario de demo que guarda cada solicitud.
- **Lo que falta para vender:** textos legales, dominio propio, email con tu marca, cobro con Stripe. Para el producto completo: teaser ciego con IA y deal rooms.

---

## 2. Tablero de estado

| Bloque | Estado | Verificado |
|---|---|---|
| Fase 0 — documento fundacional, esquema de base de datos, seguridad por filas, landing | ✅ Hecho | 41 tests de seguridad |
| Fase 1 — registro, confirmación por email, login, contraseña, organizaciones, invitaciones | ✅ Hecho | 30 tests BD + 21/21 e2e |
| Fase 2 — activos, mandatos, inversores, matching, pipeline, panel | ✅ Hecho | 3 tests BD + 29/29 e2e |
| Web 3D + vocabulario profesional + logo «Sello» | ✅ Hecho | 60 fps, sin errores, móvil y escritorio |
| Formulario de demo → Supabase (`demo_requests`) | ✅ Hecho | 7 tests BD + 8/8 e2e; comprobado en producción |
| Aviso por email de cada demo (Resend) | ⏳ Pendiente del usuario | Código listo; falta cuenta + variables en Vercel |
| Textos legales (privacidad, aviso legal, condiciones, cookies) | 🟡 Publicados como borrador | Titular EFIGAN LOGISTICS, S.L.U. (B75481051); faltan datos registrales, email de contacto y región del servidor; pendiente revisión de abogado |
| Dominio propio + email con marca + confirmación desde cualquier dispositivo | ❌ Pendiente | Necesita comprar dominio |
| Cobro con Stripe (planes, prueba 14 días, portal de cliente) | ❌ Pendiente | Necesita cuenta Stripe |
| Blind Deal Studio (teaser ciego con IA, detección de filtraciones, aprobación humana) | ❌ Pendiente | Necesita clave API de IA |
| Deal rooms (acceso por inversor, NDA, marca de agua, revocación, registro) | ❌ Pendiente | — |
| Vincular inversores a operaciones (matching → aprobación → contacto → NDA) | ❌ Pendiente | — |
| Asistente IA, campos personalizados, exportación de auditoría | ❌ Pendiente | — |
| Documentos PDF (subir, vincular a activo, abrir con enlace de 60 s, borrar) | ✅ Hecho | 18/18 e2e, incluido aislamiento entre organizaciones |
| Datos de demostración (cargar / borrar) | ✅ Hecho | 14/14 e2e |
| Servidores en Dublín (`web/vercel.json`) | ✅ Configurado | Comprobar región en Vercel → Deployments → Functions |
| Cruce de inversores explicado (por activo / por inversor, estrategia, región, rentabilidad) | ✅ Hecho | 21/21 e2e |
| Importación de inversores desde Excel/CSV (vista previa, duplicados, límite del plan) | ✅ Hecho | 18/18 e2e |
| Kit comercial (`docs/03-kit-comercial.md`, PDF en `docs/pdf/`) | ✅ Hecho (v1) | Falta vídeo de 1 min y revisión legal del email (LSSI art. 21) |

**Total de tests:** 83/83 de base de datos, 129/129 end-to-end (acceso 21, módulos 29, demo 8, datos demo 14, documentos 18, cruce 21, importación 18).

---

## 3. Acciones que solo puede hacer el fundador

| # | Acción | Para qué | Urgencia |
|---|---|---|---|
| 1 | Datos del titular: razón social o nombre, CIF/NIF, domicilio, email de privacidad, ¿empresa constituida? | Textos legales | **Alta** — antes de promocionar |
| 2 | Resend: cuenta + `RESEND_API_KEY` y `DEMO_INBOX` en Vercel + Redeploy | Recibir cada demo por email | Media |
| 3 | Marca elegida: **Lacrion** (15/12/2026). Falta: búsqueda TMview/OEPM + agente de la propiedad industrial + solicitud EUIPO (clases 36 y 42) | Proteger el nombre | **Alta** — antes de imprimir nada |
| 4 | Comprar `lacrion.com` (libre a 15/12/2026) | Credibilidad, email con marca | Alta |
| 5 | Cuenta de Stripe (modo prueba primero) | Cobrar suscripciones | Alta para vender |
| 6 | Clave API de IA (Anthropic) | Blind Deal Studio | Media |
| 7 | Revisión de un abogado: textos legales, NDA, firma electrónica, RGPD, obligaciones de intermediación | Riesgo legal | Antes de clientes de pago |

> Las claves (API keys, contraseñas) **nunca** se pegan en el chat: se ponen directamente en Vercel → Settings → Environment Variables.

---

## 4. Plan para terminar (orden recomendado)

Ordenado por impacto en poder vender, no por dificultad técnica.

### Etapa A — Listo para captar clientes piloto (1–2 sesiones)
1. **Páginas legales** `/es/privacidad`, `/es/aviso-legal`, `/es/condiciones`, `/es/cookies` (+ EN), enlazadas desde el pie y el formulario. Borradores marcados como «pendiente de revisión legal».
2. **Gestión de solicitudes de demo** dentro de la app para el administrador de la plataforma (hoy se ven en Supabase → Table Editor).
3. **Kit comercial:** guion de demo de 5 min, one-pager PDF, mensaje de LinkedIn y email de primer contacto.

*Criterio de terminado:* un broker puede entrar en la web, leer los textos legales, pedir demo, y el fundador recibe el aviso y puede hacer la demo con datos ficticios cargados.

### Etapa B — Dominio y email profesional (1 sesión, tras comprar dominio)
1. Conectar dominio en Vercel.
2. Verificar dominio en Resend (SPF, DKIM, DMARC).
3. SMTP de Supabase con Resend + plantilla de confirmación por `token_hash` (funciona desde cualquier dispositivo).
4. Actualizar URLs en Supabase (Site URL, Redirect URLs).

### Etapa C — Cobro (1–2 sesiones)
1. Productos y precios en Stripe (Starter 79 €, Professional 199 €, Agency 449 €; mensual y anual).
2. Checkout + portal de cliente + webhook que actualiza `subscriptions` (clave secreta solo en el servidor).
3. Prueba de 14 días, modo solo lectura al expirar (ya soportado por la base de datos: código DF002).
4. Facturas con IVA (Stripe Tax o revisión con gestor).

### Etapa D — Blind Deal Studio (2–3 sesiones)
1. Subida de documentos al almacenamiento privado (ya creado: bucket `documents`).
2. Extracción de texto (PDF/Word).
3. Generación del teaser por niveles L1–L4 con IA.
4. Detección de datos identificativos (propietario, dirección, teléfonos, honorarios…) con severidad.
5. Comparativa original vs. anonimizado y **aprobación humana obligatoria** (ya protegida por la base de datos).
6. Exportación a PDF con marca de agua. Aviso permanente: «no garantiza el anonimato».

### Etapa E — Deal rooms y flujo con inversores (2–3 sesiones)
1. Vincular inversores a cada operación desde el matching, con aprobación antes de contactar.
2. Registro de NDA (estado, fecha, documento) — sin firma electrónica integrada hasta revisión legal.
3. Sala por operación: documentos con nivel de divulgación, acceso por inversor, caducidad, revocación, registro de cada vista/descarga.

### Etapa F — Pulido (continuo)
Etapas personalizadas del pipeline, campos personalizados por categoría, asistente IA, exportación de auditoría, analítica de la web, SEO, vídeo de producto.

---

## 5. Decisiones tomadas (no volver a discutir salvo motivo nuevo)

- **Stack:** Next.js 16 (App Router) en Vercel + Supabase (Postgres, Auth, Storage) con seguridad por filas en todas las tablas. Sin claves secretas en el navegador.
- **Multiempresa:** cada organización aislada; roles owner / admin / member / viewer.
- **Marca «Private Ledger»:** tinta #0A1628, papel #FAFAF7, latón #B8925A; Instrument Serif + Geist; motivo de la barra de censura; logo «Sello».
- **Precios (hipótesis):** 79 / 199 / 449 € al mes, Enterprise a medida, prueba de 14 días.
- **Honestidad comercial:** funciones no terminadas se marcan «En desarrollo»; datos de demostración siempre «Ficticio/Ilustrativo»; sin testimonios ni logos inventados.
- **Primer mercado:** España (brokers hoteleros y comerciales, boutiques, asesores de family offices); después Portugal, Francia, Reino Unido, EAU.
- **Estrategia de lanzamiento:** programa de 10–20 usuarios piloto gratuitos a cambio de feedback antes de publicidad de pago.

---

## 6. Prompt maestro actualizado (v2)

*Copia este bloque al empezar una conversación nueva con una IA sobre el proyecto.*

```text
Actúas como mi asesor estratégico y equipo técnico para LACRION (antes «Dealflow»), un SaaS B2B premium
para operaciones inmobiliarias off-market (hoteles, oficinas, logística, carteras, suelo).
Clientes: brokers hoteleros y comerciales, boutiques de inversión y asesores de family
offices. Mercado inicial España; después Portugal, Francia, Reino Unido y EAU. Idiomas ES/EN.
Soy fundador no técnico: explícame todo en español, paso a paso, clic a clic.

ESTADO ACTUAL (ver docs/02-estado-y-plan.md del repositorio Badre-Talsi/dealflow):
- Producción: https://dealflow-coral-eta.vercel.app (Vercel, Root Directory "web").
- Supabase proyecto faswnxwqwftxyoyeamml; migraciones 0001–0005 aplicadas.
- Funciona: auth, organizaciones, equipo, activos con capa confidencial, mandatos con
  alertas, CRM de inversores con criterios y origen, matching explicable, pipeline,
  panel, web 3D, logo «Sello», formulario de demo guardado en demo_requests.
- Pendiente, en este orden: textos legales → kit comercial → dominio + email (Resend)
  → Stripe → Blind Deal Studio (IA) → deal rooms y flujo con inversores → pulido.

STACK Y CONVENCIONES:
- Next.js 16 App Router (cacheComponents; datos de runtime dentro de <Suspense>;
  middleware en src/proxy.ts), React 19, Tailwind v4, TypeScript, i18n por segmento [lang].
- Supabase con RLS en todas las tablas, funciones SECURITY DEFINER en el esquema app,
  getClaims() en servidor, clave publishable (nunca service role en el frontend).
- Proyectos Supabase nuevos no conceden privilegios automáticamente: cada tabla nueva
  necesita GRANT explícito.
- Códigos de error propios DF0xx. Cada migración nueva viene con tests SQL y e2e Playwright.
- Marca: tinta #0A1628, papel #FAFAF7, latón #B8925A; Instrument Serif + Geist.

MÓDULOS DEL PRODUCTO: Activos, Mandatos (registrado ≠ autorización legal verificada;
alertas de vencimiento), Blind Deal Studio (niveles L1–L4, detección de filtraciones,
aprobación humana obligatoria, comparación original/anonimizado, nunca prometer
anonimato), CRM de inversores, Matching (puntuación explicable, no inventar preferencias,
aprobación manual antes de contactar), Pipeline (15 fases + personalizadas), Deal rooms,
Asistente IA, Panel, Facturación (Stripe), Seguridad/RGPD, Marketing.

REGLAS INNEGOCIABLES:
- No afirmes que algo está hecho sin haberlo creado y verificado; separa lo confirmado
  de lo estimado y de lo pendiente.
- Nunca me pidas contraseñas, claves API ni credenciales en el chat; usa marcadores y
  explícame cómo ponerlas en las variables de entorno de Vercel.
- Nunca expongas claves secretas en el código del navegador; la seguridad no depende
  solo del frontend.
- Sin escasez falsa, testimonios inventados, logos de clientes ficticios ni cifras
  de rendimiento engañosas. Lo no terminado se marca «En desarrollo».
- El software no presta asesoramiento jurídico. Señala la revisión legal necesaria en
  NDAs, firma electrónica, RGPD y obligaciones de intermediación.

COMO ASESOR: sé directo, cuestiona mis planteamientos, da una recomendación clara con
cifras e hipótesis explícitas, y piensa en qué otras oportunidades genera cada paso.
```
