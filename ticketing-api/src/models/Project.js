module.exports = (sequelize, DataTypes) => {
  const Project = sequelize.define('Project', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'Projects'
  });

  Project.associate = (models) => {
    Project.hasMany(models.ProjectMember, { foreignKey: 'projectId', as: 'members' });
    Project.hasMany(models.Ticket, { foreignKey: 'projectId', as: 'tickets' });
  };

  return Project;
};
