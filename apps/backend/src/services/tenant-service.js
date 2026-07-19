import { pool } from "../config/db.js";
import { DEFAULT_DB_NAME, DEFAULT_TENANT_CODE } from "../config/env.js";

export async function getTenantContextByCode(tenantCode = DEFAULT_TENANT_CODE) {
  const { rows } = await pool.query(
    `
      SELECT i.id AS inquilino_id,
             i.codigo AS inquilino_codigo,
             s.id AS sede_id,
             s.codigo AS sede_codigo
        FROM hotel_mvp.inquilinos i
        LEFT JOIN hotel_mvp.sedes s
          ON s.inquilino_id = i.id
         AND s.es_principal = TRUE
       WHERE i.codigo = $1
       LIMIT 1
    `,
    [tenantCode]
  );
  if (!rows[0]) throw new Error(`No se encontro el inquilino ${tenantCode} en ${DEFAULT_DB_NAME}`);
  return rows[0];
}

export async function getTenantContextById(tenantId) {
  const { rows } = await pool.query(
    `
      SELECT i.id AS inquilino_id,
             i.codigo AS inquilino_codigo,
             s.id AS sede_id,
             s.codigo AS sede_codigo
        FROM hotel_mvp.inquilinos i
        LEFT JOIN hotel_mvp.sedes s
          ON s.inquilino_id = i.id
         AND s.es_principal = TRUE
       WHERE i.id = $1
       LIMIT 1
    `,
    [tenantId]
  );
  if (!rows[0]) throw new Error(`No se encontro el inquilino ${tenantId} en ${DEFAULT_DB_NAME}`);
  return rows[0];
}

export async function getTenantContext() {
  return getTenantContextByCode(DEFAULT_TENANT_CODE);
}
