const app = require('./app');

const port = process.env.PORT || 3000;
const server = app.listen(port, () => console.log(`Cats vs Dogs listening on port ${port}`));

// Finish open requests before the pod stops, so a rolling update drops nothing
process.on('SIGTERM', () => server.close(() => process.exit(0)));
