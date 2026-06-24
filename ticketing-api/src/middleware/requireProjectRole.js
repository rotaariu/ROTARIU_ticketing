const { ProjectMember } = require('../models');

module.exports = (roles = []) => {
  return async (req, res, next) => {
    try {
      const projectId = req.params.id;
      const userId = req.user?.userId;

      if (!projectId) {
        return res.status(400).json({ error: 'Identificativo progetto mancante.' });
      }

      const membership = await ProjectMember.findOne({
        where: { projectId, userId }
      });

      if (!membership) {
        return res.status(403).json({ error: 'Non sei membro di questo progetto.' });
      }

      if (roles.length > 0 && !roles.includes(membership.role)) {
        return res.status(403).json({ error: 'Non hai i permessi necessari per questa operazione.' });
      }

      req.projectMember = membership;
      next();
    } catch (err) {
      return res.status(500).json({ error: 'Errore interno del server.' });
    }
  };
};
