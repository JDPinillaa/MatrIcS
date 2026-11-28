export const DATABASE_CONNECTION_PORT = Symbol('DATABASE_CONNECTION_PORT');

/** Operaciones disponibles dentro de una transacción abierta. */
export interface ITransactionConnection {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

/**
 * Puerto de conexión a base de datos para desacoplar casos de uso
 * del motor o librería concreta (Principio de Inversión de Dependencias).
 */
export interface IDatabaseConnection {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /**
   * Ejecuta `work` dentro de una transacción: si lanza, se hace ROLLBACK de
   * todas las escrituras hechas con la conexión entregada.
   */
  transaction<T>(work: (tx: ITransactionConnection) => Promise<T>): Promise<T>;
  checkConnection(): Promise<boolean>;
}
