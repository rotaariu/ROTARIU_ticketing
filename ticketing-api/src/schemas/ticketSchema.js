const { z } = require('zod');
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi');

extendZodWithOpenApi(z);

const STATUS_VALUES = ['open', 'in_progress', 'closed'];
const PRIORITY_VALUES = ['low', 'medium', 'high', 'urgent'];
const SORT_BY_VALUES = ['createdAt', 'priority', 'status'];
const ORDER_VALUES = ['asc', 'desc'];

const createTicketSchema = z.object({
  title: z.string().min(1).openapi({ example: 'Bug nel login' }),
  description: z.string().optional().openapi({ example: 'Il pulsante di login non risponde su Safari' }),
  status: z.enum(STATUS_VALUES).optional().openapi({ example: 'open' }),
  priority: z.enum(PRIORITY_VALUES).optional().openapi({ example: 'high' }),
  assigneeId: z.string().uuid().optional().nullable().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' })
}).openapi('CreateTicketInput');

const updateTicketSchema = z.object({
  title: z.string().min(1).optional().openapi({ example: 'Bug nel login (aggiornato)' }),
  description: z.string().optional().nullable().openapi({ example: 'Dettagli aggiornati' }),
  status: z.enum(STATUS_VALUES).optional().openapi({ example: 'in_progress' }),
  priority: z.enum(PRIORITY_VALUES).optional().openapi({ example: 'urgent' }),
  assigneeId: z.string().uuid().optional().nullable().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' })
}).openapi('UpdateTicketInput');

// 9.1 + 9.2: schema per i query params di GET /projects/:id/tickets
const listTicketsSchema = z.object({
  search: z.string().optional(),
  status: z.enum(STATUS_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  assigneeId: z.string().uuid().optional(),
  sortBy: z.enum(SORT_BY_VALUES).optional(),
  order: z.enum(ORDER_VALUES).optional()
});

module.exports = { createTicketSchema, updateTicketSchema, listTicketsSchema };
