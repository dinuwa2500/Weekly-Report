const Project = require('../models/Project');

/**
 * Get all active projects.
 */
exports.getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ isActive: true }).sort({ name: 1 });
    
    res.status(200).json({
      status: 'success',
      results: projects.length,
      data: {
        projects,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new project (Manager only).
 */
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;

    const project = await Project.create({
      name,
      description,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      status: 'success',
      data: {
        project,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get details of a single project.
 */
exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      const error = new Error('No project found with that ID.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      status: 'success',
      data: {
        project,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing project (Manager only).
 */
exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!project) {
      const error = new Error('No project found with that ID.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      status: 'success',
      data: {
        project,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a project (Manager only).
 */
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);

    if (!project) {
      const error = new Error('No project found with that ID.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      status: 'success',
      message: 'Project deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
