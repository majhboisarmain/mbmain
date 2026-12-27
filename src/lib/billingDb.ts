import pg from 'pg';

const globalForBillingDb = globalThis as unknown as {
  billingPool?: pg.Pool;
  billingTableReady?: Promise<void>;
};

const connectionString =
  process.env.BILLING_DATABASE_URL || process.env.DATABASE_URL || '';

export const billingPool =
  globalForBillingDb.billingPool ??
  new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

globalForBillingDb.billingPool = billingPool;

export async function ensureBillingTable(): Promise<void> {
  if (!globalForBillingDb.billingTableReady) {
    globalForBillingDb.billingTableReady = (async () => {
      await billingPool.query(`
        CREATE TABLE IF NOT EXISTS billing_invoices (
          id SERIAL PRIMARY KEY,
          invoice_number VARCHAR(40) NOT NULL,
          business_id INTEGER NOT NULL,
          owner_phone VARCHAR(20) NOT NULL,
          business_name TEXT NOT NULL,
          business_address TEXT DEFAULT '',
          business_phone VARCHAR(30) DEFAULT '',
          business_gstin VARCHAR(30) DEFAULT '',
          customer_name TEXT NOT NULL,
          customer_phone VARCHAR(20) DEFAULT '',
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
          discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
          gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 0,
          gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
          total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
          payment_mode VARCHAR(20) NOT NULL DEFAULT 'Cash',
          payment_status VARCHAR(20) NOT NULL DEFAULT 'Paid',
          notes TEXT DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await billingPool.query(`
        CREATE INDEX IF NOT EXISTS idx_billing_biz_created
        ON billing_invoices (business_id, created_at DESC);
      `);
      await billingPool.query(`
        CREATE INDEX IF NOT EXISTS idx_billing_owner_created
        ON billing_invoices (owner_phone, created_at DESC);
      `);
    })().catch((err) => {
      globalForBillingDb.billingTableReady = undefined;
      throw err;
    });
  }
  return globalForBillingDb.billingTableReady;
}
