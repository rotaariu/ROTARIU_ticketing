const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { User, RefreshToken } = require('../models');

const registerSchema = z.object({
  email: z.string().email({ message: "Email non valida" }),
  password: z.string().min(8, { message: "La password deve contenere almeno 8 caratteri" }),
  name: z.string().min(1, { message: "Il nome è obbligatorio" })
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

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

exports.register = async (req, res) => {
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
    return res.status(500).json({ error: 'Errore interno del server.' });
  }
};

exports.login = async (req, res) => {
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

    await RefreshToken.create({
      token: refreshToken,
      userId: user.id,
      expiresAt
    });

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    return res.status(500).json({ error: 'Errore interno del server.' });
  }
};

exports.refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token richiesto.' });
  }

  try {
    // 1. Prima verifica la firma JWT (se è manomesso, lancia eccezione subito)
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    // 2. Poi controlla che esista nel DB e non sia scaduto
    const dbToken = await RefreshToken.findOne({
      where: { token: refreshToken },
      include: [{ model: require('../models').User, as: 'user' }]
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

exports.logout = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token richiesto.' });
  }

  try {
    await RefreshToken.destroy({ where: { token: refreshToken } });
    return res.json({ message: 'Logout effettuato con successo.' });
  } catch (err) {
    return res.status(500).json({ error: 'Errore durante il logout.' });
  }
};
