import dns from 'node:dns';
import mongoose from 'mongoose';

const LOOPBACK_DNS = new Set(['127.0.0.1', '::1']);
const FALLBACK_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];
const MAX_CONNECT_ATTEMPTS = 5;
const RETRY_DELAY_MS = 500;

let connectionPromise = null;

/**
 * Node's c-ares resolver on Windows can fall back to 127.0.0.1, causing
 * mongodb+srv:// SRV lookups to fail with ECONNREFUSED. Configure public
 * resolvers when only loopback DNS servers are present.
 */
const ensureSrvDnsServers = (mongoUri) => {
  if (!mongoUri.startsWith('mongodb+srv://')) {
    return;
  }

  const currentServers = dns.getServers();
  if (
    currentServers.length === 0 ||
    currentServers.every((server) => LOOPBACK_DNS.has(server))
  ) {
    dns.setServers(FALLBACK_DNS_SERVERS);
  }
};

const isRetryableNetworkError = (error) =>
  error?.name === 'MongoNetworkError' ||
  error?.errorLabelSet?.has('RetryableError');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithRetry = async (mongoUri) => {
  ensureSrvDnsServers(mongoUri);

  for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log('MongoDB connected');
      return;
    } catch (error) {
      if (!isRetryableNetworkError(error) || attempt === MAX_CONNECT_ATTEMPTS) {
        throw error;
      }

      console.warn(
        `MongoDB connection attempt ${attempt}/${MAX_CONNECT_ATTEMPTS} failed (${error.message}). Retrying...`
      );
      await delay(RETRY_DELAY_MS * attempt);
    }
  }
};

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    console.warn(
      'MONGO_URI is empty. Continuing without a database connection.'
    );
    return;
  }

  if (!connectionPromise) {
    connectionPromise = connectWithRetry(mongoUri).catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }

  await connectionPromise;
};
