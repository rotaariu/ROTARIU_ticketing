module.exports = (sequelize, DataTypes) => {
  const Comment = sequelize.define('Comment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    ticketId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'Comments',
    paranoid: false
  });

  Comment.associate = (models) => {
    Comment.belongsTo(models.Ticket, { foreignKey: 'ticketId', as: 'ticket' });
    Comment.belongsTo(models.User, { foreignKey: 'authorId', as: 'author' });
  };

  return Comment;
};
