const { z } = require('zod');
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi');

extendZodWithOpenApi(z);

const createProjectSchema = z.object({
  name: z.string().min(1).openapi({ example: 'Progetto Alpha' }),
  description: z.string().optional().openapi({ example: 'Descrizione del progetto Alpha' })
}).openapi('CreateProjectInput');

const updateProjectSchema = z.object({
  name: z.string().min(1).optional().openapi({ example: 'Progetto Alpha v2' }),
  description: z.string().optional().nullable().openapi({ example: 'Nuova descrizione' })
}).openapi('UpdateProjectInput');

const addMemberSchema = z.object({
  userId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  role: z.enum(['owner', 'member', 'viewer']).openapi({ example: 'member' })
}).openapi('AddMemberInput');

module.exports = { createProjectSchema, updateProjectSchema, addMemberSchema };
