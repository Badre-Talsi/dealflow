# DEALFLOW — Documento fundacional v0.1
*Fecha: 9 dic 2026 · Estado: borrador para decisión del fundador*

> **Nota (15/12/2026):** el producto se llama ahora **Lacrion**. Este documento conserva el nombre original «Dealflow» como registro histórico.

Leyenda de fiabilidad: **[C]** confirmado/verificado · **[T]** dato de terceros pendiente de contrastar · **[E]** estimación propia · **[H]** hipótesis a validar con clientes.

---

## 0. Conclusiones ejecutivas (lo que tienes que saber primero)

1. **La idea es viable, pero el producto es demasiado amplio para un MVP.** Nueve módulos + motor de marketing + vídeo es trabajo de 12–18 meses para un equipo. Propongo un MVP con **4 módulos** (Activos, Mandatos, CRM de inversores, Blind Deal Studio) y una deal room mínima. El resto entra cuando haya clientes pagando.
2. **La ventaja competitiva real no es "un CRM más"**: es el *Blind Deal Studio* (de dossier a teaser ciego con detección de filtraciones y aprobación humana) + la trazabilidad de quién recibió qué. Eso es lo que no hace Excel ni un CRM genérico. Todo el posicionamiento debe girar en torno a ello.
3. **El precio propuesto (39/99/249 €) es demasiado bajo** para el segmento y el coste de IA. Recomiendo **79/199/449 €** como hipótesis de salida (§11). Un broker que cierra una operación hotelera cobra honorarios de seis cifras; el riesgo comercial no es el precio, es la confianza.
4. **El nombre "DEALFLOW" es un término genérico del sector** ("deal flow") y muy probablemente ya está registrado o en uso por terceros en clase 9/42/36 **[H]**. No inviertas en dominio, logo definitivo ni vídeos hasta hacer una búsqueda en EUIPO/TMview y OEPM (§12, acción 1). He construido la marca de forma que cambiar el nombre cueste poco.
5. **El mercado inicial es pequeño y relacional.** En España hay del orden de cientos (no miles) de firmas que hacen intermediación hotelera/terciaria off-market **[E]**. Eso favorece venta directa del fundador + LinkedIn, no publicidad pagada. Objetivo realista año 1: **20–40 clientes de pago** **[E]**, no cientos.
6. **Riesgo principal no técnico:** responsabilidad si un teaser "anonimizado" identifica al vendedor. Mitigación: aprobación humana obligatoria (ya implementada en base de datos), avisos claros y términos de servicio revisados por abogado.

---

## 1. Estrategia de producto

**Posicionamiento:** "El sistema operativo para operaciones inmobiliarias off-market."
**Promesa medible:** preparar un teaser ciego en < 30 min en lugar de medio día; saber en 1 clic qué inversor recibió qué versión; cero mandatos caducados sin aviso.

**Cliente ideal (ICP) para los primeros 12 meses**
| Segmento | Por qué primero | Disposición a pagar |
|---|---|---|
| Brokers hoteleros boutique (2–10 personas) | Operaciones grandes, muy confidenciales, mucho teaser | Alta **[H]** |
| Intermediarios independientes de terciario | Volumen alto de oportunidades, organización pobre | Media **[H]** |
| Asesores de family office (buy-side) | CRM de criterios + matching | Media-alta **[H]** |

Excluidos del MVP: agencias residenciales (mercado saturado: Inmovilla, Witei, etc. **[T]**), fondos institucionales grandes (usan DealCloud/Dealpath y exigen SSO, SOC 2).

**Tesis de crecimiento:** cada teaser enviado desde Dealflow es una exposición de marca ante inversores (pie discreto "Shared securely via Dealflow"). Los inversores que reciben deals de varios brokers son el canal de adquisición del lado comprador a medio plazo → posible red/marketplace en fase 3. **No** construir marketplace hasta tener masa crítica: introduce riesgo regulatorio (§7.4).

---

## 2. PRD resumido

**Problema:** las operaciones confidenciales se gestionan con Excel, email, WhatsApp, PDFs y carpetas compartidas → pérdida de oportunidades, filtraciones, mandatos sin control, nula trazabilidad.

**Objetivos del MVP (medibles)**
- Activación: el 60 % de las cuentas en prueba crea 1 activo + 1 teaser en 48 h **[H]**.
- Conversión prueba→pago ≥ 15 % **[H]**.
- 5 design partners usando el producto semanalmente antes de cobrar al primero.

