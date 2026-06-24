const { z } = require('zod');
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi');
extendZodWithOpenApi(z); // Forza l'estensione sul file isolato

const registerSchema = z.object({
  name: z.string().min(1).openapi({ example: 'Mario Rossi' }),
  email: z.string().email().openapi({ example: 'mario.rossi@example.com' }),
  password: z.string().min(8).openapi({ example: 'password123' })
}).openapi('RegisterInput');

const loginSchema = z.object({
  email: z.string().email().openapi({ example: 'mario.rossi@example.com' }),
  password: z.string().min(1).openapi({ example: 'password123' })
}).openapi('LoginInput');

const refreshSchema = z.object({
  refreshToken: z.string().openapi({ example: 'eyJhbGci...' })
}).openapi('RefreshInput');

module.exports = { registerSchema, loginSchema, refreshSchema };
