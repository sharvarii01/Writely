import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

async function startServer() {
  try {
    await connectDB();
    app.listen(env.PORT, () => {
      console.log(`Writely API server running on http://localhost:${env.PORT}`);
      console.log(`Upload storage: ${env.HAS_CLOUDINARY ? 'Cloudinary' : 'Local /uploads fallback'}`);
    });
  } catch (err) {
    console.error('Failed to start Writely server:', err);
    process.exit(1);
  }
}

startServer();