**No-objetivos del MVP:** firma electrónica propia, marketplace, app móvil nativa, integraciones contables, multi-divisa avanzada (se guarda la divisa, no se convierte).

**Requisitos no funcionales:** aislamiento entre clientes verificado por tests; datos en la UE; tiempos de carga < 2 s; ES/EN desde el día 1; accesibilidad básica (WCAG AA en contraste y teclado).

---

## 3. Especificación funcional del MVP

| Módulo | Incluido en MVP | Fuera del MVP (fase posterior) |
|---|---|---|
| A. Activos | CRUD, categorías, campos personalizados, capa confidencial (propietario/dirección) restringida a admins y asignados, documentos | Mapas, importación masiva, valoraciones automáticas |
| B. Mandatos | CRUD, exclusividad, fechas, honorarios, alcance, **estado de verificación** (no verificado → documento adjunto → revisado internamente → revisión legal declarada), alertas 30/60 días | Recordatorios por email, renovaciones automáticas |
| C. Blind Deal Studio | Subida PDF/DOCX/XLSX, extracción, teaser L1 y resumen ejecutivo, detección de datos sensibles, comparativa original vs ciego, aprobación por admin, exportación PDF, limpieza de metadatos | Imágenes (detección de rótulos/fachadas), niveles L3–L4 con plantillas, IM completo |
| D. CRM inversores | Ficha, criterios con **origen obligatorio** y evidencia, filtros, seguimiento, historial | Enriquecimiento automático, importación LinkedIn |
| E. Matching | Puntuación por reglas transparentes (categoría, país, ticket, estrategia, rentabilidad) con motivos; aprobación antes de contacto | Ponderaciones personalizadas, ML |
| F. Pipeline | 15 etapas por defecto + personalizables, kanban, valor y honorarios previstos | Previsión avanzada |
| G. Deal Room | Enlace mágico por inversor, nivel máximo, caducidad, revocación, registro de accesos, marca de agua en visor | Q&A, preguntas de DD, permisos por carpeta |
| H. Asistente IA | Solo dentro del Studio (resumir, extraer, redactar email) | Asistente conversacional global |
| I. Dashboard | 6 KPIs + embudo + mandatos por vencer | BI por equipo |

**Por qué el matching es por reglas y no por IA:** es explicable, barato, auditable y no inventa preferencias. La IA puede sugerir criterios a partir de emails, pero siempre como "inferido" hasta que el usuario lo confirme.

---

## 4. Análisis competitivo

*Basado en conocimiento general del mercado **[T]**; precios y funcionalidades deben verificarse antes de usarse en material comercial.*

| Competidor | Qué es | Dónde es fuerte | Por qué no cubre nuestro ICP |
|---|---|---|---|
| Dealpath | Gestión de pipeline para gestores institucionales (EE. UU.) | Inversores institucionales, analítica | Precio y complejidad enterprise; buy-side |
| DealCloud (Intapp) | CRM de mercados privados | Banca de inversión, PE | Implantación larga y cara |
| Juniper Square | Gestión de fondos / relación con LPs | Fundraising y reporting | No es herramienta de intermediación |
| Datasite, Intralinks, Ansarada | Virtual data rooms | DD de operaciones grandes | Caros por operación; no gestionan mandatos ni teasers |
| Buildout, Apto, Ascendix | CRM/marketing para brokers CRE (EE. UU.) | Mercado estadounidense | Sin foco europeo, sin teaser ciego con IA |
| CRMs genéricos (HubSpot, Pipedrive) | CRM horizontal | Precio, ecosistema | Sin modelo de activos, mandatos ni confidencialidad |
| Excel + WhatsApp | Statu quo | Gratis, conocido | Es nuestro competidor real |

**Hueco:** herramienta europea, bilingüe, asequible para boutiques, centrada en *sell-side off-market* con confidencialidad como núcleo.
**Riesgo competitivo:** un CRM genérico añade IA de redacción. Defensa: datos estructurados de mandatos + niveles de divulgación + trazabilidad, que no se copian con un prompt.

---

## 5. Arquitectura técnica recomendada

**Acepto el stack propuesto con tres ajustes.**

