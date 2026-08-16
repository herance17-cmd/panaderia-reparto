export type TipoPago = "inmediato" | "acumulado" | "punto_venta";

export interface Producto {
  id: string;
  nombre: string;
  unidad: "unidad" | "kg";
  precio_actual: number;
}

export interface Cliente {
  id: string;
  nombre: string;
  tipo_entidad: string;
  repartidor_habitual_id: string | null;
  punto_venta_referencia: string | null;
}

export interface ItemInventario {
  producto_id: string;
  nombre: string;
  cantidad_cargada: number;
  cantidad_entregada: number;
}

export interface EntregaPendienteSync {
  id: string; // uuid generado en cliente — se usa como clave de idempotencia
  fecha: string;
  cliente_id: string;
  producto_id: string;
  cantidad: number;
  cobrar_ahora: boolean;
  sincronizado: boolean;
  creado_en: string;
}
