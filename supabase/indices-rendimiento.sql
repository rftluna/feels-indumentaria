-- Índices para que el catálogo responda rápido aunque crezca la cantidad de productos.
-- Se puede correr más de una vez (no duplica nada). Supabase → SQL Editor → pegar → Run.

-- Filtrar por categoría (/productos?categoria=...)
create index if not exists products_category_idx on public.products (category_id) where active;

-- Listado general y "New in": productos activos ordenados por fecha de carga
create index if not exists products_activos_fecha_idx on public.products (created_at desc, id desc) where active;

-- Ofertas: solo productos activos con promoción
create index if not exists products_ofertas_idx on public.products (id) where active and promo_percent is not null;

-- Pedidos en el panel, del más nuevo al más viejo
create index if not exists orders_fecha_idx on public.orders (created_at desc);

-- Ítems de cada pedido (Postgres no indexa solo las claves foráneas)
create index if not exists order_items_order_idx on public.order_items (order_id);
