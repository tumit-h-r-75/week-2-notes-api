import { validateEnv } from './env.js';

describe('validateEnv', () => {
  it('fills defaults and turns PORT into a number', () => {
    expect(validateEnv({ API_KEY: 'a'.repeat(16), PORT: '3333' })).toEqual({
      NODE_ENV: 'development',
      PORT: 3333,
      API_KEY: 'a'.repeat(16),
      LOG_LEVEL: 'log',
      LOG_FORMAT: 'json',
    });
  });

  it('explains every problem at once', () => {
    let message = '';
    try {
      validateEnv({ PORT: 'abc', NODE_ENV: 'prod' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('→ at NODE_ENV');
    expect(message).toContain('→ at PORT');
    expect(message).toContain('API_KEY is required');
    expect(() => validateEnv({ API_KEY: 'short' })).toThrow('API_KEY must be at least 16 characters');
  });
});
