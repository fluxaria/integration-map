import { bool, cleanEnv, port, str } from 'envalid';

// A bad value must kill the boot on purpose: a half-configured API that
// "mostly works" is harder to debug than one that refuses to start.
export const env = cleanEnv(process.env, {
    // HTTP port the API listens on.
    PORT: port({ default: 3000 }),
    // Controls defaults (request logging) and the test guardrails.
    NODE_ENV: str({
        choices: ['development', 'test', 'production'],
        default: 'development',
    }),
    // Path to the SQLite file. Relative paths resolve from the api/ folder.
    DATABASE_FILE: str(),
    // Force request logging on/off. Undefined = log only in development.
    LOG_REQUESTS: bool({ default: undefined }),
});
