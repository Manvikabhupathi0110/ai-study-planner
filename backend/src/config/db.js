import mongoose from 'mongoose';

let isConnected = false;
let memoryServer = null;

export const connectDB = async () => {
  let uri = process.env.MONGODB_URI;

  // Try connecting to provided URI if available and not dummy
  if (uri && !uri.includes('<username>') && !uri.includes('xxxxx')) {
    try {
      console.log('🔄 Attempting to connect to configured MongoDB URI...');
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 15000,
      });

      isConnected = true;
      console.log(`✅ Connected to MongoDB Atlas: ${conn.connection.host} [${conn.connection.name}]`);
      return true;
    } catch (error) {
      console.warn(`⚠️ Could not connect to Atlas (${error.message}).`);
    }
  }

  // In development / testing: Fall back to mongodb-memory-server if no valid Atlas connection
  try {
    console.log('🚀 Initializing local in-memory MongoDB database for development & testing...');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();

    const conn = await mongoose.connect(uri);
    isConnected = true;
    console.log(`✅ In-memory MongoDB Connected: ${conn.connection.host} [${conn.connection.name}]`);
    console.log('💡 Note: You can replace this anytime by providing your MongoDB Atlas MONGODB_URI in backend/.env');
    return true;
  } catch (memError) {
    console.error('❌ Failed to start local database fallback:', memError.message);
    isConnected = false;
    return false;
  }
};

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.log('ℹ️ MongoDB connection disconnected.');
});

export const getDBStatus = () => ({
  isConnected,
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || null,
  name: mongoose.connection.name || null,
  isInMemory: Boolean(memoryServer),
});

export const closeDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};
