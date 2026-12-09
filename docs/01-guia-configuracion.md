# Guía de configuración — Supabase + Vercel (fase 1)

Tiempo estimado: 30–40 minutos. No necesitas programar. **Nunca pegues contraseñas ni claves secretas en el chat.**

---

## Paso 1 — Crear las tablas en Supabase (10 min)

1. En GitHub abre tu repositorio `Badre-Talsi/dealflow` → carpeta `supabase` → `migrations` → archivo **`0001_foundation.sql`**.
2. Pulsa el icono **Copy raw file** (dos cuadraditos, arriba a la derecha del archivo).
3. En Supabase: menú izquierdo → **SQL Editor** → **New query** → pega el contenido → botón **Run**.
   - Debe aparecer *"Success. No rows returned"*.
4. Repite exactamente lo mismo con **`0002_auth_invitations_storage.sql`**.
   - El orden importa: primero 0001, después 0002. Cada archivo se ejecuta **una sola vez**.
5. Comprobación: menú **Table Editor** → deberías ver tablas como `organizations`, `assets`, `investors`, `invitations`. Menú **Storage** → debe existir un bucket privado llamado `documents`.

Si sale un error en rojo, cópialo y envíamelo (los errores no contienen datos secretos).

---

## Paso 2 — Configurar la autenticación en Supabase (5 min)

1. **Authentication → Sign In / Providers → Email**:
   - *Confirm email*: **activado**.
   - *Minimum password length*: **10**.
2. **Authentication → URL Configuration** (lo completaremos tras el paso 3, cuando tengas la dirección de Vercel):
   - *Site URL*: `https://TU-PROYECTO.vercel.app`
   - *Redirect URLs* → **Add URL**: `https://TU-PROYECTO.vercel.app/**` y `http://localhost:3000/**`

> ⚠️ **Limitación importante del email por defecto de Supabase:** sin un servidor de email propio, Supabase solo envía correos a los miembros de tu equipo de Supabase y con un límite muy bajo por hora. Sirve para que **tú** pruebes el registro, no para clientes reales. Antes de invitar a design partners configuraremos Resend (paso 4).

---

## Paso 3 — Publicar la aplicación en Vercel (10 min)

1. Entra en https://vercel.com → **Sign up with GitHub** (plan Hobby gratuito mientras desarrollamos).
2. **Add New… → Project** → elige `dealflow` → **Import**.
3. **Muy importante:** en *Root Directory* pulsa **Edit** y elige la carpeta **`web`**.
4. Despliega **Environment Variables** y añade (el valor de cada una lo copias de Supabase → **Project Settings → API Keys** y **Data API**):

| Nombre | Dónde encontrar el valor | ¿Es secreto? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API → *Project URL* | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → *Publishable key* (`sb_publishable_…`) | No (es pública por diseño) |
| `NEXT_PUBLIC_SITE_URL` | La dirección que te dé Vercel, p. ej. `https://dealflow-xxxx.vercel.app` (puedes añadirla después del primer despliegue y volver a desplegar) | No |

   **No añadas la *Secret key* ni la *service_role key*.** La aplicación no la necesita en esta fase.

5. Pulsa **Deploy**. Tarda 1–2 minutos. Copia la dirección final y vuelve al **Paso 2.2**.

---

## Paso 4 — Email profesional con Resend (cuando tengas dominio)

Necesario para: confirmaciones de registro a clientes reales, invitaciones de equipo por email y el formulario de demo de la web.

1. Compra el dominio (tras confirmar la marca).
2. https://resend.com → crear cuenta → **Domains → Add domain** → añade los registros DNS que indica en tu proveedor de dominio.
3. **API Keys → Create API key** (permiso *Sending access*). Cópiala **solo** en estos dos sitios:
   - Supabase → **Authentication → Emails → SMTP Settings** → *Enable custom SMTP*: host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña = la clave de Resend, remitente `hola@tudominio.com`.
   - Vercel → Environment Variables: `RESEND_API_KEY` (la clave), `EMAIL_FROM` = `Dealflow <hola@tudominio.com>`, `DEMO_INBOX` = tu email, `DEMO_FROM` = igual que `EMAIL_FROM`. Vuelve a desplegar.

Mientras no hagas este paso, las invitaciones de equipo funcionan igualmente: la aplicación te muestra un enlace para copiar y enviárselo a tu compañero.

---

## Paso 5 — Prueba completa (5 min)

1. Abre `https://TU-PROYECTO.vercel.app/es/signup` y crea tu cuenta **con el mismo email con el que entraste en Supabase**.
2. Abre el email de confirmación y pulsa el enlace → te llevará a *Crea tu organización*.
3. Crea la organización → llegarás al panel.
4. Ajustes → **Equipo** → invita a otro email tuyo → copia el enlace → ábrelo en una ventana de incógnito → crea la cuenta con ese email → acepta.

Si algo falla, envíame una captura de pantalla.
