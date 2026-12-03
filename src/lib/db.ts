import postgres, { type Sql } from "postgres";

let client: Sql | undefined;
let schemaReady: Promise<void> | undefined;

export function getDb(): Sql {
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta configurar DATABASE_URL para conectar con PostgreSQL.");
  }

  client ??= postgres(process.env.DATABASE_URL, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
  });

  return client;
}

export async function ensureImagesTable(): Promise<void> {
  if (!schemaReady) {
    schemaReady = getDb()
      .unsafe(`
        CREATE TABLE IF NOT EXISTS gallery_images (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(120) NOT NULL,
          description VARCHAR(1000) NOT NULL DEFAULT '',
          image_url TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = undefined;
        throw error;
      });
  }

  await schemaReady;
}
