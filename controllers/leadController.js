import Lead from '../models/Lead.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';

/**
 * Lists leads belonging to authenticated user with pagination, filter, and search.
 * GET /api/leads
 */
export const getLeads = async (req, res, next) => {
  try {
    const {
      status,
      search,
      source,
      dateFrom,
      dateTo,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    // Filter build: strict owner isolation
    const filter = { owner: req.user._id };

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (source) {
      filter.source = source;
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { name: regex },
        { company: regex },
        { email: regex },
      ];
    }

    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const leads = await Lead.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    const total = await Lead.countDocuments(filter);

    return paginatedResponse(res, leads, total, page, limit);
  } catch (error) {
    next(error);
  }
};

/**
 * Creates a new lead.
 * POST /api/leads
 */
export const createLead = async (req, res, next) => {
  try {
    const leadData = {
      ...req.body,
      owner: req.user._id,
    };
    const lead = await Lead.create(leadData);
    return successResponse(res, lead, 'Lead created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Returns single lead by ID.
 * GET /api/leads/:id
 */
export const getLeadById = async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, owner: req.user._id });
    if (!lead) {
      return errorResponse(res, 'Lead not found', 404);
    }
    return successResponse(res, lead, 'Lead retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Updates full lead properties.
 * PUT /api/leads/:id
 */
export const updateLead = async (req, res, next) => {
  try {
    // Exclude owner alteration
    const updateData = { ...req.body };
    delete updateData.owner;

    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!lead) {
      return errorResponse(res, 'Lead not found', 404);
    }
    return successResponse(res, lead, 'Lead updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Updates status code of a lead.
 * PATCH /api/leads/:id/status
 */
export const updateLeadStatus = async (req, res, next) => {
  const { status } = req.body;
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { status },
      { new: true, runValidators: true }
    );

    if (!lead) {
      return errorResponse(res, 'Lead not found', 404);
    }
    return successResponse(res, lead, 'Lead status updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Deletes a lead.
 * DELETE /api/leads/:id
 */
export const deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!lead) {
      return errorResponse(res, 'Lead not found', 404);
    }
    return successResponse(res, null, 'Lead deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Returns aggregated stats for dashboard.
 * GET /api/leads/stats/summary
 */
export const getLeadStats = async (req, res, next) => {
  try {
    const ownerId = req.user._id;

    const stats = await Lead.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Format aggregate to simple object mapping
    const breakdown = {
      New: 0,
      Contacted: 0,
      'Meeting Scheduled': 0,
      'Proposal Sent': 0,
      Won: 0,
      Lost: 0,
    };

    stats.forEach((s) => {
      if (breakdown[s._id] !== undefined) {
        breakdown[s._id] = s.count;
      }
    });

    const totalLeads = stats.reduce((sum, item) => sum + item.count, 0);
    const wonLeads = breakdown['Won'] || 0;
    const lostLeads = breakdown['Lost'] || 0;
    const closedCount = wonLeads + lostLeads;

    const conversionRate = closedCount > 0 ? parseFloat(((wonLeads / closedCount) * 100).toFixed(1)) : 0;

    // Monthly comparisons
    const startOfThisMonth = new Date();
    startOfThisMonth.setDate(1);
    startOfThisMonth.setHours(0, 0, 0, 0);

    const startOfLastMonth = new Date(startOfThisMonth);
    startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);

    const thisMonthLeads = await Lead.countDocuments({
      owner: ownerId,
      createdAt: { $gte: startOfThisMonth },
    });

    const lastMonthLeads = await Lead.countDocuments({
      owner: ownerId,
      createdAt: { $gte: startOfLastMonth, $lt: startOfThisMonth },
    });

    const diff = thisMonthLeads - lastMonthLeads;
    const growthRate = lastMonthLeads > 0 ? parseFloat(((diff / lastMonthLeads) * 100).toFixed(1)) : 0;

    // Source breakdown
    const sourceStats = await Lead.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
        },
      },
    ]);

    const sourceBreakdown = {};
    sourceStats.forEach((s) => {
      sourceBreakdown[s._id] = s.count;
    });

    return successResponse(res, {
      totalLeads,
      statusBreakdown: breakdown,
      conversionRate,
      sourceBreakdown,
      thisMonthLeads,
      lastMonthLeads,
      growthRate,
    }, 'Lead analytics retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Returns last 6 months activity summary.
 * GET /api/leads/stats/monthly
 */
export const getMonthlyStats = async (req, res, next) => {
  try {
    const ownerId = req.user._id;

    // 6 months ago date threshold
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const stats = await Lead.aggregate([
      {
        $match: {
          owner: ownerId,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Build chronological array structure
    const result = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const year = d.getFullYear();
      const monthIndex = d.getMonth();
      const monthLabel = `${months[monthIndex]} ${year}`;

      const monthStats = stats.filter(
        (s) => s._id.year === year && s._id.month === (monthIndex + 1)
      );

      const total = monthStats.reduce((sum, item) => sum + item.count, 0);
      const won = monthStats.filter((s) => s._id.status === 'Won').reduce((sum, item) => sum + item.count, 0);
      const lost = monthStats.filter((s) => s._id.status === 'Lost').reduce((sum, item) => sum + item.count, 0);
      const closed = won + lost;
      const rate = closed > 0 ? parseFloat(((won / closed) * 100).toFixed(1)) : 0;

      result.push({
        month: monthLabel,
        total,
        won,
        lost,
        conversionRate: rate,
      });
    }

    return successResponse(res, result, 'Monthly trend stats retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Autocomplete search lookup.
 * GET /api/leads/search
 */
export const searchLeads = async (req, res, next) => {
  try {
    const query = req.query.q || '';
    const limit = parseInt(req.query.limit, 10) || 5;

    if (!query) {
      return successResponse(res, [], 'Search query was empty');
    }

    const regex = new RegExp(query, 'i');
    const leads = await Lead.find({
      owner: req.user._id,
      $or: [{ name: regex }, { company: regex }, { email: regex }],
    })
      .select('_id name company email status')
      .limit(limit);

    return successResponse(res, leads, 'Search autocomplete completed');
  } catch (error) {
    next(error);
  }
};