| Capa | Elección | Coste inicial | Motivo |
|---|---|---|---|
| Frontend + backend | Next.js 16 (App Router) + TypeScript + Tailwind v4 | 0 € | Monolito modular: un único repositorio y despliegue |
| Base de datos / auth / storage | Supabase (región UE, Fráncfort) | 0 € → 25 $/mes | Postgres + RLS + Auth + Storage en un servicio |
| IA | **Capa de proveedor intercambiable** (OpenAI, Anthropic o Mistral) | por uso | Ajuste 1: no atarse a un proveedor; elegir por calidad en español, coste y residencia de datos UE |
| Pagos | Stripe Billing + Customer Portal | % por transacción | Estándar; portal evita construir pantallas |
| Email transaccional | Resend | 0 € hasta 3.000/mes **[T]** | Simple |
| Hosting | Vercel | 0 € → 20 $/mes Pro | Ajuste 2: el plan Hobby no permite uso comercial **[T]**: pasar a Pro al lanzar |
| Procesado de documentos | Ajuste 3: jobs en segundo plano (Supabase Edge Functions o Trigger.dev) | 0 € al inicio | Los PDFs grandes superan los límites de tiempo de una función web |
| Observabilidad | Sentry (free) + logs de Vercel | 0 € | |

**Principios de arquitectura**
- Monolito modular: `src/modules/{assets,mandates,investors,deals,studio,rooms,billing}` con su lógica de servidor; la UI solo llama a *server actions* del módulo.
- **La seguridad vive en la base de datos (RLS), no en el frontend.** El frontend usa la clave pública "anon" + la sesión del usuario; la clave *service_role* solo existe en el servidor (webhooks de Stripe, deal rooms externas).
- Inversores externos **nunca** tienen sesión de base de datos: acceden a las deal rooms por enlace mágico validado en servidor.
- i18n por rutas (`/es`, `/en`), diccionarios tipados; divisas ISO 4217; teléfonos E.164; zonas horarias IANA por usuario y organización.

---

## 6. Esquema de base de datos

Implementado en `supabase/migrations/0001_foundation.sql` **[C]** (aplicado y probado en PostgreSQL 16 local).

Tablas: `organizations`, `profiles`, `memberships` (roles owner/admin/member/viewer), `plans`, `subscriptions`, `usage_records`, `assets`, `asset_confidential`, `asset_assignments`, `custom_field_defs`, `mandates` (+ vista `mandate_alerts`), `investors`, `investor_criteria`, `deal_stages`, `deals`, `deal_investors`, `ndas`, `documents`, `ai_outputs`, `deal_rooms`, `deal_room_documents`, `deal_room_access`, `deal_room_events`, `tasks`, `activities`, `notifications`, `audit_logs`.

Decisiones clave:
- **Claves foráneas compuestas `(id, org_id)`**: un registro no puede apuntar a datos de otra organización aunque el código de la aplicación tenga un error.
- **Capa confidencial separada** (`asset_confidential`): propietario, vendedor, dirección exacta y coordenadas solo para admins o usuarios asignados al activo.
- **Mandato ≠ autorización legal**: el enum `mandate_verification` y un trigger impiden que un usuario no-admin marque un mandato como revisado.
- **Aprobación humana de la IA en base de datos**: un `ai_output` no puede pasar a `approved` sin un admin y con hallazgos de severidad alta sin resolver.
- **Criterios de inversor con origen obligatorio** (`stated_by_investor`, `inferred_by_user`, …) y evidencia: el matching nunca presenta como confirmado algo inferido.
- **Contacto con inversor requiere aprobación registrada** (`deal_investors`).
- **Límites del plan aplicados en la base de datos**, no solo en la interfaz; suscripción cancelada = solo lectura (puede exportar sus datos).
- **Auditoría append-only** que guarda *qué columnas* cambiaron, nunca los valores (el log no debe convertirse en una filtración).

**Resultado de las pruebas de seguridad: 41/41 superadas [C]** (`scripts/test-db.sh`). Incluye: aislamiento entre organizaciones (lectura, escritura, borrado, FKs cruzadas, auto-alta en otra organización), permisos por rol, confidencialidad por asignación, aprobación de IA, verificación de mandatos, auto-upgrade de suscripción bloqueado, límites de plan, usuario anónimo. Durante las pruebas se detectó y corrigió una fuga menor (el control de límite de plan revelaba información a usuarios ajenos antes de comprobar permisos).

Pendiente de probar en Supabase real: políticas de Storage (bucket privado con prefijo `org_id/`).

---

## 7. Arquitectura de seguridad y cumplimiento

