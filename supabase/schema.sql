-- =========================================================
-- Sistema de Control de Reparto — Esquema de base de datos
-- Motor: PostgreSQL (Supabase)
-- =========================================================

-- ---------- Extensiones ----------
create extension if not exists "pgcrypto";

-- ---------- Tipos ----------
create type rol_usuario as enum ('admin', 'repartidor');
create type tipo_pago as enum ('inmediato', 'acumulado', 'punto_venta');
create type unidad_producto as enum ('unidad', 'kg');

-- ---------- Repartidores ----------
create table repartidores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  pin_acceso text not null unique, -- PIN numérico de login rápido (hash en producción)
  auth_user_id uuid references auth.users(id), -- vínculo con Supabase Auth
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Admins ----------
create table admins (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  auth_user_id uuid references auth.users(id) not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Clientes ----------
create table clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo_entidad text not null default 'bar', -- bar, restaurante, otro
  direccion text,
  telefono text,
  repartidor_habitual_id uuid references repartidores(id),
  punto_venta_referencia text, -- panadería/punto de venta cercano donde puede pagar (texto libre, fuera de alcance del sistema)
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Productos ----------
create table productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  unidad unidad_producto not null default 'unidad',
  precio_actual numeric(10,2) not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Inventario diario asignado a cada repartidor ----------
create table inventario_diario (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  repartidor_id uuid not null references repartidores(id),
  producto_id uuid not null references productos(id),
  cantidad_cargada numeric(10,2) not null,
  creado_por uuid, -- admin que lo asignó
  creado_en timestamptz not null default now(),
  unique (fecha, repartidor_id, producto_id)
);

-- ---------- Entregas (registro de lo que se lleva a cada cliente) ----------
create table entregas (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  hora timestamptz not null default now(),
  repartidor_id uuid not null references repartidores(id),
  cliente_id uuid not null references clientes(id),
  producto_id uuid not null references productos(id),
  cantidad numeric(10,2) not null,
  precio_aplicado numeric(10,2) not null,
  importe numeric(10,2) generated always as (cantidad * precio_aplicado) stored,
  registrado_por_tipo rol_usuario not null,
  registrado_por_id uuid not null,
  editable boolean not null default false, -- por diseño, solo el admin corrige (vía nueva entrada de ajuste)
  creado_en timestamptz not null default now()
);

-- ---------- Devoluciones de fin de jornada ----------
create table devoluciones (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  repartidor_id uuid not null references repartidores(id),
  producto_id uuid not null references productos(id),
  cantidad_devuelta numeric(10,2) not null,
  registrado_por_tipo rol_usuario not null,
  registrado_por_id uuid not null,
  creado_en timestamptz not null default now()
);

-- ---------- Pagos ----------
create table pagos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  entrega_id uuid references entregas(id), -- opcional: puede saldar una entrega concreta o un acumulado general
  tipo tipo_pago not null,
  importe numeric(10,2) not null,
  fecha timestamptz not null default now(),
  registrado_por_tipo rol_usuario not null,
  registrado_por_id uuid not null,
  referencia_albaran text, -- solo aplica cuando tipo = 'punto_venta'
  creado_en timestamptz not null default now(),
  constraint chk_punto_venta_admin check (
    tipo <> 'punto_venta' or registrado_por_tipo = 'admin'
  )
);

-- ---------- Liquidaciones periódicas con cada repartidor ----------
create table liquidaciones_repartidor (
  id uuid primary key default gen_random_uuid(),
  repartidor_id uuid not null references repartidores(id),
  periodo_inicio date not null,
  periodo_fin date not null,
  total_entregado numeric(10,2) not null default 0,
  total_cobrado_efectivo numeric(10,2) not null default 0,
  total_pendiente numeric(10,2) not null default 0,
  cerrado_por uuid, -- admin
  fecha_cierre timestamptz,
  creado_en timestamptz not null default now()
);

