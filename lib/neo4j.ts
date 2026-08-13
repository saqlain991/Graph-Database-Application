import neo4j, { Driver, Session, QueryResult } from "neo4j-driver";

/**
 * CognoDB speaks openCypher over Bolt, so we use the official Neo4j driver.
 *
 * In a serverless deployment (Vercel) each function invocation can re-run this
 * module. Without care that spawns a fresh connection pool every time and
 * quickly exhausts the free (c0) tier's 200-connection ceiling. We therefore
 * cache a single driver on `globalThis` and keep the pool deliberately small.
 */

const GLOBAL_KEY = Symbol.for("gst-fraud-graph.neo4j.driver");

type GlobalWithDriver = typeof globalThis & { [GLOBAL_KEY]?: Driver };
const globalForNeo4j = globalThis as GlobalWithDriver;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. ` +
        `Copy .env.example to .env.local and fill in your CognoDB connection details.`
    );
  }
  return value;
}

export function getDriver(): Driver {
  if (globalForNeo4j[GLOBAL_KEY]) return globalForNeo4j[GLOBAL_KEY]!;

  const driver = neo4j.driver(
    requireEnv("NEO4J_URI"),
    neo4j.auth.basic(requireEnv("NEO4J_USERNAME"), requireEnv("NEO4J_PASSWORD")),
    {
      // Keep the pool small — the c0 free tier allows up to 200 connections total
      // and serverless fans out across many function instances.
      maxConnectionPoolSize: 10,
      connectionAcquisitionTimeout: 15_000,
      connectionTimeout: 15_000,
      disableLosslessIntegers: true, // return JS numbers, not neo4j Integer objects
    }
  );

  globalForNeo4j[GLOBAL_KEY] = driver;
  return driver;
}

/**
 * Run a parameterised Cypher query. All application queries go through here so
 * that Cypher is never string-concatenated with user input.
 */
export async function run(
  cypher: string,
  params: Record<string, unknown> = {}
): Promise<QueryResult> {
  const session: Session = getDriver().session();
  try {
    return await session.run(cypher, params);
  } finally {
    await session.close();
  }
}

/** Cheap liveness probe used by /api/health and the app's DB-down banner. */
export async function checkConnectivity(): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    await getDriver().verifyConnectivity();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
