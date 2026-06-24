const BeeQueue = require('bee-queue');
const { sendMail } = require('./mailer');

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379
};

const queue = new BeeQueue('email-notifications', {
  redis: redisConfig,
  isWorker: true,
  removeOnSuccess: true,
  removeOnFailure: false
});

queue.process(async (job) => {
  const { type } = job.data;
  console.log(`[worker] Elaboro job #${job.id} | type: ${type}`);

  switch (type) {
    case 'ticket-assigned':
      await handleTicketAssigned(job.data);
      break;

    case 'comment-added':
      await handleCommentAdded(job.data);
      break;

    case 'member-added':
      await handleMemberAdded(job.data);
      break;

    case 'ticket-created':
      await handleTicketCreated(job.data);
      break;

    default:
      console.warn(`[worker] Tipo di job sconosciuto: ${type}`);
  }
});

async function handleTicketAssigned({ assigneeEmail, ticketName, projectName, assignerName }) {
  const subject = `[Ticketing] Ti è stato assegnato un ticket: "${ticketName}"`;
  const html = `
    <h2>Nuovo ticket assegnato</h2>
    <p>Ciao,</p>
    <p>Il ticket <strong>${ticketName}</strong> nel progetto <strong>${projectName}</strong>
    ti è stato assegnato da <strong>${assignerName}</strong>.</p>
    <p>Accedi alla piattaforma per visualizzare i dettagli.</p>
    <br>
    <p>— Team Ticketing</p>
  `;
  await sendMail({ to: assigneeEmail, subject, html });
}

async function handleCommentAdded({ assigneeEmail, authorName, ticketTitle, commentBody }) {
  const subject = `[Ticketing] Nuovo commento sul ticket: "${ticketTitle}"`;
  const html = `
    <h2>Nuovo commento</h2>
    <p>Ciao,</p>
    <p><strong>${authorName}</strong> ha commentato il ticket <strong>${ticketTitle}</strong>:</p>
    <blockquote style="border-left:3px solid #ccc;padding-left:12px;color:#555;">
      ${commentBody}
    </blockquote>
    <p>Accedi alla piattaforma per rispondere.</p>
    <br>
    <p>— Team Ticketing</p>
  `;
  await sendMail({ to: assigneeEmail, subject, html });
}

async function handleMemberAdded({ memberEmail, memberName, projectName, inviterName }) {
  const subject = `[Ticketing] Sei stato aggiunto al progetto "${projectName}"`;
  const html = `
    <h2>Benvenuto nel progetto</h2>
    <p>Ciao ${memberName},</p>
    <p><strong>${inviterName}</strong> ti ha aggiunto al progetto <strong>${projectName}</strong>.</p>
    <p>Accedi alla piattaforma per iniziare a collaborare.</p>
    <br>
    <p>— Team Ticketing</p>
  `;
  await sendMail({ to: memberEmail, subject, html });
}

async function handleTicketCreated({ memberEmails, ticketTitle, projectName, creatorName }) {
  const subject = `[Ticketing] Nuovo ticket nel progetto "${projectName}": "${ticketTitle}"`;
  const html = `
    <h2>Nuovo ticket creato</h2>
    <p>Ciao,</p>
    <p><strong>${creatorName}</strong> ha creato un nuovo ticket nel progetto <strong>${projectName}</strong>:</p>
    <p style="font-size:1.1em;"><strong>${ticketTitle}</strong></p>
    <p>Accedi alla piattaforma per visualizzare i dettagli.</p>
    <br>
    <p>— Team Ticketing</p>
  `;
  // Invia a ogni membro del progetto
  await Promise.all(memberEmails.map(email => sendMail({ to: email, subject, html })));
}

queue.on('ready', () => console.log('[worker] In ascolto sulla coda email-notifications…'));
queue.on('error', (err) => console.error('[worker] Errore coda:', err));
queue.on('job succeeded', (jobId) => console.log(`[worker] Job #${jobId} completato con successo`));
queue.on('job failed', (jobId, err) => console.error(`[worker] Job #${jobId} fallito:`, err.message));