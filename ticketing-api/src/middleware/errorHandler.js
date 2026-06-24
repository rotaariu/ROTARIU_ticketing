const { ValidationError, UniqueConstraintError } = require('sequelize');

module.exports = (err, req, res, next) => {
  console.error('[ERROR]', err);

  // Errori di validazione Sequelize
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({
      error: 'UNIQUE_CONSTRAINT_ERROR',
      message: 'Un record con questi dati esiste già.',
      statusCode: 409
    });
  }

  if (err instanceof ValidationError) {
    return res.status(422).json({
      error: 'VALIDATION_ERROR',
      message: err.errors.map(e => e.message).join(', '),
      statusCode: 422
    });
  }

  // Errori con statusCode esplicito
  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || 'Errore interno del server.';

  return res.status(statusCode).json({
    error: err.code || 'INTERNAL_ERROR',
    message,
    statusCode
  });
};
