const { z } = require('zod');
const { Project, ProjectMember, User, sequelize } = require('../models');
const { publishMemberAdded } = require('../config/queue');

const createProjectSchema = z.object({
  name: z.string().min(1, { message: 'Il nome del progetto è obbligatorio' }),
  description: z.string().optional()
});

const updateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional()
});

const inviteMemberSchema = z.object({
  email: z.string().email({ message: 'Email non valida' }),
  role: z.enum(['owner', 'member', 'viewer']).optional()
});

// POST /projects
exports.createProject = async (req, res, next) => {
  try {
    const data = createProjectSchema.parse(req.body);
    const userId = req.user.userId;

    const result = await sequelize.transaction(async (t) => {
      const project = await Project.create(
        { name: data.name, description: data.description ?? null },
        { transaction: t }
      );

      await ProjectMember.create(
        { projectId: project.id, userId, role: 'owner' },
        { transaction: t }
      );

      return project;
    });

    return res.status(201).json(result);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
      next(err);
  }
};

// GET /projects
exports.listProjects = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const projects = await Project.findAll({
      include: [
        {
          model: ProjectMember,
          as: 'members',
          where: { userId },
          attributes: ['role']
        }
      ]
    });

    const result = projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      role: p.members[0]?.role,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    }));

    return res.json(result);
  } catch (err) {
      next(err);
  }
};

// GET /projects/:id
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        {
          model: ProjectMember,
          as: 'members',
          include: [{ model: User, as: 'user', attributes: ['id', 'email', 'name'] }]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ error: 'Progetto non trovato.' });
    }

    return res.json(project);
  } catch (err) {
      next(err);
  }
};

// PUT /projects/:id
exports.updateProject = async (req, res, next) => {
  try {
    const data = updateProjectSchema.parse(req.body);

    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Progetto non trovato.' });
    }

    if (data.name !== undefined) project.name = data.name;
    if (data.description !== undefined) project.description = data.description;
    await project.save();

    return res.json(project);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
      next(err);
  }
};

// DELETE /projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Progetto non trovato.' });
    }

    await project.destroy();
    return res.status(204).send();
  } catch (err) {
      next(err);
  }
};

// POST /projects/:id/members
exports.addMember = async (req, res, next) => {
  try {
    const data = inviteMemberSchema.parse(req.body);
    const projectId = req.params.id;

    const user = await User.findOne({ where: { email: data.email } });
    if (!user) {
      return res.status(404).json({ error: 'Nessun utente trovato con questa email.' });
    }

    const existingMembership = await ProjectMember.findOne({
      where: { projectId, userId: user.id }
    });
    if (existingMembership) {
      return res.status(400).json({ error: "L'utente è già membro di questo progetto." });
    }

    const member = await ProjectMember.create({
      projectId,
      userId: user.id,
      role: data.role || 'member'
    });

    // Notifica email al nuovo membro
    try {
      const [project, inviter] = await Promise.all([
        Project.findByPk(projectId, { attributes: ['name'] }),
        User.findByPk(req.user.userId, { attributes: ['name'] })
      ]);
      if (project && inviter) {
        await publishMemberAdded({
          memberEmail: user.email,
          memberName: user.name,
          projectName: project.name,
          inviterName: inviter.name
        });
      }
    } catch (queueErr) {
      console.error('[projectController] Errore pubblicazione job member-added:', queueErr.message);
    }

    return res.status(201).json(member);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === 'ZodError') {
      return res.status(400).json({ errors: err.errors });
    }
      next(err);
  }
};

// GET /projects/:id/my-role
exports.getMyRole = async (req, res) => {
  const { role } = req.projectMember;
  return res.json({ role });
};

// DELETE /projects/:id/members/:userId
exports.removeMember = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const targetUserId = req.params.userId;
    const requesterId = req.user.userId;

    const membership = await ProjectMember.findOne({
      where: { projectId, userId: targetUserId }
    });

    if (!membership) {
      return res.status(404).json({ error: 'Membro non trovato in questo progetto.' });
    }

    if (membership.role === 'owner' && targetUserId === requesterId) {
      const ownerCount = await ProjectMember.count({
        where: { projectId, role: 'owner' }
      });

      if (ownerCount <= 1) {
        return res.status(400).json({
          error: "Non puoi rimuoverti perché sei l'unico owner del progetto."
        });
      }
    }

    await membership.destroy();
    return res.status(204).send();
  } catch (err) {
      next(err);
  }
};