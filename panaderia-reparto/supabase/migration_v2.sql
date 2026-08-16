-- =========================================================
-- Migración v2 — login real, entrega+pago transaccional,
-- trazabilidad de correcciones.
--
-- Es INCREMENTAL: no borra nada de lo que ya tengas cargado.
-- Ejecútala en el SQL Editor de Supabase, tal como hiciste
-- con schema.sql la primera vez.
-- =========================================================

-- ---------------------------------------------------------
-- 1. El PIN ya no se guarda como texto en la tabla. A partir
--    de ahora el PIN es la contraseña de una cuenta técnica
--    de Supabase Auth por repartidor (gestionada por el
--    propio Supabase, con el mismo nivel de seguridad que
--    cualquier contraseña). Quitamos la columna insegura.
-- ---------------------------------------------------------
alter table repartidores drop column if exists pin_acceso;

-- ---------------------------------------------------------
-- 1.b. Fallo de seguridad detectado en la auditoría: la vista
--      saldo_clientes se creó sin "security_invoker", lo que
--      en Postgres significa que se salta los permisos por
--      rol (RLS) de las tablas que consulta — un repartidor
--      podría leer, sin querer la app permitirlo, el saldo de
--      TODOS los clientes de TODOS los repartidores. Se
--      corrige para que respete siempre los mismos permisos
--      que si la consulta la hiciera directamente.
-- ---------------------------------------------------------
alter view saldo_clientes set (security_invoker = true);

-- ---------------------------------------------------------
-- 2. Vista pública (solo nombre) para que la pantalla de
--    login del repartidor pueda mostrar el selector de
--    nombre ANTES de que nadie haya iniciado sesión. No
--    expone teléfono ni ningún dato sensible.
-- ---------------------------------------------------------
create or replace view repartidores_login as
  select id, nombre from repartidores where activo = true;

grant select on repartidores_login to anon, authenticated;

-- ---------------------------------------------------------
-- 3. Bootstrap del primer admin: la tabla admins solo se
--    puede rellenar desde la propia app (política is_admin())
--    salvo la primerísima vez, que no hay ningún admin
--    todavía. Esta política permite que la persona que se
--    acabe de registrar se añada a sí misma SOLO si la tabla
--    está vacía. En cuanto exista un admin, esta puerta se
--    cierra sola.
-- ---------------------------------------------------------
create policy admin_bootstrap_insert on admins for insert
  with check (
    auth_user_id = auth.uid()
    and not exists (select 1 from admins)
  );

-- ---------------------------------------------------------
-- 4. Tabla de ajustes/correcciones. En vez de dejar que se
--    edite una entrega o un pago ya registrado (lo que
--    borraría el rastro), toda corrección queda anotada
--    aquí, con quién la hizo, cuándo, y por qué.
-- ---------------------------------------------------------
create table if not exists ajustes (
  id uuid primary key default gen_random_uuid(),
  entrega_id uuid references entregas(id),
  pago_id uuid references pagos(id),
  motivo text not null,
  valor_anterior jsonb,
  valor_nuevo jsonb,
  admin_id uuid not null,
  creado_en timestamptz not null default now()
);

