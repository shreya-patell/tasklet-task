require('dotenv').config();
const createApp = require('./app');

const PORT = process.env.PORT || 4000;
const app = createApp();

app.listen(PORT, () => {
  // Intentional startup log — not debug logging, this confirms the server is live.
  console.log(`Todo API listening on http://localhost:${PORT}`);
});
