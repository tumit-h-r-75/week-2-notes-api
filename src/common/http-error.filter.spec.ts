import { ArgumentsHost, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { HttpErrorFilter } from './http-error.filter.js';

function fakeHost() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  const req = { originalUrl: '/notes/123', requestId: 'req-1' };
  const host = {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ArgumentsHost;
  return { host, res };
}

describe('HttpErrorFilter', () => {
  const filter = new HttpErrorFilter();

  beforeAll(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
  });

  it('keeps the status and message of HttpExceptions', () => {
    const { host, res } = fakeHost();
    filter.catch(new NotFoundException('Note 123 not found'), host);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: 404,
      error: 'Not Found',
      message: 'Note 123 not found',
      path: '/notes/123',
      timestamp: expect.any(String),
      requestId: 'req-1',
    });
  });

  it('passes validation messages through as a list', () => {
    const { host, res } = fakeHost();
    filter.catch(new BadRequestException(['title should not be empty']), host);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, message: ['title should not be empty'] }),
    );
  });

  it('hides the details of unexpected errors', () => {
    const { host, res } = fakeHost();
    filter.catch(new TypeError("Cannot read properties of undefined (reading 'tags')"), host);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Something went wrong on our side',
      }),
    );
  });
});
