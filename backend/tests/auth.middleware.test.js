import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import authorize, { isAdmin } from '../middleware/auth.middleware.js';
import User from '../models/user.model.js';

vi.mock('../models/user.model.js');
vi.mock('jsonwebtoken');

describe('White Box Testing - auth.middleware.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
      method: 'GET',
      originalUrl: '/api/protected'
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('authorize middleware', () => {
    it('Branch 1: returns 401 when authorization header is missing', async () => {
      await authorize(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'No access token provided'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 2: returns 401 when authorization header does not start with Bearer', async () => {
      req.headers.authorization = 'Basic dXNlcjpwYXNz';

      await authorize(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'No access token provided'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 3: returns 401 when JWT token verification fails (catch block)', async () => {
      req.headers.authorization = 'Bearer expired_or_malformed_token';
      jwt.verify.mockImplementation(() => {
        const error = new Error('jwt expired');
        error.name = 'TokenExpiredError';
        throw error;
      });

      await authorize(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Not authorized to access this route'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 4: returns 401 when token is valid but user is not found in database', async () => {
      req.headers.authorization = 'Bearer valid_token';
      jwt.verify.mockReturnValue({ userId: 'deleted_user_id', iat: 1000, exp: 2000 });
      User.findById.mockResolvedValue(null);

      await authorize(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'User not found'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 5: passes authorization, assigns req.user, and calls next() on valid token and user', async () => {
      const mockUser = { _id: 'user_123', email: 'client@cinematic.com', role: 'client' };
      req.headers.authorization = 'Bearer valid_token';
      jwt.verify.mockReturnValue({ userId: 'user_123', iat: 1000, exp: 2000 });
      User.findById.mockResolvedValue(mockUser);

      await authorize(req, res, next);

      expect(req.user).toEqual(mockUser);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('isAdmin middleware', () => {
    it('Branch 1: returns 401 if req has no user id', async () => {
      req.user = undefined;

      await isAdmin(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: 'Not authenticated' });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 2: returns 403 when user is not found or role is not admin', async () => {
      req.user = { _id: 'client_id' };
      User.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue({ role: 'client' })
      });

      await isAdmin(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Administrator access only' });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 3: calls next() when user has admin role', async () => {
      req.user = { _id: 'admin_id' };
      User.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue({ role: 'admin' })
      });

      await isAdmin(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });

    it('Branch 4: returns 500 when database query throws error (catch block)', async () => {
      req.user = { id: 'admin_id' };
      User.findById.mockReturnValue({
        select: vi.fn().mockRejectedValue(new Error('DB failure'))
      });

      await isAdmin(req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ message: 'Authorization failed' });
    });
  });
});
