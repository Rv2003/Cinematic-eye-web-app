import { describe, it, expect, vi, beforeEach } from 'vitest';
import errorMiddleware from '../middleware/error.middleware.js';

describe('White Box Testing - error.middleware.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = {};
    res = {
      statusCode: 200,
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
  });

  it('Branch 1: formats CastError as 404 resource not found', () => {
    const castErr = new Error('Cast error');
    castErr.name = 'CastError';
    castErr.value = 'invalid_object_id';

    errorMiddleware(castErr, req, res, next);

    expect(res.statusCode).toBe(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Resource not found with id of invalid_object_id'
    });
  });

  it('Branch 2: formats MongoDB duplicate key error (code 11000) as 400', () => {
    const dupErr = new Error('E11000 duplicate key error');
    dupErr.code = 11000;

    errorMiddleware(dupErr, req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Duplicate field value entered'
    });
  });

  it('Branch 3: formats Mongoose ValidationError as 400 with field messages', () => {
    const valErr = new Error('Validation failed');
    valErr.name = 'ValidationError';
    valErr.errors = {
      email: { message: 'Email is required' },
      password: { message: 'Password is too short' }
    };

    errorMiddleware(valErr, req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Email is required,Password is too short'
    });
  });

  it('Branch 4: falls back to custom statusCode and message when provided', () => {
    const customErr = new Error('Unauthorized custom');
    customErr.statusCode = 403;

    errorMiddleware(customErr, req, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unauthorized custom'
    });
  });

  it('Branch 5: falls back to 500 Internal server error for unhandled errors', () => {
    const genericErr = new Error();
    delete genericErr.message;

    errorMiddleware(genericErr, req, res, next);

    expect(res.statusCode).toBe(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error'
    });
  });
});
