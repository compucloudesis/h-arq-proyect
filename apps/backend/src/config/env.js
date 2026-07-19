export const PORT = Number(process.env.PORT || 4000);
export const TAX_RATE = 0.18;
export const DEFAULT_TENANT_CODE = process.env.HOTEL_TENANT_CODE || "HOTEL-DEMO";
export const DEFAULT_DB_NAME = process.env.DB_NAME || "hotel_saas_mvp_local";

export const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: DEFAULT_DB_NAME,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  // Soporte para SSL (por ejemplo, para conectar a Cloud SQL por IP pública de forma segura)
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
};
