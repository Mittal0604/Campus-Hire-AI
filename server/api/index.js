let cachedApp = null;

export default async function handler(req, res) {
  try {
    if (!cachedApp) {
      const mod = await import('../src/index.js');
      cachedApp = mod.default;
    }
    return cachedApp(req, res);
  } catch (error) {
    console.error('Vercel serverless bootstrap error:', error);
    return res.status(500).json({
      message: 'Serverless function failed to initialize.',
      error: error?.message || String(error),
    });
  }
}
