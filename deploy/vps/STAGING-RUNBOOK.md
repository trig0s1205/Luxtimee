# Staging de Luxtimee (mismo VPS, costo extra $0)

Esto **no** cambia la tienda en producción. La web de Vercel Production sigue en `https://api.luxtimee.com`. No se migra la base de producción. No se restaura un dump de clientes.

Daniel ejecuta los comandos del servidor él mismo, en una terminal SSH de verdad (`ssh -t deploy@64.177.59.249`), no en PowerShell.

**Advertencia:** no cambies las variables de **Production** en Vercel. Solo **Preview**.

## Qué queda montado

| Pieza | Dónde |
|---|---|
| API staging | `~/luxtimee-staging` en el mismo VPS. Proyecto Compose `luxtimee-staging`. Contenedor alcanzable como `staging-api:3000`. Tope **384 MB**. |
| HTTPS | El Caddy que ya existe (`api.luxtimee.com`) suma el sitio fijo `staging-api.luxtimee.com`. Si staging está apagado, solo ese host da 502. |
| Base | Segundo proyecto Supabase **Free**, en otra organización si la de producción es Pro. Nunca un segundo esquema dentro de la base de producción. |
| Fotos | Misma cuenta Cloudinary, carpeta `luxtimee/staging/watches`. |
| Web | Preview de Vercel → `https://staging-api.luxtimee.com`. Banner **PRUEBAS / STAGING**. |

Costo mensual extra: **$0** si el VPS de 2 GB ya está pagado, Preview sigue en el plan actual de Vercel, Cloudinary es la misma cuenta y la base es el segundo proyecto gratis de Supabase. El proyecto gratis se **pausa ~a la semana** sin uso: hay que reactivarlo en el panel. Si la organización de producción es Pro, el proyecto gratis va en **otra organización Free** (no se mezclan planes). El límite real es la RAM: para staging cuando no se use. Si el VPS se queda sin memoria, el camino es un plan Vultr más grande; este documento no lo hace.

No pruebes subidas de video grandes en staging y en producción a la vez.

## A. Supabase

1. Crea un proyecto nuevo en el plan Free (organización Free distinta si producción está en Pro). Región: Ohio `us-east-2` si quieres igualar producción, o la región por defecto.
2. En Database → Connection string copia:
   - **Transaction pooler**, puerto **6543**, y añade `?pgbouncer=true` si no viene. Esa es `DATABASE_URL`.
   - **Direct** o **Session**, puerto **5432**, sin `pgbouncer=true`. Esa es `DIRECT_URL`.
3. Si la contraseña tiene `$`, `@` u otros raros, codifícalos en la URL (`$` → `%24`, `@` → `%40`). Compose también interpreta `$`.

No pegues esas URLs en el repositorio ni en un chat.

## B. DNS (antes de recargar Caddy)

En Cloudflare, registro **A**:

- Nombre: `staging-api`
- IPv4: `64.177.59.249`
- Proxy **apagado** (nube gris, DNS only), igual que `api`

Espera a que resuelva:

```bash
dig +short staging-api.luxtimee.com
```

Tiene que mostrar `64.177.59.249` antes del paso D.

## C. Copiar archivos

Desde el repo de este PR (no hace falta entrar al servidor para compilar).

Windows (PowerShell), en la carpeta del repo:

```powershell
scp deploy/vps/staging/docker-compose.yml deploy/vps/staging/.env.staging.example deploy/vps/staging/*.sh deploy@64.177.59.249:~/luxtimee-staging/
```

Antes, en el servidor: `mkdir -p ~/luxtimee-staging`.

Shell Unix:

```bash
ssh deploy@64.177.59.249 'mkdir -p ~/luxtimee-staging'
scp deploy/vps/staging/docker-compose.yml deploy/vps/staging/.env.staging.example deploy/vps/staging/*.sh deploy@64.177.59.249:~/luxtimee-staging/
```

Caddyfile, **después** de la copia de seguridad del paso D. No subas ni reemplaces `~/luxtimee/.env`.

En el servidor, si hace falta: `sed -i 's/\r$//' ~/luxtimee-staging/*.sh`.

## D. Caddy, una sola vez

```bash
ssh -t deploy@64.177.59.249
cd ~/luxtimee
cp Caddyfile "Caddyfile.bak-$(date +%Y%m%d)"
```

Sal del SSH y copia el `deploy/vps/Caddyfile` nuevo **encima** de `~/luxtimee/Caddyfile` (el bloque `{$API_DOMAIN}` no cambia; se agrega `staging-api.luxtimee.com`).

```bash
cd ~/luxtimee
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
curl -fsS https://api.luxtimee.com/api/v1/health
```

Si el health de **producción** no responde, vuelve atrás **antes** de seguir:

```bash
cd ~/luxtimee
cp "Caddyfile.bak-AAAAMMDD" Caddyfile
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
curl -fsS https://api.luxtimee.com/api/v1/health
```

Ese reload no recrea el contenedor de la API. `staging-api.luxtimee.com` dará 502 hasta que el contenedor de staging exista: es normal.

## E. Secretos y red

En el servidor:

```bash
cd ~/luxtimee-staging
bash ./set-env-staging.sh
```

Escribes tú, en oculto:

- URLs de la base **de staging** (no las de producción).
- JWT nuevos (`g` para generar). No copies los de `~/luxtimee/.env`.
- `CLIENT_IP_SECRET` nuevo. El mismo valor va en Vercel **Preview** como `NUXT_CLIENT_IP_SECRET`.
- `STAFF_LOGIN_SLUG` nuevo, distinto de producción y de `dev-portal-lx9k2`. El mismo en Preview como `NUXT_PUBLIC_STAFF_LOGIN_SLUG`.
- Cloudinary: misma cuenta si quieres, carpeta `luxtimee/staging/watches`.
- `SEED_ADMIN_PASSWORD`: solo para los usuarios falsos.
- Deja vacíos WhatsApp, SMTP, Resend, GA4 y Sentry.