### 7.1 Controles técnicos
| Riesgo | Control | Estado |
|---|---|---|
| Acceso entre clientes | RLS en todas las tablas + FKs compuestas + tests automáticos | **Hecho [C]** |
| Escalada de privilegios | Roles en `memberships`; triggers que validan acciones sensibles; último owner protegido | **Hecho [C]** |
| Acceso a ficheros | Bucket privado, ruta `org_id/…` obligatoria (constraint), URLs firmadas de vida corta | Constraint hecho; Storage pendiente |
| Deal rooms externas | Token aleatorio, solo se guarda su hash SHA-256, caducidad, revocación, registro de eventos | Esquema hecho; lógica pendiente |
| Filtraciones en documentos | Limpieza de metadatos al subir; marca de agua en visor; revisión de IA + aprobación | Pendiente (fase 3) |
| Claves secretas | Solo variables de entorno de servidor (Vercel); nunca prefijo `NEXT_PUBLIC_` | Aplicado |
| Cifrado | TLS en tránsito; cifrado en reposo de Supabase (AES-256 **[T]**) | Proveedor |
| Copias de seguridad | Plan Pro de Supabase: backups diarios; PITR como extra de pago **[T]** | Al pasar a Pro |
| Abuso | Honeypot y validación en formularios; rate limiting en APIs | Parcial |

### 7.2 RGPD — obligaciones identificadas
Dealflow será **encargado del tratamiento** de los datos de inversores/vendedores que cargan los clientes (responsables), y **responsable** de los datos de sus propios usuarios y leads.
- Contrato de encargo (DPA, art. 28 RGPD) con cada cliente — plantilla a redactar por abogado.
- Registro de actividades de tratamiento (art. 30).
- Lista de subencargados (Supabase, Vercel, proveedor IA, Resend, Stripe) con garantías de transferencia internacional (Marco de Privacidad UE-EE. UU. / cláusulas contractuales tipo).
- Base jurídica por inversor (`lawful_basis` en el esquema): por defecto interés legítimo B2B, con deber de informar y derecho de oposición.
- Derechos de acceso, supresión y portabilidad: exportación por organización y borrado en cascada (diseñado en el esquema; flujos pendientes).
- Proveedor de IA: activar retención cero / no entrenamiento y preferir procesamiento en la UE.
- España: LSSI-CE (aviso legal, cookies), LOPDGDD.

### 7.3 Funcionalidades que requieren revisión legal antes de lanzar
1. **NDAs**: Dealflow registra el estado; la validez del NDA depende de su contenido y de cómo se firme. Si se integra firma electrónica, usar un prestador cualificado/avanzado (reglamento eIDAS) en lugar de construir una propia.
2. **Mandatos**: el producto nunca debe afirmar que un intermediario está autorizado. Textos de interfaz revisados.
3. **Teasers "ciegos"**: términos de servicio que limiten la responsabilidad y dejen claro que la revisión final es del usuario.
4. **Intermediación**: mientras Dealflow sea software por suscripción y no cobre comisiones ni ponga en contacto a partes, no actúa como intermediario. Un marketplace o comisiones por éxito cambiarían ese análisis (y en algunos países/regiones existen registros de agentes) → consultar antes.
5. **Prevención de blanqueo**: los clientes (intermediarios inmobiliarios) son sujetos obligados en España; Dealflow no, pero podría ofrecer campos de KYC. No prometer cumplimiento.

*Este documento no es asesoramiento jurídico; todos los puntos anteriores deben validarse con un abogado especializado.*

---

## 8. Sistema de diseño y marca (dirección recomendada)

### Tres direcciones creativas evaluadas
| Dirección | Concepto | Pros | Contras |
|---|---|---|---|
| **A. Private Ledger (recomendada)** | Azul marino profundo, papel, un único acento latón; serif editorial + sans técnica; motivo de la **barra de redacción** | Transmite banca privada y confidencialidad; muy distintiva; la barra de redacción *es* el producto | Riesgo de parecer "lujo" si se abusa del latón |
| B. Precision Grid | Blanco, gris, azul eléctrico, todo sans, retículas tipo Stripe/Linear | Moderna, tecnológica | Indiferenciada: parece cualquier SaaS |
| C. Midnight Terminal | Oscura, monoespaciada, verde señal | Sensación "data / Bloomberg" | Fría, menos confianza para un público tradicional |

**Logo recomendado:** cuadrado redondeado marino con tres líneas de "libro mayor"; la central, más corta y en latón = línea redactada. Funciona a 16 px, en monocromo y como animación (la barra se retira y revela el texto). Implementado en `web/src/components/marketing/Logo.tsx`.

