'use strict';

const PROJECT_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    await queryInterface.bulkInsert('Projects', [
      {
        id: PROJECT_ID,
        name: 'Progetto Demo',
        description: 'Progetto di esempio usato per i seed di sviluppo.',
        createdAt: now,
        updatedAt: now
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Projects', { id: PROJECT_ID });
  }
};

module.exports.PROJECT_ID = PROJECT_ID;
