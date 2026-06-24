const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { User, RefreshToken } = require('../models');

const registerSchema = z.object({
  email: z.string().email({ message: 'Email non valida' }),
  password: z.string().min(8, { message: 'La password deve contenere almeno 8 caratteri' }),
  name: z.string().min(1, { message: 'Il nome è obbligatorio' })
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

// 9.3
const updateMeSchema = z.object({
  name: z.string().min(1).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional()
}).refine(
  (data) => {
    // Se viene fornita newPassword, currentPassword è obbligatoria
    if (data.newPassword && !data.currentPassword) return false;
    return true;
  },
  { message: 'Per cambiare password è richiesta la password attuale (currentPassword).' }
);

const generateAccessToken = (user) => {
  return jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRATION }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    { userId: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRATION }
  );
};

exports.register = async (req, res, next) => {
  try {
    const validatedData = registerSchema.parse(req.body);

    const existingUser = await User.findOne({ where: { email: validatedData.email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email già registrata.' });
    }

    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    const newUser = await User.create({
      email: validatedData.email,
      passwordHash,
      name: validatedData.name
    });

    return res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      createdAt: newUser.createdAt
    });
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    const user = await User.findOne({ where: { email: validatedData.email } });
    if (!user || !(await bcrypt.compare(validatedData.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Credenziali errate.' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({ token: refreshToken, userId: user.id, expiresAt });

    return res.json({ id: user.id, accessToken, refreshToken });
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};

exports.refresh = async (req, res, next) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token richiesto.' });
  }

  try {
    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const dbToken = await RefreshToken.findOne({
      where: { token: refreshToken },
      include: [{ model: User, as: 'user' }]
    });

    if (!dbToken) {
      return res.status(403).json({ error: 'Refresh token non valido o già revocato.' });
    }

    if (dbToken.expiresAt < new Date()) {
      await dbToken.destroy();
      return res.status(403).json({ error: 'Refresh token scaduto.' });
    }

    const newAccessToken = generateAccessToken(dbToken.user);
    return res.json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(403).json({ error: 'Refresh token non valido.' });
  }
};

exports.logout = async (req, res, next) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token richiesto.' });
  }

  try {
    await RefreshToken.destroy({ where: { token: refreshToken } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// GET /auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.userId, {
      attributes: ['id', 'email', 'name', 'createdAt', 'updatedAt']
    });

    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato.' });
    }

    return res.json(user);
  } catch (err) {
    next(err);
  }
};

// GET /auth/users/:id
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id', 'name', 'email']
    });

    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato.' });
    }

    return res.json(user);
  } catch (err) {
    next(err);
  }
};

// PUT /auth/me
exports.updateMe = async (req, res, next) => {
  try {
    const data = updateMeSchema.parse(req.body);

    const user = await User.findByPk(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato.' });
    }

    // Aggiorna nome
    if (data.name !== undefined) {
      user.name = data.name;
    }

    // Aggiorna password
    if (data.newPassword) {
      const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Password attuale non corretta.' });
      }
      user.passwordHash = await bcrypt.hash(data.newPassword, 10);
    }

    await user.save();

    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      updatedAt: user.updatedAt
    });
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};