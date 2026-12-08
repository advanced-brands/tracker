import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: undefined,
  redact: {
    paths: ['req.headers.authorization', 'password', 'passwordHash', 'token'],
    censor: '[REDACTED]',
  },
});

export function getLogger(moduleName?: string): pino.Logger {
  return moduleName ? logger.child({ module: moduleName }) : logger;
}
