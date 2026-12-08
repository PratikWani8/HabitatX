import mongoose from 'mongoose';

/**
 * Runs a callback inside a Mongoose transaction when connected to a replica set,
 * falling back cleanly when running against a standalone MongoDB instance.
 */
export async function runWithOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = err?.message || '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('does not support transactions')
    ) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
