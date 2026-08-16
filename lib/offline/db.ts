import Dexie, { type Table } from "dexie";
import type { EntregaPendienteSync } from "@/lib/types";

// Base de datos local (IndexedDB) para guardar entregas mientras el
// repartidor no tiene conexión, y sincronizarlas después.
class OfflineDB extends Dexie {
  entregas!: Table<EntregaPendienteSync, string>;

  constructor() {
    super("reparto_offline");
    this.version(1).stores({
      // "sincronizado" indexado para poder pedir rápido "todo lo pendiente de subir"
      entregas: "id, sincronizado, fecha, repartidor_id",
    });
  }
}

export const offlineDB = new OfflineDB();

export async function guardarEntregaLocal(entrega: EntregaPendienteSync) {
  await offlineDB.entregas.put(entrega);
}

export async function entregasPendientesDeSync() {
  return offlineDB.entregas.filter((e) => !e.sincronizado).toArray();
}

export async function marcarSincronizada(id: string) {
  await offlineDB.entregas.update(id, { sincronizado: true });
}
