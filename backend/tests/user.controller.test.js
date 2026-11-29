import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getUsers, getUser } from '../controller/user.controller.js';
import User from '../models/user.model.js';

vi.mock('../models/user.model.js');

describe('White Box Testing - user.controller.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = { params: {} };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('getUsers', () => {
    it('Branch 1: returns all users with status 200', async () => {
      const mockUsers = [{ _id: '1', name: 'Alice' }, { _id: '2', name: 'Bob' }];
      User.find.mockResolvedValue(mockUsers);

      await getUsers(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockUsers });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 2: passes database error to next middleware (catch block)', async () => {
      const dbError = new Error('Database connection failed');
      User.find.mockRejectedValue(dbError);

      await getUsers(req, res, next);

      expect(next).toHaveBeenCalledWith(dbError);
    });
  });

  describe('getUser', () => {
    it('Branch 1: returns user excluding password with status 200 when user is found', async () => {
      const mockUser = { _id: 'user1', email: 'user@cinema.com' };
      req.params.id = 'user1';
      User.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue(mockUser)
      });

      await getUser(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockUser });
    });

    it('Branch 2: throws 404 when user is not found', async () => {
      req.params.id = 'nonexistent';
      User.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue(null)
      });

      await getUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'User not found',
          statusCode: 404
        })
      );
    });

    it('Branch 3: passes unexpected error to next middleware', async () => {
      req.params.id = 'err_id';
      User.findById.mockReturnValue({
        select: vi.fn().mockRejectedValue(new Error('Internal DB timeout'))
      });

      await getUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Internal DB timeout'
        })
      );
    });
  });
});
