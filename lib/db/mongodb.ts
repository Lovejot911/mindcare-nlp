import { MongoClient, type Db } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var __mindcareMongoClientPromise: Promise<MongoClient> | undefined;
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "mindcare-nlp";

export function isDatabaseConfigured() {
  return Boolean(uri);
}

export async function getMongoClient() {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  if (!global.__mindcareMongoClientPromise) {
    const client = new MongoClient(uri);
    global.__mindcareMongoClientPromise = client.connect();
  }

  return global.__mindcareMongoClientPromise;
}

let indexesReady = false;

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  const db = client.db(dbName);

  if (!indexesReady) {
    indexesReady = true;
    await Promise.all([
      db.collection("users").createIndex({ uid: 1 }, { unique: true }),
      db.collection("users").createIndex({ email: 1 }),
      db.collection("chatSessions").createIndex({ userId: 1, updatedAt: -1 }),
      db.collection("messages").createIndex({ sessionId: 1, createdAt: 1 }),
      db.collection("messages").createIndex({ "nlp.riskLevel": 1, createdAt: -1 }),
      db.collection("feedback").createIndex({ createdAt: -1 }),
      db.collection("adminAuditLogs").createIndex({ adminUserId: 1, createdAt: -1 })
    ]);
  }

  return db;
}