El script solo escribe `~/luxtimee-staging/.env` (modo 600).

La red de Docker se detecta al desplegar (`docker inspect` de `luxtimee-caddy-1` o `luxtimee-api-1`) y se guarda como `LUXTIMEE_DOCKER_NETWORK`. No la inventes.

## F. Base, seed y humo

```bash
cd ~/luxtimee-staging
bash ./backup-staging.sh
bash ./migrate-staging.sh status
bash ./migrate-staging.sh deploy
```

En `deploy` hay que escribir `MIGRAR-STAGING`. `MIGRAR` no sirve. El backup tiene que llamarse `staging-luxtimee-….dump` (menos de 2 horas). Un archivo `luxtimee-….dump` es de producción y este script no lo usa.

```bash
CONFIRM_STAGING_SEED=SI bash ./seed-staging.sh
bash ./deploy-staging.sh sha-REEMPLAZA_CON_EL_SHA_COMPLETO
bash ~/luxtimee/smoke-test.sh https://staging-api.luxtimee.com
```

Usuarios falsos (misma contraseña `SEED_ADMIN_PASSWORD`):

- `staging-superadmin@example.test`
- `staging-admin@example.test`
- `staging-vendedor@example.test`
- `staging-cliente@example.test`

## G. Vercel (solo Preview)

**No abras Environment = Production.**

Proyecto → Settings → Environment Variables → **Preview**:

| Variable | Valor |
|---|---|
| `NUXT_PUBLIC_APP_ENV` | `staging` |
| `NUXT_API_UPSTREAM_URL` | `https://staging-api.luxtimee.com` (sin `/api/v1`) |
| `NUXT_API_INTERNAL_URL` | `https://staging-api.luxtimee.com/api/v1` |
| `NUXT_PUBLIC_API_UPLOAD_URL` | `https://staging-api.luxtimee.com/api/v1` |
| `NUXT_PUBLIC_API_ASSETS_URL` | `https://staging-api.luxtimee.com` |
| `NUXT_PUBLIC_STAFF_LOGIN_SLUG` | el mismo `STAFF_LOGIN_SLUG` de staging |
| `NUXT_CLIENT_IP_SECRET` | el mismo `CLIENT_IP_SECRET` de staging |

Plantilla sin secretos: `apps/web/.env.preview.example`.

Redeploy del Preview. Abre la URL `*.vercel.app`. Tiene que verse el banner **PRUEBAS / STAGING** en la tienda, el login y el admin. Entra con un usuario `@example.test`.

Production debe seguir con `NUXT_API_UPSTREAM_URL=https://api.luxtimee.com` y **sin** `NUXT_PUBLIC_APP_ENV=staging`.

## H. Opcional

- Google: en la consola OAuth, agrega `https://staging-api.luxtimee.com/api/v1/auth/google/callback`. Si no lo haces, deja vacíos `GOOGLE_OAUTH_CLIENT_ID` y `GOOGLE_OAUTH_CLIENT_SECRET`.
- Más adelante puedes colgar `staging.luxtimee.com` como alias del proyecto Vercel y sumar ese origen a `FRONTEND_URL` de staging. No apuntes el dominio de la tienda real.

## I. Día a día

Solo staging:

```bash
cd ~/luxtimee-staging
bash ./deploy-staging.sh sha-COMPLETO
bash ./deploy-staging.sh stop
bash ./deploy-staging.sh start
```

`stop` libera la RAM. No toca `luxtimee-api-1` ni Caddy.

Imagen de una rama sin merge: GitHub → Actions → `api-image.yml` → Run workflow. No hay deploy automático ni a producción ni a staging.

Merge a `main` **no** migra producción. Primero el sha en staging (`migrate-staging.sh` + smoke). La migración de producción sigue siendo el runbook del sábado, a mano, con `MIGRAR`.

## J. Supabase pausado

Si el proyecto Free lleva ~una semana quieto, el panel lo pausa y la API de staging no conecta. En el dashboard de Supabase: Restore / Unpause. Luego:

```bash
cd ~/luxtimee-staging
bash ./deploy-staging.sh start
```

## K. RAM y dinero

- Staging: `mem_limit` 384m y `NODE_OPTIONS=--max-old-space-size=256`. Producción sigue en 1400m / 1024.
- Apaga staging cuando no lo uses.
- Postgres de respaldo en el VPS existe solo con `docker compose --profile local-db` y **no** es el camino normal. No publica puertos. Hace falta `LOCAL_DB_PASSWORD` en el `.env` de staging antes de usarlo. No lo enciendas junto a la prueba de videos.

## L. Qué no hace este cambio

No fusiona el PR. No edita `~/luxtimee/.env`. No migra la base de producción. No apunta `www.luxtimee.com` a staging. No restaura datos reales de clientes. No manda WhatsApp ni correo si esas variables quedan vacías.

## Fallback de base en el VPS

Solo si no puedes crear el segundo proyecto Free. En `~/luxtimee-staging/.env` define `LOCAL_DB_PASSWORD` y URLs hacia el host `staging-db` (puerto 5432, sin exponer 0.0.0.0). Luego:

```bash
cd ~/luxtimee-staging
docker compose --profile local-db up -d
```

El servicio `staging-db` no arranca con un `up` normal.
