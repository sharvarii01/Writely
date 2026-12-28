const { connectDB } = require('../server/dist/config/db');
const app = require('../server/dist/app').default;

module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('Vercel serverless error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to connect to database.',
    });
  }
};
