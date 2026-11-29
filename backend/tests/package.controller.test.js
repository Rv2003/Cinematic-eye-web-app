import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createBooking,
  getBooking,
  getAll,
  patchStatus,
  deletePackage
} from '../controller/package.controller.js';
import userPackage from '../models/package.model.js';

vi.mock('../models/package.model.js', () => ({
  default: {
    create: vi.fn(),
    find: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    schema: {
      path: vi.fn().mockReturnValue({
        enumValues: ['pending', 'confirmed', 'completed', 'cancelled']
      })
    }
  }
}));

describe('Unit Tests - package.controller.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      user: { _id: 'user_1', id: 'user_1', username: 'testclient', role: 'client' }
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('createBooking', () => {
    it('throws 500 error if authenticated user has no username', async () => {
      req.user = { _id: 'user_1' };

      await createBooking(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authenticated user has no username',
          statusCode: 500
        })
      );
    });

    it('creates booking and returns 201 with booking data', async () => {
      req.body = { sessionType: 'Wedding', date: '2026-12-10' };
      const created = { _id: 'pkg_1', ...req.body, username: 'testclient', user: 'user_1' };
      userPackage.create.mockResolvedValue(created);

      await createBooking(req, res, next);

      expect(userPackage.create).toHaveBeenCalledWith({
        sessionType: 'Wedding',
        date: '2026-12-10',
        username: 'testclient',
        user: 'user_1'
      });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Booking created successfully',
        data: created
      });
    });
  });

  describe('getBooking', () => {
    it('returns 200 with user bookings when found', async () => {
      const mockRecords = [{ _id: 'pkg_1', user: 'user_1' }];
      userPackage.find.mockResolvedValue(mockRecords);

      await getBooking(req, res, next);

      expect(userPackage.find).toHaveBeenCalledWith({ user: 'user_1' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockRecords });
    });

    it('forwards 404 error to next() if records is null', async () => {
      userPackage.find.mockResolvedValue(null);

      await getBooking(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'No records found', statusCode: 404 })
      );
    });
  });

  describe('getAll', () => {
    it('returns 200 with all bookings', async () => {
      const mockRecords = [{ _id: 'pkg_1' }, { _id: 'pkg_2' }];
      userPackage.find.mockResolvedValue(mockRecords);

      await getAll(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockRecords });
    });

    it('forwards 404 error to next() when records is null', async () => {
      userPackage.find.mockResolvedValue(null);

      await getAll(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'No records found', statusCode: 404 })
      );
    });
  });

  describe('patchStatus', () => {
    it('returns 400 error via next() if status is not in enumValues', async () => {
      req.params.id = 'pkg_1';
      req.body.status = 'invalid_status';

      await patchStatus(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Status must be one of: pending, confirmed, completed, cancelled',
          statusCode: 400
        })
      );
    });

    it('scopes update filter to req.user._id for non-admin users', async () => {
      req.params.id = 'pkg_1';
      req.body.status = 'cancelled';
      const updatedDoc = { _id: 'pkg_1', status: 'cancelled' };
      userPackage.findOneAndUpdate.mockResolvedValue(updatedDoc);

      await patchStatus(req, res, next);

      expect(userPackage.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'pkg_1', user: 'user_1' },
        { $set: { status: 'cancelled' } },
        { new: true, runValidators: true }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(updatedDoc);
    });

    it('allows admin to update any package without user filter', async () => {
      req.user.role = 'admin';
      req.params.id = 'pkg_1';
      req.body.status = 'confirmed';
      const updatedDoc = { _id: 'pkg_1', status: 'confirmed' };
      userPackage.findOneAndUpdate.mockResolvedValue(updatedDoc);

      await patchStatus(req, res, next);

      expect(userPackage.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'pkg_1' },
        { $set: { status: 'confirmed' } },
        { new: true, runValidators: true }
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('forwards 404 error to next() if package is not found', async () => {
      req.params.id = 'missing_id';
      req.body.status = 'confirmed';
      userPackage.findOneAndUpdate.mockResolvedValue(null);

      await patchStatus(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Package not found', statusCode: 404 })
      );
    });
  });

  describe('deletePackage', () => {
    it('returns 404 if package to delete is not found', async () => {
      req.params.id = 'missing_id';
      userPackage.findByIdAndDelete.mockResolvedValue(null);

      await deletePackage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Document not found'
      });
    });

    it('returns 200 when package is deleted successfully', async () => {
      req.params.id = 'pkg_1';
      const deletedDoc = { _id: 'pkg_1' };
      userPackage.findByIdAndDelete.mockResolvedValue(deletedDoc);

      await deletePackage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Document deleted successfully',
        data: deletedDoc
      });
    });
  });
});
