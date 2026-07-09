const Report = require('../models/Report');
const Project = require('../models/Project');

/**
 * Create a new weekly report.
 */
exports.createReport = async (req, res, next) => {
  try {
    // 1. Enforce team_member constraint: they can only submit reports for themselves
    if (req.user.role === 'team_member') {
      req.body.user = req.user._id.toString();
    }

    const { project, weekStartDate, weekEndDate } = req.body;

    // 2. Validate project exists and is active
    const existingProject = await Project.findOne({ _id: project, isActive: true });
    if (!existingProject) {
      const error = new Error('Project not found or is currently inactive.');
      error.statusCode = 400;
      return next(error);
    }

    // 3. Double-check for duplicate submission: one report per project per week per user
    const duplicate = await Report.findOne({
      user: req.body.user,
      project,
      weekStartDate: new Date(weekStartDate),
    });
    if (duplicate) {
      const error = new Error('A report for this project and week has already been submitted.');
      error.statusCode = 409;
      return next(error);
    }

    // 4. Create the report
    const newReport = await Report.create(req.body);

    // 5. Populate project and user info for the response
    const populatedReport = await Report.findById(newReport._id)
      .populate('project')
      .populate('user', 'name email role')
      .populate('blockers.blockedByUserId', 'name');

    res.status(201).json({
      status: 'success',
      data: {
        report: populatedReport,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing weekly report.
 */
exports.updateReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    
    if (!report) {
      const error = new Error('No weekly report found with that ID.');
      error.statusCode = 404;
      return next(error);
    }

    // Enforce authorization: team_member can only edit their own reports
    if (req.user.role === 'team_member' && report.user.toString() !== req.user._id.toString()) {
      const error = new Error('You do not have permission to edit this report.');
      error.statusCode = 403;
      return next(error);
    }

    // Prevent changing the user owner of the report
    if (req.body.user) {
      delete req.body.user;
    }

    // Validate project if it is being updated
    if (req.body.project) {
      const existingProject = await Project.findOne({ _id: req.body.project, isActive: true });
      if (!existingProject) {
        const error = new Error('Project not found or is currently inactive.');
        error.statusCode = 400;
        return next(error);
      }
    }

    // Standardize dates to check duplicate if project/week is updated
    const checkProject = req.body.project || report.project;
    const checkStartDate = req.body.weekStartDate ? new Date(req.body.weekStartDate) : report.weekStartDate;
    
    if (req.body.project || req.body.weekStartDate) {
      const duplicate = await Report.findOne({
        _id: { $ne: report._id },
        user: report.user,
        project: checkProject,
        weekStartDate: checkStartDate,
      });
      if (duplicate) {
        const error = new Error('Updating would conflict with another report for this project and week.');
        error.statusCode = 409;
        return next(error);
      }
    }

    // Apply updates
    const updatedReport = await Report.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('project')
      .populate('user', 'name email role');

    res.status(200).json({
      status: 'success',
      data: {
        report: updatedReport,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get report history (sorted by week).
 * For 'team_member', strictly restricts response to their own reports.
 */
exports.getReports = async (req, res, next) => {
  try {
    let filter = {};

    // Enforce authorization: team_member can only fetch their own reports
    if (req.user.role === 'team_member') {
      filter.user = req.user._id;
    } else {
      // Managers can filter by user if requested
      if (req.query.user) {
        filter.user = req.query.user;
      }
    }

    // Allow project filter
    if (req.query.project) {
      filter.project = req.query.project;
    }

    // Sort by weekStartDate descending (sorted by week, newest first)
    const reports = await Report.find(filter)
      .sort({ weekStartDate: -1 })
      .populate('project')
      .populate('user', 'name email role')
      .populate('blockers.blockedByUserId', 'name');

    res.status(200).json({
      status: 'success',
      results: reports.length,
      data: {
        reports,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get details of a single report.
 */
exports.getReportById = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('project')
      .populate('user', 'name email role')
      .populate('blockers.blockedByUserId', 'name');

    if (!report) {
      const error = new Error('No weekly report found with that ID.');
      error.statusCode = 404;
      return next(error);
    }

    // Enforce authorization: team_member can only view their own report
    if (req.user.role === 'team_member' && report.user._id.toString() !== req.user._id.toString()) {
      const error = new Error('You do not have permission to access this report.');
      error.statusCode = 403;
      return next(error);
    }

    res.status(200).json({
      status: 'success',
      data: {
        report,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reports/dashboard-metrics
 * Manager only: Returns reports count, submission compliance, and current blockers list.
 */
exports.getDashboardMetrics = async (req, res, next) => {
  try {
    // 1. Calculate boundaries for "this week" (Monday to Sunday)
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diffToMonday = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(today.setDate(diffToMonday));
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // 2. Fetch reports from this week
    const weeklyReports = await Report.find({
      weekStartDate: { $gte: startOfWeek, $lte: endOfWeek }
    }).populate('project').populate('user', 'name email role');

    // 3. Calculate Compliance
    const totalTeamMembers = await require('../models/User').countDocuments({ role: 'team_member' });
    const uniqueSubmitters = new Set(weeklyReports.map((r) => r.user?._id?.toString()).filter(Boolean));
    const totalSubmittedThisWeek = uniqueSubmitters.size;
    const complianceRate = totalTeamMembers > 0 ? Math.round((totalSubmittedThisWeek / totalTeamMembers) * 100) : 100;

    // 4. Status breakdown count
    const statusCounts = { submitted: 0, pending: 0, late: 0 };
    weeklyReports.forEach((r) => {
      if (statusCounts[r.status] !== undefined) {
        statusCounts[r.status]++;
      }
    });

    // 5. Unresolved blockers lists
    const reportsWithBlockers = await Report.find({
      blockers: { $exists: true, $not: { $size: 0 } }
    })
      .sort({ createdAt: -1 })
      .populate('project')
      .populate('user', 'name')
      .populate('blockers.blockedByUserId', 'name');

    const openBlockersList = [];
    const categoryCounts = { Technical: 0, Design: 0, Product: 0, External: 0, Other: 0 };
    const userBlockCounts = {};

    reportsWithBlockers.forEach((r) => {
      r.blockers.forEach((b) => {
        if (b && b.description && b.description.trim() !== '') {
          const blockedName = b.blockedByUserId?.name || 'N/A';
          const cat = b.category || 'Other';
          
          openBlockersList.push({
            reportId: r._id,
            text: b.description,
            blockedByUser: blockedName,
            category: cat,
            project: r.project?.name || 'Unknown Project',
            user: r.user?.name || 'Unknown User',
            submittedAt: r.createdAt,
          });

          // Aggregate categories
          if (categoryCounts[cat] !== undefined) {
            categoryCounts[cat]++;
          } else {
            categoryCounts[cat] = 1;
          }

          // Aggregate blocked-by users
          if (b.blockedByUserId) {
            const blockOwner = b.blockedByUserId.name;
            userBlockCounts[blockOwner] = (userBlockCounts[blockOwner] || 0) + 1;
          }
        }
      });
    });

    const topBlockedByUsers = Object.entries(userBlockCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 6. Calculate Average Morale Score
    const reportsWithMorale = weeklyReports.filter((r) => typeof r.moraleScore === 'number');
    const averageMorale = reportsWithMorale.length > 0 
      ? Number((reportsWithMorale.reduce((sum, r) => sum + r.moraleScore, 0) / reportsWithMorale.length).toFixed(1))
      : 0;

    res.status(200).json({
      status: 'success',
      data: {
        totalReportsSubmittedThisWeek: weeklyReports.length,
        totalTeamMembers,
        complianceRate,
        statusBreakdown: statusCounts,
        openBlockersCount: openBlockersList.length,
        openBlockers: openBlockersList,
        averageMorale,
        topBlockedByUsers,
        blockerCategoryCounts: categoryCounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reports/team-summary
 * Manager only: Retrieve weekly logs with custom user, project, and week range filters.
 */
exports.getTeamSummary = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.user) {
      filter.user = req.query.user;
    }
    if (req.query.project) {
      filter.project = req.query.project;
    }
    if (req.query.startDate || req.query.endDate) {
      filter.weekStartDate = {};
      if (req.query.startDate) {
        filter.weekStartDate.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.weekStartDate.$lte = new Date(req.query.endDate);
      }
    }

    const reports = await Report.find(filter)
      .sort({ weekStartDate: -1 })
      .populate('project')
      .populate('user', 'name email role');

    res.status(200).json({
      status: 'success',
      results: reports.length,
      data: {
        reports,
      },
    });
  } catch (error) {
    next(error);
  }
};

