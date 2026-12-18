const { initDb } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await initDb();
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`==========================================================`);
      console.log(`AdviseHub ServiceHub running at http://localhost:${PORT}`);
      console.log(`Default Advisor Token (J3): MSA-ADV-2026`);
      console.log(`==========================================================`);
    });
  } catch (err) {
    console.error('Failed to start AdviseHub server:', err);
    process.exit(1);
  }
}

startServer();
