import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bookingRouter from '../routes/booking.routes.js';
import User from '../models/user.model.js';
import userPackage from '../models/package.model.js';

vi.mock('../models/user.model.js');
vi.mock('../models/package.model.js');
vi.mock('jsonwebtoken');

describe('Defect Retest - GET /api/v1/bookings/all Access Control', () => {
  let req, res;

  beforeEach(() => {
    req = {
      method: 'GET',
      url: '/all',
      originalUrl: '/api/v1/bookings/all',
      headers: { authorization: 'Bearer valid_token' }
    };
    res = {
      statusCode: 200,
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    vi.clearAllMocks();
  });

  const runRouteStack = async (method, path, reqObj, resObj) => {
    const layer = bookingRouter.stack.find(
      (l) => l.route && l.route.path === path && l.route.methods[method]
    );
    const handlers = layer.route.stack.map((s) => s.handle);
    let idx = 0;
    const next = async (err) => {
      if (err) throw err;
      const fn = handlers[idx++];
      if (fn) await fn(reqObj, resObj, next);
    };
    await next();
  };

  it('rejects regular client user with HTTP 403 Administrator access only', async () => {
    jwt.verify.mockReturnValue({ userId: 'client_123', iat: 1000, exp: 9999999999 });
    User.findById
      .mockResolvedValueOnce({ _id: 'client_123', role: 'client' })
      .mockReturnValueOnce({ select: vi.fn().mockResolvedValue({ role: 'client' }) });

    await runRouteStack('get', '/all', req, res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'Administrator access only' });
    expect(userPackage.find).not.toHaveBeenCalled();
  });

  it('allows admin user with HTTP 200 and returns all bookings', async () => {
    jwt.verify.mockReturnValue({ userId: 'admin_123', iat: 1000, exp: 9999999999 });
    User.findById
      .mockResolvedValueOnce({ _id: 'admin_123', role: 'admin' })
      .mockReturnValueOnce({ select: vi.fn().mockResolvedValue({ role: 'admin' }) });
    userPackage.find.mockResolvedValue([{ _id: 'pkg_1', session: 'Wedding' }]);

    await runRouteStack('get', '/all', req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [{ _id: 'pkg_1', session: 'Wedding' }]
    });
  });
});
