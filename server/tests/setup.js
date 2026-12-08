import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../src/config/db.js';

let mongod;

export async function setupTestDB() {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);
}

export async function teardownTestDB() {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
  }
}
