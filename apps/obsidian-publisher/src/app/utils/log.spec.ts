import { log, LOG_PREFIX } from './log';

describe('log', () => {
  const original = process.env.NODE_ENV;

  afterEach(() => {
    jest.restoreAllMocks();
    if (original === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = original;
    }
  });

  it.each(['production', 'development', undefined])(
    'routes messages with NODE_ENV=%s',
    (env) => {
      if (env === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = env;
      }

      const data = { id: 1 };
      for (const level of [
        undefined,
        'debug',
        'info',
        'warn',
        'error',
      ] as const) {
        const spy = jest
          .spyOn(console, level ?? 'log')
          .mockImplementation(jest.fn());
        log('message', level, data, 42);
        if (env === 'production' && level !== 'warn' && level !== 'error') {
          expect(spy).not.toHaveBeenCalled();
        } else {
          expect(spy).toHaveBeenCalledTimes(1);
          expect(spy).toHaveBeenCalledWith(`${LOG_PREFIX} message`, [data, 42]);
        }
      }
    }
  );
});
