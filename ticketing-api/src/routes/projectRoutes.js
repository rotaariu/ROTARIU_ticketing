const express = require('express');
const router = express.Router();

const authenticate = require('../middleware/authenticate');
const requireProjectRole = require('../middleware/requireProjectRole');
const projectController = require('../controllers/projectController');
const ticketController = require('../controllers/ticketController');
const commentController = require('../controllers/commentController');

// Tutte le rotte sotto /projects richiedono autenticazione.
router.use(authenticate);

// Progetti

router.post('/', projectController.createProject);
router.get('/', projectController.listProjects);

router.get('/:id', requireProjectRole([]), projectController.getProject);
router.put('/:id', requireProjectRole(['owner']), projectController.updateProject);
router.delete('/:id', requireProjectRole(['owner']), projectController.deleteProject);

router.get('/:id/my-role', requireProjectRole([]), projectController.getMyRole);

// Membri

router.post('/:id/members', requireProjectRole(['owner']), projectController.addMember);
router.delete('/:id/members/:userId', requireProjectRole(['owner']), projectController.removeMember);

// Ticket

router.get('/:id/tickets', requireProjectRole([]), ticketController.listTickets);
router.post('/:id/tickets', requireProjectRole(['owner', 'member']), ticketController.createTicket);
router.get('/:id/tickets/:ticketId', requireProjectRole([]), ticketController.getTicket);
router.put('/:id/tickets/:ticketId', requireProjectRole([]), ticketController.updateTicket);
router.delete('/:id/tickets/:ticketId', requireProjectRole(['owner']), ticketController.deleteTicket);

// Commenti

router.get('/:id/tickets/:ticketId/comments', requireProjectRole([]), commentController.listComments);
router.post('/:id/tickets/:ticketId/comments', requireProjectRole(['owner', 'member']), commentController.createComment);
router.delete('/:id/tickets/:ticketId/comments/:commentId', requireProjectRole([]), commentController.deleteComment);

module.exports = router;