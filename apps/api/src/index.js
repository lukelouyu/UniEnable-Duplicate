import { createServer } from './server.js';

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1'; // only this computer can reach it: the API has no login yet

createServer().listen(port, host, () => console.log(`UniEnable-Duplicate API at http://${host}:${port}`));