alter table ajustes enable row level security;
create policy admin_full_access_ajustes on ajustes for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------
-- 5. registrar_entrega(): una entrega y, si se cobra en el
--    momento, su pago, en un único paso atómico. Comprueba
--    que hay inventario suficiente ANTES de guardar nada
--    (si no, la operación entera se cancela con un mensaje
--    claro) — esto es la comprobación que antes solo se
--    hacía "de mentira" en el móvil.
-- ---------------------------------------------------------
create or replace function registrar_entrega(
  p_cliente_id uuid,
  p_producto_id uuid,
  p_cantidad numeric,
  p_cobrar_ahora boolean default false,
  p_fecha date default current_date,
  p_idempotency_key uuid default null
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_repartidor_id uuid;
  v_precio numeric(10,2);
  v_cargado numeric(10,2);
  v_ya_entregado numeric(10,2);
  v_disponible numeric(10,2);
  v_entrega_id uuid;
  v_importe numeric(10,2);
begin
  v_repartidor_id := repartidor_actual();
  if v_repartidor_id is null then
    raise exception 'No autenticado como repartidor';
  end if;

  -- Idempotencia: si el móvil registró esto sin conexión y lo reintenta
  -- al recuperar señal, no queremos duplicar la entrega. El móvil manda
  -- siempre el mismo identificador para el mismo registro.
  if p_idempotency_key is not null then
    select id into v_entrega_id from entregas where id = p_idempotency_key;
    if found then
      return v_entrega_id;
    end if;
  end if;

  if p_cantidad <= 0 then
    raise exception 'La cantidad debe ser mayor que cero';
  end if;

  select precio_actual into v_precio from productos where id = p_producto_id and activo = true;
  if v_precio is null then
    raise exception 'Producto no encontrado o inactivo';
  end if;

  select coalesce(sum(cantidad_cargada), 0) into v_cargado
    from inventario_diario
    where fecha = p_fecha and repartidor_id = v_repartidor_id and producto_id = p_producto_id;

  select coalesce(sum(cantidad), 0) into v_ya_entregado
    from entregas
    where fecha = p_fecha and repartidor_id = v_repartidor_id and producto_id = p_producto_id;

  v_disponible := v_cargado - v_ya_entregado;

  if p_cantidad > v_disponible then
    raise exception 'Inventario insuficiente: quedan % y se han pedido %', v_disponible, p_cantidad;
  end if;

  v_importe := p_cantidad * v_precio;

  insert into entregas (
    id, fecha, repartidor_id, cliente_id, producto_id, cantidad, precio_aplicado,
    registrado_por_tipo, registrado_por_id
  ) values (
    coalesce(p_idempotency_key, gen_random_uuid()), p_fecha, v_repartidor_id, p_cliente_id, p_producto_id, p_cantidad, v_precio,
    'repartidor', v_repartidor_id
  ) returning id into v_entrega_id;

  if p_cobrar_ahora then
    insert into pagos (cliente_id, entrega_id, tipo, importe, registrado_por_tipo, registrado_por_id)
    values (p_cliente_id, v_entrega_id, 'inmediato', v_importe, 'repartidor', v_repartidor_id);
  end if;

  return v_entrega_id;
end;
$$;

revoke all on function registrar_entrega from public;
grant execute on function registrar_entrega to authenticated;

-- ---------------------------------------------------------
-- 6. registrar_cobro(): cuando un cliente liquida una deuda
--    que tenía acumulada (no ligada a una entrega concreta
--    del día). El punto de venta / albarán sigue reservado
--    solo para el admin gracias al CHECK que ya existía en
--    la tabla pagos.
-- ---------------------------------------------------------
create or replace function registrar_cobro(
  p_cliente_id uuid,
  p_importe numeric,
  p_tipo tipo_pago default 'acumulado'
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_repartidor_id uuid;
  v_pago_id uuid;
begin
  if p_importe <= 0 then
    raise exception 'El importe debe ser mayor que cero';
  end if;

  if is_admin() then
    insert into pagos (cliente_id, tipo, importe, registrado_por_tipo, registrado_por_id)
    values (p_cliente_id, p_tipo, p_importe, 'admin', auth.uid())
    returning id into v_pago_id;
  else
    v_repartidor_id := repartidor_actual();
    if v_repartidor_id is null then
      raise exception 'No autenticado';
    end if;
    if p_tipo = 'punto_venta' then
      raise exception 'Solo el admin puede registrar pagos de punto de venta';
    end if;
    insert into pagos (cliente_id, tipo, importe, registrado_por_tipo, registrado_por_id)
    values (p_cliente_id, p_tipo, p_importe, 'repartidor', v_repartidor_id)
    returning id into v_pago_id;
  end if;

  return v_pago_id;
end;
$$;

revoke all on function registrar_cobro from public;
grant execute on function registrar_cobro to authenticated;
