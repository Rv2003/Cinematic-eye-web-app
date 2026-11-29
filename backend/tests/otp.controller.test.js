import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import { sendOtp, verifyOtp } from '../controller/otp.controller.js';
import Otp from '../models/otp.js';
import { sendOtpEmail } from '../controller/mailer.js';

vi.mock('../models/otp.js');
vi.mock('../controller/mailer.js', () => ({
  sendOtpEmail: vi.fn()
}));

const hashOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex');

describe('Unit Tests - otp.controller.js', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {} };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('sendOtp', () => {
    it('upserts hashed OTP, sends email, and returns 200', async () => {
      req.body.email = 'client@cinematic.com';
      Otp.findOneAndUpdate.mockResolvedValue({});
      sendOtpEmail.mockResolvedValue({});

      await sendOtp(req, res, next);

      expect(Otp.findOneAndUpdate).toHaveBeenCalledWith(
        { email: 'client@cinematic.com' },
        expect.objectContaining({
          otpHash: expect.any(String),
          expiresAt: expect.any(Date),
          attempts: 0
        }),
        { upsert: true }
      );
      expect(sendOtpEmail).toHaveBeenCalledWith('client@cinematic.com', expect.stringMatching(/^\d{6}$/));
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ message: 'OTP sent to your email' });
    });

    it('passes errors to next middleware if mailer fails', async () => {
      req.body.email = 'client@cinematic.com';
      Otp.findOneAndUpdate.mockResolvedValue({});
      const mailError = new Error('SMTP connection timeout');
      sendOtpEmail.mockRejectedValue(mailError);

      await sendOtp(req, res, next);

      expect(next).toHaveBeenCalledWith(mailError);
    });
  });

  describe('verifyOtp', () => {
    it('returns 400 when OTP record does not exist', async () => {
      req.body = { email: 'client@cinematic.com', otp: '123456' };
      Otp.findOne.mockResolvedValue(null);

      await verifyOtp(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'OTP expired or not found' });
    });

    it('returns 400 when OTP record is expired', async () => {
      req.body = { email: 'client@cinematic.com', otp: '123456' };
      Otp.findOne.mockResolvedValue({
        otpHash: hashOtp('123456'),
        expiresAt: Date.now() - 10000,
        attempts: 0
      });

      await verifyOtp(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'OTP expired or not found' });
    });

    it('returns 429 when maximum attempts reached', async () => {
      req.body = { email: 'client@cinematic.com', otp: '123456' };
      Otp.findOne.mockResolvedValue({
        otpHash: hashOtp('123456'),
        expiresAt: Date.now() + 60000,
        attempts: 5
      });

      await verifyOtp(req, res, next);

      expect(res.status).toHaveBeenCalledWith(429);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Too many attempts. Request a new OTP.'
      });
    });

    it('increments attempts and returns 400 on invalid OTP', async () => {
      req.body = { email: 'client@cinematic.com', otp: '000000' };
      const mockRecord = {
        otpHash: hashOtp('654321'),
        expiresAt: Date.now() + 60000,
        attempts: 1,
        save: vi.fn().mockResolvedValue(true)
      };
      Otp.findOne.mockResolvedValue(mockRecord);

      await verifyOtp(req, res, next);

      expect(mockRecord.attempts).toBe(2);
      expect(mockRecord.save).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Invalid OTP' });
    });

    it('deletes OTP record and returns 200 on valid OTP match', async () => {
      req.body = { email: 'client@cinematic.com', otp: '654321' };
      const mockRecord = {
        otpHash: hashOtp('654321'),
        expiresAt: Date.now() + 60000,
        attempts: 0
      };
      Otp.findOne.mockResolvedValue(mockRecord);
      Otp.deleteOne.mockResolvedValue({ deletedCount: 1 });

      await verifyOtp(req, res, next);

      expect(Otp.deleteOne).toHaveBeenCalledWith({ email: 'client@cinematic.com' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ message: 'Email verified successfully' });
    });
  });
});
