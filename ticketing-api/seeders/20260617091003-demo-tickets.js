'use strict';
const { randomUUID } = require('crypto');

const USER_IDS = {
  alice: '11111111-1111-1111-1111-111111111111',
  bob: '22222222-2222-2222-2222-222222222222',
  carol: '33333333-3333-3333-3333-333333333333'
};

const PROJECT_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

const TICKET_IDS = [
  'bbbbbbbb-0000-0000-0000-000000000001',
  'bbbbbbbb-0000-0000-0000-000000000002',
  'bbbbbbbb-0000-0000-0000-000000000003',
  'bbbbbbbb-0000-0000-0000-000000000004',
  'bbbbbbbb-0000-0000-0000-000000000005',
  'bbbbbbbb-0000-0000-0000-000000000006',
  'bbbbbbbb-0000-0000-0000-000000000007',
  'bbbbbbbb-0000-0000-0000-000000000008',
  'bbbbbbbb-0000-0000-0000-000000000009',
  'bbbbbbbb-0000-0000-0000-000000000010',
  'bbbbbbbb-0000-0000-0000-000000000011',
  'bbbbbbbb-0000-0000-0000-000000000012'
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const tickets = [
      { title: 'Login non funziona su Safari', status: 'open', priority: 'high', assigneeId: USER_IDS.bob },
      { title: 'Aggiungere dark mode', status: 'open', priority: 'low', assigneeId: null },
      { title: 'Crash su upload file > 10MB', status: 'open', priority: 'urgent', assigneeId: USER_IDS.carol },
      { title: 'Refactor modulo notifiche', status: 'in_progress', priority: 'medium', assigneeId: USER_IDS.bob },
      { title: 'Migliorare performance dashboard', status: 'in_progress', priority: 'high', assigneeId: USER_IDS.carol },
      { title: 'Typo nella pagina di login', status: 'in_progress', priority: 'low', assigneeId: USER_IDS.alice },
      { title: 'Aggiornare dipendenze npm', status: 'closed', priority: 'medium', assigneeId: USER_IDS.bob },
      { title: 'Bug filtro ricerca ticket', status: 'closed', priority: 'high', assigneeId: USER_IDS.carol },
      { title: 'Documentare API pubbliche', status: 'closed', priority: 'low', assigneeId: null },
      { title: 'Errore 500 su creazione progetto', status: 'open', priority: 'urgent', assigneeId: USER_IDS.alice },
      { title: 'Aggiungere paginazione lista progetti', status: 'open', priority: 'medium', assigneeId: null },
      { title: 'Email di invito non recapitate', status: 'closed', priority: 'urgent', assigneeId: USER_IDS.bob }
    ];

    await queryInterface.bulkInsert(
      'Tickets',
      tickets.map((t, i) => ({
        id: TICKET_IDS[i],
        projectId: PROJECT_ID,
        title: t.title,
        description: `Descrizione di esempio per: ${t.title}`,
        status: t.status,
        priority: t.priority,
        assigneeId: t.assigneeId,
        createdById: USER_IDS.alice,
        deletedAt: null,
        createdAt: now,
        updatedAt: now
      }))
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Tickets', { id: TICKET_IDS });
  }
};
