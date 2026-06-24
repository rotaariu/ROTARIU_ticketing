const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authenticate');

// /login: max 5 tentativi per IP ogni 15 minuti
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuti
  max: 5,
  standardHeaders: true,  
  legacyHeaders: false,
  handler: (req, res) => {
    const retryAfter = Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000);
    res.setHeader('Retry-After', retryAfter);
    res.status(429).json({
      error: 'TOO_MANY_REQUESTS',
      message: 'Troppi tentativi di login. Riprova tra qualche minuto.',
      statusCode: 429,
      retryAfter
    });
  }
});

router.post('/register', authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

router.get('/me', authenticate, authController.getMe);
router.put('/me', authenticate, authController.updateMe);

// Recupera un utente per ID (nome ed email)
router.get('/users/:id', authenticate, authController.getUserById);

module.exports = router;