-- =========================================================
-- Vista de saldo pendiente por cliente
-- =========================================================
create view saldo_clientes as
select
  c.id as cliente_id,
  c.nombre,
  coalesce(sum(e.importe), 0) as total_entregado,
  coalesce((select sum(p.importe) from pagos p where p.cliente_id = c.id), 0) as total_pagado,
  coalesce(sum(e.importe), 0) - coalesce((select sum(p.importe) from pagos p where p.cliente_id = c.id), 0) as saldo_pendiente
from clientes c
left join entregas e on e.cliente_id = c.id
group by c.id, c.nombre;

-- =========================================================
-- Row Level Security
-- =========================================================
alter table repartidores enable row level security;
alter table admins enable row level security;
alter table clientes enable row level security;
alter table productos enable row level security;
alter table inventario_diario enable row level security;
alter table entregas enable row level security;
alter table devoluciones enable row level security;
alter table pagos enable row level security;
alter table liquidaciones_repartidor enable row level security;

-- Helper: ¿el usuario autenticado es admin?
create or replace function is_admin() returns boolean as $$
  select exists (
    select 1 from admins where auth_user_id = auth.uid() and activo = true
  );
$$ language sql stable security definer;

-- Helper: id de repartidor del usuario autenticado (si lo es)
create or replace function repartidor_actual() returns uuid as $$
  select id from repartidores where auth_user_id = auth.uid() and activo = true;
$$ language sql stable security definer;

-- Admin: acceso total a todo
create policy admin_full_access_clientes on clientes for all using (is_admin()) with check (is_admin());
create policy admin_full_access_productos on productos for all using (is_admin()) with check (is_admin());
create policy admin_full_access_repartidores on repartidores for all using (is_admin()) with check (is_admin());
create policy admin_full_access_inventario on inventario_diario for all using (is_admin()) with check (is_admin());
create policy admin_full_access_liquidaciones on liquidaciones_repartidor for all using (is_admin()) with check (is_admin());

-- Repartidor: solo lectura de clientes/productos activos
create policy repartidor_read_clientes on clientes for select using (repartidor_actual() is not null);
create policy repartidor_read_productos on productos for select using (repartidor_actual() is not null);

-- Repartidor: solo ve su propio inventario diario
create policy repartidor_read_inventario on inventario_diario for select
  using (repartidor_id = repartidor_actual());

-- Entregas: admin todo; repartidor solo inserta y lee las suyas, nunca actualiza/borra
create policy admin_full_access_entregas on entregas for all using (is_admin()) with check (is_admin());
create policy repartidor_insert_entregas on entregas for insert
  with check (repartidor_id = repartidor_actual() and registrado_por_tipo = 'repartidor' and registrado_por_id = repartidor_actual());
create policy repartidor_read_entregas on entregas for select
  using (repartidor_id = repartidor_actual());

-- Devoluciones: mismo patrón que entregas
create policy admin_full_access_devoluciones on devoluciones for all using (is_admin()) with check (is_admin());
create policy repartidor_insert_devoluciones on devoluciones for insert
  with check (repartidor_id = repartidor_actual() and registrado_por_tipo = 'repartidor' and registrado_por_id = repartidor_actual());
create policy repartidor_read_devoluciones on devoluciones for select
  using (repartidor_id = repartidor_actual());

-- Pagos: admin todo (incluye punto_venta); repartidor solo inmediato/acumulado propios
create policy admin_full_access_pagos on pagos for all using (is_admin()) with check (is_admin());
create policy repartidor_insert_pagos on pagos for insert
  with check (
    registrado_por_tipo = 'repartidor'
    and registrado_por_id = repartidor_actual()
    and tipo in ('inmediato', 'acumulado')
  );
create policy repartidor_read_pagos on pagos for select
  using (
    exists (
      select 1 from entregas e
      where e.cliente_id = pagos.cliente_id and e.repartidor_id = repartidor_actual()
    )
  );

-- Admins: solo el propio admin puede leer su fila (gestión de altas vía panel de Supabase o función admin)
create policy admin_read_self on admins for select using (auth_user_id = auth.uid());
