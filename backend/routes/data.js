const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { requireAdmin, requireStudent } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateDataEntry = [
  body('surveyId').notEmpty(),
  body('data').isObject(),
  body('metadata').optional().isObject()
];

// Get data entries with filtering
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      surveyId, 
      userId, 
      startDate, 
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;
    const where = {};

    // Build where clause
    if (surveyId) where.surveyId = surveyId;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    // Students can only see their own data entries
    if (req.user.role === 'STUDENT') {
      where.userId = req.user.id;
    }

    const dataEntries = await prisma.dataEntry.findMany({
      where,
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true
          }
        },
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            age: true,
            knowledge: true
          }
        }
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { [sortBy]: sortOrder }
    });

    const total = await prisma.dataEntry.count({ where });

    res.json({
      dataEntries,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Fetch data entries error:', error);
    res.status(500).json({
      error: 'Failed to fetch data entries',
      message: 'An error occurred while fetching data entries'
    });
  }
});

// Get data entry by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const dataEntry = await prisma.dataEntry.findUnique({
      where: { id },
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true,
            status: true
          }
        },
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            age: true,
            knowledge: true
          }
        }
      }
    });

    if (!dataEntry) {
      return res.status(404).json({
        error: 'Data entry not found',
        message: 'The requested data entry does not exist'
      });
    }

    // Check if student can access this data entry
    if (req.user.role === 'STUDENT' && dataEntry.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this data entry'
      });
    }

    res.json({ dataEntry });

  } catch (error) {
    console.error('Fetch data entry error:', error);
    res.status(500).json({
      error: 'Failed to fetch data entry',
      message: 'An error occurred while fetching the data entry'
    });
  }
});

// Create new data entry
router.post('/', requireStudent, validateDataEntry, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { surveyId, data, metadata } = req.body;

    // Check if survey exists and is active
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId }
    });

    if (!survey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The specified survey does not exist'
      });
    }

    if (survey.status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Survey not active',
        message: 'Data can only be entered for active surveys'
      });
    }

    const dataEntry = await prisma.dataEntry.create({
      data: {
        surveyId,
        userId: req.user.id,
        data,
        metadata
      },
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true
          }
        },
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Emit real-time update
    req.app.get('io').emit('data_updated', {
      type: 'NEW_ENTRY',
      dataEntry
    });

    res.status(201).json({
      message: 'Data entry created successfully',
      dataEntry
    });

  } catch (error) {
    console.error('Create data entry error:', error);
    res.status(500).json({
      error: 'Failed to create data entry',
      message: 'An error occurred while creating the data entry'
    });
  }
});

// Update data entry
router.put('/:id', requireStudent, validateDataEntry, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { data, metadata } = req.body;

    // Check if data entry exists and belongs to user
    const existingEntry = await prisma.dataEntry.findUnique({
      where: { id }
    });

    if (!existingEntry) {
      return res.status(404).json({
        error: 'Data entry not found',
        message: 'The requested data entry does not exist'
      });
    }

    if (existingEntry.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only update your own data entries'
      });
    }

    const dataEntry = await prisma.dataEntry.update({
      where: { id },
      data: {
        data,
        metadata
      },
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true
          }
        },
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Emit real-time update
    req.app.get('io').emit('data_updated', {
      type: 'UPDATED_ENTRY',
      dataEntry
    });

    res.json({
      message: 'Data entry updated successfully',
      dataEntry
    });

  } catch (error) {
    console.error('Update data entry error:', error);
    res.status(500).json({
      error: 'Failed to update data entry',
      message: 'An error occurred while updating the data entry'
    });
  }
});

// Delete data entry
router.delete('/:id', requireStudent, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if data entry exists and belongs to user
    const existingEntry = await prisma.dataEntry.findUnique({
      where: { id }
    });

    if (!existingEntry) {
      return res.status(404).json({
        error: 'Data entry not found',
        message: 'The requested data entry does not exist'
      });
    }

    if (existingEntry.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete your own data entries'
      });
    }

    await prisma.dataEntry.delete({
      where: { id }
    });

    // Emit real-time update
    req.app.get('io').emit('data_updated', {
      type: 'DELETED_ENTRY',
      id
    });

    res.json({
      message: 'Data entry deleted successfully'
    });

  } catch (error) {
    console.error('Delete data entry error:', error);
    res.status(500).json({
      error: 'Failed to delete data entry',
      message: 'An error occurred while deleting the data entry'
    });
  }
});

// Bulk data operations (admin only)
router.post('/bulk', requireAdmin, async (req, res) => {
  try {
    const { surveyId, dataEntries } = req.body;

    if (!Array.isArray(dataEntries) || dataEntries.length === 0) {
      return res.status(400).json({
        error: 'Invalid data',
        message: 'Data entries must be a non-empty array'
      });
    }

    // Check if survey exists
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId }
    });

    if (!survey) {
      return res.status(404).json({
        error: 'Survey not found',
        message: 'The specified survey does not exist'
      });
    }

    // Create bulk data entries
    const createdEntries = await prisma.dataEntry.createMany({
      data: dataEntries.map(entry => ({
        surveyId,
        userId: entry.userId || req.user.id,
        data: entry.data,
        metadata: entry.metadata
      }))
    });

    res.status(201).json({
      message: 'Bulk data entries created successfully',
      count: createdEntries.count
    });

  } catch (error) {
    console.error('Bulk data entry error:', error);
    res.status(500).json({
      error: 'Failed to create bulk data entries',
      message: 'An error occurred while creating bulk data entries'
    });
  }
});

// Export data entries (admin only)
router.get('/export/:surveyId', requireAdmin, async (req, res) => {
  try {
    const { surveyId } = req.params;
    const { format = 'json' } = req.query;

    const dataEntries = await prisma.dataEntry.findMany({
      where: { surveyId },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true,
            age: true,
            knowledge: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (format === 'csv') {
      // Convert to CSV format
      const csvData = dataEntries.map(entry => ({
        id: entry.id,
        username: entry.user.username,
        firstName: entry.user.firstName,
        lastName: entry.user.lastName,
        age: entry.user.age,
        knowledge: entry.user.knowledge,
        data: JSON.stringify(entry.data),
        metadata: JSON.stringify(entry.metadata),
        createdAt: entry.createdAt
      }));

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="survey-${surveyId}-data.csv"`);
      
      // Simple CSV conversion
      const csv = [
        Object.keys(csvData[0]).join(','),
        ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
      ].join('\n');

      res.send(csv);
    } else {
      res.json({
        surveyId,
        dataEntries,
        total: dataEntries.length
      });
    }

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      error: 'Failed to export data',
      message: 'An error occurred while exporting data'
    });
  }
});

module.exports = router;
