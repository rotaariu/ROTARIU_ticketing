const { z } = require('zod');
const { Op } = require('sequelize');
const { Ticket, User, sequelize } = require('../models');
const { publishTicketAssigned, publishTicketCreated } = require('../config/queue');

// ── Schema ────────────────────────────────────────────────────────────────────

const STATUS_VALUES = ['open', 'in_progress', 'closed'];
const PRIORITY_VALUES = ['low', 'medium', 'high', 'urgent'];
const SORT_BY_VALUES = ['createdAt', 'priority', 'status'];
const ORDER_VALUES = ['asc', 'desc'];

const createTicketSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(STATUS_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  assigneeId: z.string().uuid().optional().nullable()
});

const updateTicketSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(STATUS_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  assigneeId: z.string().uuid().optional().nullable()
});

const listTicketsSchema = z.object({
  search: z.string().optional(),
  status: z.enum(STATUS_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  assigneeId: z.string().uuid().optional(),
  sortBy: z.enum(SORT_BY_VALUES).optional(),
  order: z.enum(ORDER_VALUES).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10)
});

// ── Controllers ───────────────────────────────────────────────────────────────

// POST /projects/:id/tickets
exports.createTicket = async (req, res, next) => {
  try {
    const validatedData = createTicketSchema.parse(req.body);
    const projectId = req.params.id;
    const createdById = req.user.userId;

    if (validatedData.assigneeId) {
      const assigneeExists = await User.findByPk(validatedData.assigneeId, { attributes: ['id'] });
      if (!assigneeExists) {
        return res.status(404).json({ error: 'Utente assegnato non trovato.' });
      }
    }

    const newTicket = await Ticket.create({
      title: validatedData.title,
      description: validatedData.description,
      priority: validatedData.priority ?? 'medium',
      status: validatedData.status ?? 'open',
      assigneeId: validatedData.assigneeId ?? null,
      projectId,
      createdById
    });

    // Notifica "ticket creato" a tutti i membri del progetto (tranne il creatore)
    try {
      const { Project, ProjectMember } = require('../models');
      const [project, creator, memberships] = await Promise.all([
        Project.findByPk(projectId, { attributes: ['name'] }),
        User.findByPk(createdById, { attributes: ['name'] }),
        ProjectMember.findAll({
          where: { projectId },
          include: [{ model: User, as: 'user', attributes: ['email'] }]
        })
      ]);
      const memberEmails = memberships
        .map(m => m.user?.email)
        .filter(email => email && email !== creator?.email);

      if (project && creator && memberEmails.length > 0) {
        await publishTicketCreated({
          memberEmails,
          ticketTitle: newTicket.title,
          projectName: project.name,
          creatorName: creator.name
        });
      }
    } catch (queueErr) {
      console.error('[ticketController] Errore pubblicazione job ticket-created:', queueErr.message);
    }

    if (newTicket.assigneeId && newTicket.assigneeId !== createdById) {
      try {
        const [assignee, creator] = await Promise.all([
          User.findByPk(newTicket.assigneeId, { attributes: ['email', 'name'] }),
          User.findByPk(createdById, { attributes: ['name'] })
        ]);
        if (assignee && creator) {
          await publishTicketAssigned({
            assigneeEmail: assignee.email,
            ticketName: newTicket.title,
            projectName: req.projectMember?.projectId ?? projectId,
            assignerName: creator.name
          });
        }
      } catch (queueErr) {
        console.error('[ticketController] Errore pubblicazione job ticket-assigned:', queueErr.message);
      }
    }

    return res.status(201).json(newTicket);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};

// GET /projects/:id/tickets
exports.listTickets = async (req, res, next) => {
  try {
    const projectId = req.params.id;

    const query = listTicketsSchema.parse(req.query);

    const where = { projectId, deletedAt: null };

    if (query.status)     where.status     = query.status;
    if (query.priority)   where.priority   = query.priority;
    if (query.assigneeId) where.assigneeId = query.assigneeId;

    if (query.search) {
      where[Op.or] = [
        { title:       { [Op.iLike]: `%${query.search}%` } },
        { description: { [Op.iLike]: `%${query.search}%` } }
      ];
    }

    const sortBy = query.sortBy || 'createdAt';
    const order  = query.order  || 'desc';
    const page   = query.page;
    const limit  = query.limit;
    const offset = (page - 1) * limit;

    const { count, rows: tickets } = await Ticket.findAndCountAll({
      where,
      include: [
        { model: User, as: 'assignee',   attributes: ['id', 'name', 'email'] },
        { model: User, as: 'createdBy',  attributes: ['id', 'name'] }
      ],
      order: [[sortBy, order.toUpperCase()]],
      limit,
      offset
    });

    return res.json({
      data: tickets,
      pagination: {
        total:      count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};

// GET /projects/:id/tickets/:ticketId
exports.getTicket = async (req, res, next) => {
  try {
    const { id: projectId, ticketId } = req.params;
    const ticket = await Ticket.findOne({
      where: { id: ticketId, projectId, deletedAt: null },
      include: [
        { model: User, as: 'assignee',  attributes: ['id', 'name', 'email'] },
        { model: User, as: 'createdBy', attributes: ['id', 'name'] }
      ]
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    return res.json(ticket);
  } catch (err) {
    next(err);
  }
};

// PUT /projects/:id/tickets/:ticketId
exports.updateTicket = async (req, res, next) => {
  try {
    const { id: projectId, ticketId } = req.params;
    const data = updateTicketSchema.parse(req.body);

    const ticket = await sequelize.transaction(async (t) => {
      const found = await Ticket.findOne({
        where: { id: ticketId, projectId, deletedAt: null },
        lock: t.LOCK.UPDATE,
        transaction: t
      });

      if (!found) return null;

      const prevAssigneeId = found.assigneeId;

      if (data.title       !== undefined) found.title       = data.title;
      if (data.description !== undefined) found.description = data.description;
      if (data.status      !== undefined) found.status      = data.status;
      if (data.priority    !== undefined) found.priority    = data.priority;

      if ('assigneeId' in data) {
        if (data.assigneeId !== null) {
          const assigneeExists = await User.findByPk(data.assigneeId, {
            attributes: ['id'],
            transaction: t
          });
          if (!assigneeExists) {
            const err = new Error('Utente assegnato non trovato.');
            err.status = 404;
            throw err;
          }
        }
        found.assigneeId = data.assigneeId;
      }

      await found.save({ transaction: t });

      const newAssigneeId = found.assigneeId;
      if (newAssigneeId && newAssigneeId !== prevAssigneeId) {
        try {
          const [assignee, updater] = await Promise.all([
            User.findByPk(newAssigneeId, { attributes: ['email', 'name'] }),
            User.findByPk(req.user.userId, { attributes: ['name'] })
          ]);
          if (assignee && updater) {
            await publishTicketAssigned({
              assigneeEmail: assignee.email,
              ticketName:    found.title,
              projectName:   projectId,
              assignerName:  updater.name
            });
          }
        } catch (queueErr) {
          console.error('[ticketController] Errore pubblicazione job ticket-assigned:', queueErr.message);
        }
      }

      return found;
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    return res.json(ticket);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    if (err.status === 404) {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
};

// DELETE /projects/:id/tickets/:ticketId  (soft-delete)
exports.deleteTicket = async (req, res, next) => {
  try {
    const { id: projectId, ticketId } = req.params;

    const ticket = await Ticket.findOne({
      where: { id: ticketId, projectId, deletedAt: null }
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    ticket.deletedAt = new Date();
    await ticket.save();

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};