const app = require('./app');
const config = require('./config/env');

app.listen(config.port, () => {
  process.stdout.write(`Football Shop Gateway escuchando en http://localhost:${config.port}\n`);
});