**Paleta:** Ink 950 `#060E1A`, Ink 900 `#0A1628`, Ink 700 `#1C3352`, Papel `#FAFAF7`, Niebla `#F1F2F4`, Línea `#E3E5E9`, Latón `#B8925A` (máx. ~5 % de la superficie), estados: verificado `#2F8F6B`, aviso `#B7791F`, peligro `#B4443A`.
**Tipografía:** Instrument Serif (titulares), Geist (interfaz), Geist Mono (cifras y referencias). Las tres son gratuitas (OFL).
**Movimiento:** ease `cubic-bezier(0.22,1,0.36,1)`, 300–900 ms, solo opacidad/transformación; todo desactivado con `prefers-reduced-motion`.
**Voz:** sobria, precisa, sin superlativos. Habla como un socio de un despacho, no como una startup. Nunca "revolucionario", "garantizado", "100 % anónimo".

---

## 9. Estructura de pantallas

| # | Pantalla | Ruta | Fase |
|---|---|---|---|
| 1 | Landing | `/[lang]` | **Hecha (v1)** |
| 2–4 | Login, registro, recuperación | `/[lang]/login`, `/signup`, `/reset` | 1 |
| 5 | Onboarding (organización → primer activo → primer teaser) | `/app/onboarding` | 1–2 |
| 6 | Dashboard | `/app` | 2 |
| 7–8 | Activos (tabla + filtros) / Detalle (pestañas: resumen, confidencial, documentos, mandatos, deals, actividad) | `/app/assets`, `/app/assets/[id]` | 2 |
| 9 | Mandatos (tabla con alertas) | `/app/mandates` | 2 |
| 10–11 | Inversores / Detalle (criterios con origen) | `/app/investors` | 2 |
| 12 | Matching (activo → lista con puntuación, motivos, aprobar) | `/app/assets/[id]/matching` | 3 |
| 13 | Pipeline (kanban + lista) | `/app/deals` | 2 |
| 14–15 | Blind Deal Studio + editor (original ↔ ciego, hallazgos, aprobar) | `/app/studio` | 3 |
| 16 | Deal Rooms (gestión) + visor externo | `/app/rooms`, `/r/[token]` | 4 |
| 17 | Notificaciones | panel lateral | 2 |
| 18 | Usuarios y roles | `/app/settings/team` | 1 |
| 19 | Facturación (Stripe Portal) | `/app/settings/billing` | 5 |
| 20 | Ajustes (organización, idioma, divisa, retención de datos, exportación) | `/app/settings` | 2–5 |

---

## 10. Hoja de ruta (estimación con un fundador no técnico + IA como equipo de desarrollo)

| Fase | Contenido | Duración **[E]** | Criterio de salida |
|---|---|---|---|
| 0 ✅ | Estrategia, esquema, tests de seguridad, landing | hecho | 41/41 tests, landing compilando |
| 1 | Supabase real, auth, organizaciones, invitaciones, layout de app | 2 semanas | Registro → organización → invitar usuario, con RLS en producción |
| 2 | Activos, mandatos, inversores, pipeline, dashboard básico | 4 semanas | 3 design partners cargando datos reales |
| 3 | Blind Deal Studio + matching | 4 semanas | Teaser aprobado y exportado por un design partner |
| 4 | Deal rooms, NDAs, auditoría visible | 3 semanas | Inversor externo accede, se revoca, queda registrado |
| 5 | Stripe, límites, onboarding, emails | 2 semanas | Primer cobro real |
| 6 | Revisión de seguridad, legal, piloto | 2–3 semanas | 5 clientes de pago |

**Total hasta primer cliente de pago: ~4–5 meses [E].** Empezaría a vender (design partners) **ya**, en paralelo a la fase 1.

---

## 11. Presupuesto inicial y modelo de precios

### Costes de herramientas (mensuales) **[T]** — verificar precios vigentes
| Concepto | Desarrollo (meses 1–4) | Lanzamiento (≈20 clientes) |
|---|---|---|
| Supabase | 0 € (Free) | ~25 $ (Pro) |
| Vercel | 0 € (Hobby, solo desarrollo) | ~20 $ (Pro) |
| IA (API) | 10–30 € | 50–200 € **[E]** |
| Resend | 0 € | 0–20 $ |
| Dominio + email profesional (Google Workspace) | ~7 € | ~7–14 € |
| Stripe | 0 € | ~1,5 % + 0,25 € por cobro UE + Billing ~0,7 % **[T]** |
| **Total** | **≈ 20–40 €/mes** | **≈ 130–300 €/mes** |

