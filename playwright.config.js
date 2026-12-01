const { defineConfig } = require('@playwright/test');

if (!process.env.MYSQL_SOCKET_PATH) {
    throw new Error('Run npm run test:e2e to start an isolated MySQL instance.');
}

const backendPort = 3301;
const frontendPort = 4173;
const backendUrl = `http://127.0.0.1:${backendPort}`;
const frontendUrl = `http://127.0.0.1:${frontendPort}`;

module.exports = defineConfig({
    testDir: './tests/e2e',
    use: { baseURL: frontendUrl },
    webServer: [
        {
            command: 'node server.js',
            port: backendPort,
            env: { PORT: String(backendPort), JWT_SECRET: 'bruinbitez-local-e2e-secret' },
        },
        {
            command: `npm --prefix frontend run dev -- --host 127.0.0.1 --port ${frontendPort} --strictPort`,
            url: frontendUrl,
            env: { BRUINBITEZ_API_URL: backendUrl },
        },
    ],
});
