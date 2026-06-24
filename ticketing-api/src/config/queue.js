const BeeQueue = require('bee-queue');

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379
};

// Coda condivisa per tutte le notifiche email.
const emailQueue = new BeeQueue('email-notifications', {
  redis: redisConfig,
  isWorker: false,
  removeOnSuccess: true
});

/**
 * Job ticket-assigned.
 * @param {Object} payload
 * @param {string} payload.assigneeEmail
 * @param {string} payload.ticketName
 * @param {string} payload.projectName
 * @param {string} payload.assignerName
 */
function publishTicketAssigned(payload) {
  return emailQueue
    .createJob({ type: 'ticket-assigned', ...payload })
    .save();
}

/**
 * Job comment-added.
 * @param {Object} payload
 * @param {string} payload.assigneeEmail
 * @param {string} payload.authorName
 * @param {string} payload.ticketTitle
 * @param {string} payload.commentBody
 */
function publishCommentAdded(payload) {
  return emailQueue
    .createJob({ type: 'comment-added', ...payload })
    .save();
}

/**
 * Job member-added.
 * @param {Object} payload
 * @param {string} payload.memberEmail
 * @param {string} payload.memberName
 * @param {string} payload.projectName
 * @param {string} payload.inviterName
 */
function publishMemberAdded(payload) {
  return emailQueue
    .createJob({ type: 'member-added', ...payload })
    .save();
}

/**
 * Job ticket-created.
 * @param {Object} payload
 * @param {string} payload.memberEmails  
 * @param {string} payload.ticketTitle
 * @param {string} payload.projectName
 * @param {string} payload.creatorName
 */
function publishTicketCreated(payload) {
  return emailQueue
    .createJob({ type: 'ticket-created', ...payload })
    .save();
}

module.exports = { emailQueue, publishTicketAssigned, publishCommentAdded, publishMemberAdded, publishTicketCreated };