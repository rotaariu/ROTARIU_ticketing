'use strict';
const { randomUUID } = require('crypto');

const USER_IDS = {
  alice: '11111111-1111-1111-1111-111111111111',
  bob: '22222222-2222-2222-2222-222222222222',
  carol: '33333333-3333-3333-3333-333333333333'
};

const PROJECT_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    await queryInterface.bulkInsert('ProjectMembers', [
      {
        id: randomUUID(),
        projectId: PROJECT_ID,
        userId: USER_IDS.alice,
        role: 'owner',
        createdAt: now,
        updatedAt: now
      },
      {
        id: randomUUID(),
        projectId: PROJECT_ID,
        userId: USER_IDS.bob,
        role: 'member',
        createdAt: now,
        updatedAt: now
      },
      {
        id: randomUUID(),
        projectId: PROJECT_ID,
        userId: USER_IDS.carol,
        role: 'member',
        createdAt: now,
        updatedAt: now
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('ProjectMembers', { projectId: PROJECT_ID });
  }
};
