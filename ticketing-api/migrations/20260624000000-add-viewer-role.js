'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_ProjectMembers_role" ADD VALUE IF NOT EXISTS 'viewer';`
    );
  },

  async down(queryInterface, Sequelize) {
    console.warn('Rollback del valore "viewer" non supportato automaticamente da Postgres.');
  }
};
