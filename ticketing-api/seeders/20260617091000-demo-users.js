'use strict';
const bcrypt = require('bcrypt');
const { randomUUID } = require('crypto');

const USER_IDS = {
  alice: '11111111-1111-1111-1111-111111111111',
  bob: '22222222-2222-2222-2222-222222222222',
  carol: '33333333-3333-3333-3333-333333333333',
  dave: '44444444-4444-4444-4444-444444444444'
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const now = new Date();

    await queryInterface.bulkInsert('Users', [
      {
        id: USER_IDS.alice,
        email: 'alice@example.com',
        passwordHash,
        name: 'Alice Owner',
        createdAt: now,
        updatedAt: now
      },
      {
        id: USER_IDS.bob,
        email: 'bob@example.com',
        passwordHash,
        name: 'Bob Member',
        createdAt: now,
        updatedAt: now
      },
      {
        id: USER_IDS.carol,
        email: 'carol@example.com',
        passwordHash,
        name: 'Carol Member',
        createdAt: now,
        updatedAt: now
      },
      {
        id: USER_IDS.dave,
        email: 'dave@example.com',
        passwordHash,
        name: 'Dave Outsider',
        createdAt: now,
        updatedAt: now
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Users', {
      id: Object.values(USER_IDS)
    });
  }
};

module.exports.USER_IDS = USER_IDS;
