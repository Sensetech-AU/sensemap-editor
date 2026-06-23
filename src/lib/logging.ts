/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import pino from 'pino'

function logClosure(this: pino.Logger,
                    args: Parameters<pino.LogFn>,
                    method: pino.LogFn) {
  if (args && typeof args[0] == 'function') {
    args[0] = args[0]()
  }
  method.apply(this, args);
}

let config: pino.LoggerOptions | pino.DestinationStream = {
  level: import.meta.env.PINO_LOG_LEVEL ?? 'debug',
  hooks: { logMethod: logClosure }
};
let stream: pino.DestinationStream | undefined = undefined;

if (import.meta.env.NODE_ENV == 'test') {
  // XXX pino-pretty logging with Jest is problematic, as the test
  // framework requires no asynchronous operation to continue after
  // the test has finished, so need to use a stream and set sync to
  // true
  const pretty = await import('pino-pretty');
  stream = pretty.default({
    colorize: import.meta.env.PINO_COLOUR == 'true' || false,
    sync: true
  });
}

export const logger = pino(config, stream);
logger.info(`Initialised logging: ${JSON.stringify(config)}, ${stream}`);
