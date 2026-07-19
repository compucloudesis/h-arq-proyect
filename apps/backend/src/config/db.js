import { Pool } from "pg";
import { dbConfig } from "./env.js";

export const pool = new Pool(dbConfig);

export async function withConnection(callback) {
  const client = await pool.connect();
  try {
    await client.query("SET search_path TO hotel_mvp, public");
    return await callback(client);
  } finally {
    client.release();
  }
}

export async function withTenant(tenantId, userId, callback) {
  return withConnection(async (client) => {
    await client.query("BEGIN");
    try {
      if (tenantId) {
        await client.query("SELECT set_config('app.inquilino_id', $1, true)", [tenantId]);
      }
      if (userId) {
        await client.query("SELECT set_config('app.usuario_id', $1, true)", [userId]);
      }
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}
