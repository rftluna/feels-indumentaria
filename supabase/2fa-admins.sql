-- Verificación en dos pasos (2FA) obligatoria para el panel.
-- Desde este cambio, una cuenta de la tabla admins solo tiene permisos de administradora
-- cuando inició sesión con contraseña + código de la app de autenticación (nivel "aal2").
-- Con solo la contraseña, la base la trata como una clienta más: no ve pedidos ni puede
-- cambiar productos, aunque alguien haya robado la contraseña.
--
-- Cuándo correrlo: después de publicar la versión del panel que pide el código.
-- Se puede correr antes también: al entrar, el panel pide activar el 2FA y recién ahí da acceso.
-- Supabase → SQL Editor → pegar → Run. Se puede correr más de una vez.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ¿Una administradora perdió el celular? Borrale el factor y al volver a entrar activa uno nuevo:
--   delete from auth.mfa_factors
--   where user_id = (select id from auth.users where email = 'EMAIL_DE_LA_ADMINISTRADORA');
-- Para volver atrás (sin 2FA obligatorio), correr de nuevo la definición de is_admin de schema.sql.