Costes únicos a prever: registro de marca UE (EUIPO, desde ~850 € una clase **[T]**), abogado para términos, privacidad y DPA (**1.500–4.000 €** **[E]**), constitución de sociedad si aún no existe.

### Precios recomendados (hipótesis)
| Plan | Propuesta original | Recomendado | Razonamiento |
|---|---|---|---|
| Starter | 39 € | **79 €** | 39 € atrae clientes de bajo valor con alto coste de soporte; un intermediario que cierra 1 operación/año lo amortiza |
| Professional | 99 € | **199 €** | Plan ancla; 3 usuarios + matching |
| Agency | 249 € | **449 €** | 10 usuarios; ~45 €/usuario, por debajo de CRMs verticales **[E]** |
| Enterprise | a medida | desde ~1.500 €/mes **[E]** | SSO, residencia de datos, contrato |

Escenarios a 12 meses (ARR, con hipótesis explícitas; mezcla 30 % Starter / 50 % Professional / 20 % Agency → ingreso medio ≈ 213 €/mes por cliente):
| Escenario | Clientes de pago al mes 12 | MRR | ARR |
|---|---|---|---|
| Pesimista | 8 | ~1,7 k€ | ~20 k€ |
| Realista | 25 | ~5,3 k€ | ~64 k€ |
| Optimista | 60 | ~12,8 k€ | ~153 k€ |

Margen bruto esperado > 85 % (coste dominante: IA) **[E]**. Conclusión honesta: **es un negocio de nicho rentable con un fundador, no una startup de crecimiento explosivo** salvo que la expansión a PT/FR/UK/EAU o la red de inversores funcionen. Eso no es un problema; define cuánto capital tiene sentido levantar (poco o ninguno en el año 1).

---

## 12. Cuentas y acciones que debes hacer tú

Orden recomendado. **Nunca me envíes contraseñas ni claves por el chat**: se configuran en el panel de cada servicio o en variables de entorno.

| # | Acción | Coste | Para qué |
|---|---|---|---|
| 1 | **Búsqueda de marca "Dealflow"** en TMview (tmdn.org) y OEPM, clases 9, 35, 36, 42 | Gratis | Decidir si mantenemos el nombre antes de gastar en marca |
| 2 | Cuenta en **GitHub** y crear repositorio privado `dealflow` | Gratis | Guardar el código (ahora mismo solo existe en este entorno temporal) |
| 3 | Cuenta en **Supabase** → proyecto en región *Central EU (Frankfurt)* | Gratis | Base de datos y autenticación |
| 4 | Cuenta en **Vercel** conectada a GitHub | Gratis en desarrollo | Publicar la web |
| 5 | Comprar dominio (tras el punto 1) | ~10–15 €/año | Web y email |
| 6 | Cuenta en **Resend** + verificar dominio | Gratis | Formulario de demo y emails |
| 7 | Cuenta del proveedor de IA (decidiremos en fase 3) | Por uso | Blind Deal Studio |
| 8 | **Stripe** (fase 5) | Gratis + comisiones | Cobros |
| 9 | Abogado (privacidad, términos, DPA, revisión de textos de mandatos/NDA) | 1,5–4 k€ | Antes de cobrar |
| 10 | **Lista de 30 brokers/boutiques** de tu red para entrevistas de 30 min | Tiempo | Validar precio y priorizar funcionalidades |

---

## 13. Marketing: qué está hecho y qué viene

**Hecho:** identidad (dirección, logo, paleta, tipografía, voz), landing bilingüe con titular animado, demo interactiva del teaser ciego, demo de matching, precios y formulario de demo.

**Siguiente entrega de marketing (no hecha todavía):** guion del vídeo de lanzamiento, storyboard del product reveal, 20 conceptos de vídeo corto, calendario de 30 días, plantillas de vídeo programático en Remotion y los tres escenarios de presupuesto de marketing.
**Recomendación de prioridad:** antes que vídeos, **LinkedIn del fundador + 10 entrevistas con clientes**. En un mercado de cientos de firmas, cada conversación vale más que mil visualizaciones. Los vídeos se producen mejor cuando la aplicación real exista (fase 2–3) para grabar producto real, no maquetas.
