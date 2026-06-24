const { z } = require('zod');
const { Comment, Ticket, User } = require('../models');
const { getCached, setCached, invalidateByPrefix } = require('../lib/cache');
const { publishCommentAdded } = require('../config/queue');

const createCommentSchema = z.object({
  body: z.string().min(1, { message: 'Il contenuto del commento è obbligatorio' })
});

const commentsListCachePrefix = (ticketId) => `comments:list:${ticketId}:`;

const commentsListCacheKey = (ticketId, userId, query) =>
  `${commentsListCachePrefix(ticketId)}user:${userId}:${JSON.stringify(query)}`;

async function findActiveTicket(projectId, ticketId) {
  return Ticket.findOne({
    where: { id: ticketId, projectId, deletedAt: null }
  });
}

// GET /projects/:id/tickets/:ticketId/comments
exports.listComments = async (req, res, next) => {
  try {
    const { id: projectId, ticketId } = req.params;

    const ticket = await findActiveTicket(projectId, ticketId);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);

    const cacheKey = commentsListCacheKey(ticketId, req.user.userId, { page, pageSize });

    const cached = await getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const { count, rows } = await Comment.findAndCountAll({
      where: { ticketId, deletedAt: null },
      include: [{ model: User, as: 'author', attributes: ['id', 'name'] }],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [['createdAt', 'ASC']]
    });

    const responseBody = {
      data: rows,
      pagination: {
        page,
        pageSize,
        totalItems: count,
        totalPages: Math.ceil(count / pageSize)
      }
    };

    await setCached(cacheKey, responseBody);

    return res.json(responseBody);
  } catch (err) {
    next(err);
  }
};

// POST /projects/:id/tickets/:ticketId/comments
exports.createComment = async (req, res, next) => {
  try {
    const { id: projectId, ticketId } = req.params;
    const data = createCommentSchema.parse(req.body);

    const ticket = await findActiveTicket(projectId, ticketId);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    const comment = await Comment.create({
      ticketId,
      authorId: req.user.userId,
      body: data.body
    });

    await invalidateByPrefix(commentsListCachePrefix(ticketId));

    const createdComment = await Comment.findOne({
      where: { id: comment.id },
      include: [{ model: User, as: 'author', attributes: ['id', 'name'] }]
    });

    if (ticket.assigneeId && ticket.assigneeId !== req.user.userId) {
      try {
        const [assignee, author] = await Promise.all([
          User.findByPk(ticket.assigneeId, { attributes: ['email', 'name'] }),
          User.findByPk(req.user.userId, { attributes: ['name'] })
        ]);

        if (assignee && author) {
          await publishCommentAdded({
            assigneeEmail: assignee.email,
            authorName: author.name,
            ticketTitle: ticket.title,
            commentBody: data.body
          });
        }
      } catch (queueErr) {
        console.error('[commentController] Errore pubblicazione job comment-added:', queueErr.message);
      }
    }

    return res.status(201).json(createdComment);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
    next(err);
  }
};

// DELETE /projects/:id/tickets/:ticketId/comments/:commentId
exports.deleteComment = async (req, res, next) => {
  try {
    const { id: projectId, ticketId, commentId } = req.params;

    const ticket = await findActiveTicket(projectId, ticketId);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket non trovato.' });
    }

    const comment = await Comment.findOne({
      where: { id: commentId, ticketId, deletedAt: null }
    });

    if (!comment) {
      return res.status(404).json({ error: 'Commento non trovato.' });
    }

    const isAuthor = comment.authorId === req.user.userId;
    const isOwner = req.projectMember?.role === 'owner';

    if (!isAuthor && !isOwner) {
      return res.status(403).json({ error: 'Non hai i permessi per eliminare questo commento.' });
    }

    comment.deletedAt = new Date();
    await comment.save();

    await invalidateByPrefix(commentsListCachePrefix(ticketId));

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};
