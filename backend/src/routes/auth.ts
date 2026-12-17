import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, signToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.post('/demo-login', (req, res) => {
  const { mobile, role } = req.body as { mobile?: string; role?: 'merchant' | 'admin' };
  const db = getDb();

  const targetMobile = role === 'admin' ? '9999900000' : mobile || '9876543210';
  const user = db.prepare('SELECT * FROM users WHERE mobile = ?').get(targetMobile) as
    | { id: string; mobile: string; name: string; role: 'merchant' | 'admin'; preferred_language: string }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Demo user not found' });
    return;
  }

  let merchantId: string | undefined;
  if (user.role === 'merchant') {
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(user.id) as { id: string } | undefined;
    merchantId = m?.id;
  }

  const token = signToken({
    userId: user.id,
    merchantId,
    role: user.role,
    name: user.name,
    mobile: user.mobile,
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      mobile: user.mobile,
      role: user.role,
      preferredLanguage: user.preferred_language,
      merchantId,
      isDemo: true,
    },
  });
});

router.post('/register', (req, res) => {
  const { name, mobile, businessName, businessType, location, preferredLanguage } = req.body as {
    name: string;
    mobile: string;
    businessName: string;
    businessType: string;
    location: string;
    preferredLanguage?: string;
  };

  if (!name || !mobile || !businessName) {
    res.status(400).json({ error: 'Name, mobile, and businessName are required' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE mobile = ?').get(mobile);
  if (existing) {
    res.status(409).json({ error: 'Mobile number already registered in demo' });
    return;
  }

  const userId = `user-${uuidv4().slice(0, 8)}`;
  const merchantId = `merch-${uuidv4().slice(0, 8)}`;
  const businessId = `biz-${uuidv4().slice(0, 8)}`;

  db.prepare(
    'INSERT INTO users (id, mobile, name, role, preferred_language, is_demo) VALUES (?, ?, ?, ?, ?, 1)'
  ).run(userId, mobile, name, 'merchant', preferredLanguage || 'hi');

  db.prepare('INSERT INTO merchants (id, user_id) VALUES (?, ?)').run(merchantId, userId);

  db.prepare(
    'INSERT INTO businesses (id, merchant_id, business_name, business_type, location) VALUES (?, ?, ?, ?, ?)'
  ).run(businessId, merchantId, businessName, businessType || 'Kirana Store', location || 'India');

  const token = signToken({
    userId,
    merchantId,
    role: 'merchant',
    name,
    mobile,
  });

  res.status(201).json({
    token,
    user: {
      id: userId,
      name,
      mobile,
      role: 'merchant',
      preferredLanguage: preferredLanguage || 'hi',
      merchantId,
      isDemo: true,
    },
  });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

export default router;
