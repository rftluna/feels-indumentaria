# Copias de seguridad de la base de datos

El plan Free de Supabase **no guarda copias de seguridad**. Por eso este repositorio hace una
copia propia todas las semanas, como recomienda Supabase para ese plan.

## Qué se guarda y dónde

| | |
|---|---|
| **Cuándo** | Todos los lunes a las 03:23 (hora de Argentina), y cuando se pida a mano. |
| **Qué incluye** | Toda la base: productos, categorías, pedidos, arrepentimientos, newsletter, cuentas de clientas (`auth.users`), administradoras, registro de actividad, reglas de acceso (RLS), funciones y triggers. |
| **Qué NO incluye** | Las **fotos** (los archivos de Storage: la base solo guarda su ubicación), las claves de la API, la configuración de Auth (mails, URLs) y las variables de Vercel. |
| **Dónde** | GitHub → pestaña **Actions** → flujo **Copia de seguridad** → cada ejecución → sección **Artifacts**. |
| **Cuánto tiempo** | 90 días (unas 13 copias semanales). |
| **Formato** | Un archivo `copia-AAAA-MM-DD.7z` cifrado (AES-256) con `roles.sql`, `esquema.sql` y `datos.sql` adentro. |

El repositorio es público: por eso la copia va **cifrada**. Sin la contraseña (`BACKUP_PASSWORD`)
el archivo no se puede abrir, ni siquiera para ver los nombres de los archivos de adentro.

## Configuración (una sola vez)

En GitHub: **Settings → Secrets and variables → Actions → New repository secret**.

1. **`SUPABASE_DB_URL`**: en Supabase, botón **Conectar** (arriba) → **Directo / Cadena de conexión**
   → **Session pooler** → copiar la URI y reemplazar `[YOUR-PASSWORD]` por la contraseña de la base.
   - Tiene que ser el *Session pooler*: GitHub no se puede conectar a la conexión directa (IPv6).
   - Si no sabés la contraseña: Supabase → **Project Settings → Database → Reset database password**.
     Cambiarla no afecta a la tienda (la web usa las claves de la API, no esta contraseña).
     Usá una de solo letras y números (los símbolos rompen la URI).
2. **`BACKUP_PASSWORD`**: una contraseña larga (16 caracteres o más) para cifrar las copias.
   **Guardala en un gestor de contraseñas**: si se pierde, las copias no se pueden abrir.

Para probar: **Actions → Copia de seguridad → Run workflow**. En 1 o 2 minutos aparece el archivo.

## Abrir una copia

1. GitHub → **Actions → Copia de seguridad** → elegir una ejecución con ✓ → **Artifacts** → descargar.
2. GitHub entrega un `.zip`; adentro está el `.7z`.
3. Abrir el `.7z` con [7-Zip](https://www.7-zip.org/) e ingresar la contraseña `BACKUP_PASSWORD`.

## Restaurar

> Restaurar **reemplaza** datos. Probalo primero en un proyecto de Supabase nuevo y vacío.

Hace falta `psql` (viene con PostgreSQL; en Windows: instalador de postgresql.org, opción
"Command Line Tools"). Con la cadena de conexión del proyecto de destino:

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file esquema.sql --command "SET session_replication_role = replica" --file datos.sql --dbname "CADENA_DE_CONEXION_DEL_DESTINO"
```

`session_replication_role = replica` desactiva los triggers mientras se cargan los datos (así el
stock y el registro de actividad no se modifican dos veces).

Después de restaurar en un proyecto nuevo:
- Cargar las fotos de nuevo desde el panel (o copiar el bucket `fotos`).
- Configurar Auth: Site URL, Redirect URLs, "Confirm email" y SMTP.
- Actualizar en Vercel `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` del proyecto nuevo.
- Controlar: `select count(*) from public.products;` y `select count(*) from auth.users;`.

## Mantenimiento

- **Cada 3 meses**: restaurar una copia en un proyecto de prueba para comprobar que sirve.
- Si una ejecución falla, GitHub avisa por mail. Las causas más comunes: cambió la contraseña de
  la base (actualizar `SUPABASE_DB_URL`) o el proyecto de Supabase quedó pausado por inactividad.
- GitHub **pausa los flujos programados** de un repositorio público tras 60 días sin cambios: si
  llega ese aviso, entrar a **Actions → Copia de seguridad → Enable workflow**.
