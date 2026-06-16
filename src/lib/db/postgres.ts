import { Pool, PoolConfig, QueryResultRow } from "pg";
import { IConfig } from "../../common/config.js";

/** Thin Postgres seam. Lazily constructs a single pool; never connects until queried. */
export interface IPostgresClient {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]>;
  close(): Promise<void>;
}

/**
 * Create the Postgres client. The pool is created on first use, so importing /
 * wiring this never opens a connection — tests can run without a live DB.
 */
export function createPostgresClient(config: IConfig): IPostgresClient {
  let pool: Pool | null = null;

  const getPool = (): Pool => {
    if (!pool) {
      const poolConfig: PoolConfig = {
        host: config.POSTGRES_HOST,
        port: config.POSTGRES_PORT,
        user: config.POSTGRES_USER,
        password: config.POSTGRES_PASSWORD,
        database: config.POSTGRES_DB,
      };
      pool = new Pool(poolConfig);
    }
    return pool;
  };

  return {
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      params?: unknown[],
    ): Promise<T[]> {
      const result = await getPool().query<T>(text, params as unknown[]);
      return result.rows;
    },
    async close(): Promise<void> {
      if (pool) {
        await pool.end();
        pool = null;
      }
    },
  };
}
