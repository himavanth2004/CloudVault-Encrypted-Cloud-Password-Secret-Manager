require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const authRoutes = require('./routes/auth');
const secretRoutes = require('./routes/secrets');

const app = express();
app.use(bodyParser.json());

app.use('/api/auth', authRoutes);
app.use('/api/secrets', secretRoutes);

const PORT = process.env.PORT || 6000;
app.listen(PORT, () => {
  console.log(`CloudVault backend listening on port ${PORT}`);
});
