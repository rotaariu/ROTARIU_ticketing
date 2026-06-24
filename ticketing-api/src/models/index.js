const path = require('path');
const Sequelize = require('sequelize');

const env = process.env.NODE_ENV || 'development';

const config = require(path.join(__dirname, '..', '..', 'config', 'config.js'))[env];

const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  port: config.port,
  dialect: config.dialect,
  logging: config.logging,
  define: config.define
});

const db = {};

db.User = require('./User')(sequelize, Sequelize.DataTypes);

db.RefreshToken = require('./RefreshToken')(sequelize, Sequelize.DataTypes);

db.Project = require('./Project')(sequelize, Sequelize.DataTypes);

db.ProjectMember = require('./ProjectMember')(sequelize, Sequelize.DataTypes);

db.Ticket = require('./Ticket')(sequelize, Sequelize.DataTypes);

db.Comment = require('./Comment')(sequelize, Sequelize.DataTypes);

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;