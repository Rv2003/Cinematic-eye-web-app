import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateEmail, validateOtpBody } from '../middleware/otp.validate.js';

describe('White Box Testing - otp.validate.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {} };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
  });

  describe('validateEmail', () => {
    it('Branch 1: returns 400 if email is missing', () => {
      req.body = {};
      validateEmail(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Valid email is required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 2: returns 400 if email is malformed', () => {
      req.body = { email: 'notanemail' };
      validateEmail(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Valid email is required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 3: normalizes email and calls next() on valid email format', () => {
      req.body = { email: '  TestUser@Example.COM  ' };
      validateEmail(req, res, next);

      expect(req.body.email).toBe('testuser@example.com');
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('validateOtpBody', () => {
    it('Branch 1: returns 400 if otp is missing', () => {
      req.body = {};
      validateOtpBody(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'OTP is required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('Branch 2: calls next() when otp is provided', () => {
      req.body = { otp: '123456' };
      validateOtpBody(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
