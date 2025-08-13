const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { requireAdmin, requireStudent } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateSurvey = [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim(),
  body('type').trim().isLength({ min: 1, max: 50 }),
  body('year').isInt({ min: 1900, max: new Date().getFullYear() }),
  body('status').optional().isIn(['DRAFT', 'ACTIVE', 'ARCHIVED']),
  body('metadata').optional().isObject()
];

// Get all surveys (students can view active surveys, admins can view all)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type, year } = req.query;
    const skip = (page - 1) * limit;

    // Build where clause based on user role
    const where = {};
    
    if (req.user.role === 'STUDENT') {
      where.status = 'ACTIVE';
    }
    
    if (status) where.status = status;
    if (type) where.type = type;
    if (year) where.year = parseInt(year);

    const surveys = await prisma.survey.findMany({
      where,
      include: {
        createdByUser: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        },
        _count: {
          select: {
            dataEntries: true,
            queries: true
          }
        }
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' }
    });

    const total = await prisma.survey.count({ where });

    res.json({
      surveys,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Fetch surveys error:', error);
    res.status(500).json({
      error: 'Failed to fetch surveys',
      message: 'An error occurred while fetching surveys'
    });
  }
});

// Get survey by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const survey = await prisma.survey.findUnique({
      where: { id },
      include: {
        createdByUser: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        },
        _count: {
          select: {
            dataEntries: true,
            queries: true
          }
        }
      }
    });

    if (!survey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The requested survey does not exist'
      });
    }

    // Check if student can access this survey
    if (req.user.role === 'STUDENT' && survey.status !== 'ACTIVE') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this survey'
      });
    }

    res.json({ survey });

  } catch (error) {
    console.error('Fetch survey error:', error);
    res.status(500).json({
      error: 'Failed to fetch survey',
      message: 'An error occurred while fetching the survey'
    });
  }
});

// Create new survey (admin only)
router.post('/', requireAdmin, validateSurvey, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { title, description, type, year, status = 'DRAFT', metadata } = req.body;

    const survey = await prisma.survey.create({
      data: {
        title,
        description,
        type,
        year,
        status,
        metadata,
        createdBy: req.user.id
      },
      include: {
        createdByUser: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.status(201).json({
      message: 'Survey created successfully',
      survey
    });

  } catch (error) {
    console.error('Create survey error:', error);
    res.status(500).json({
      error: 'Failed to create survey',
      message: 'An error occurred while creating the survey'
    });
  }
});

// Update survey (admin only)
router.put('/:id', requireAdmin, validateSurvey, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { title, description, type, year, status, metadata } = req.body;

    // Check if survey exists
    const existingSurvey = await prisma.survey.findUnique({
      where: { id }
    });

    if (!existingSurvey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The requested survey does not exist'
      });
    }

    const survey = await prisma.survey.update({
      where: { id },
      data: {
        title,
        description,
        type,
        year,
        status,
        metadata
      },
      include: {
        createdByUser: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.json({
      message: 'Survey updated successfully',
      survey
    });

  } catch (error) {
    console.error('Update survey error:', error);
    res.status(500).json({
      error: 'Failed to update survey',
      message: 'An error occurred while updating the survey'
    });
  }
});

// Delete survey (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if survey exists
    const existingSurvey = await prisma.survey.findUnique({
      where: { id }
    });

    if (!existingSurvey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The requested survey does not exist'
      });
    }

    // Delete related data first
    await prisma.dataEntry.deleteMany({
      where: { surveyId: id }
    });

    await prisma.query.deleteMany({
      where: { surveyId: id }
    });

    // Delete survey
    await prisma.survey.delete({
      where: { id }
    });

    res.json({
      message: 'Survey deleted successfully'
    });

  } catch (error) {
    console.error('Delete survey error:', error);
    res.status(500).json({
      error: 'Failed to delete survey',
      message: 'An error occurred while deleting the survey'
    });
  }
});

// Get survey statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;

    const survey = await prisma.survey.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            dataEntries: true,
            queries: true
          }
        }
      }
    });

    if (!survey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The requested survey does not exist'
      });
    }

    // Get recent data entries
    const recentEntries = await prisma.dataEntry.findMany({
      where: { surveyId: id },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Get recent queries
    const recentQueries = await prisma.query.findMany({
      where: { surveyId: id },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.json({
      survey,
      stats: {
        totalEntries: survey._count.dataEntries,
        totalQueries: survey._count.queries,
        recentEntries,
        recentQueries
      }
    });

  } catch (error) {
    console.error('Fetch survey stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch survey statistics',
      message: 'An error occurred while fetching survey statistics'
    });
  }
});

module.exports = router;
