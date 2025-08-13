const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { requireStudent } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateQuery = [
  body('sqlQuery').trim().isLength({ min: 1, max: 10000 }),
  body('surveyId').optional(),
  body('parameters').optional().isObject()
];

// Get query history
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      surveyId, 
      status,
      startDate,
      endDate
    } = req.query;

    const skip = (page - 1) * limit;
    const where = {};

    // Build where clause
    if (surveyId) where.surveyId = surveyId;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    // Users can only see their own queries
    where.userId = req.user.id;

    const queries = await prisma.query.findMany({
      where,
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true
          }
        }
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' }
    });

    const total = await prisma.query.count({ where });

    res.json({
      queries,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Fetch queries error:', error);
    res.status(500).json({
      error: 'Failed to fetch queries',
      message: 'An error occurred while fetching queries'
    });
  }
});

// Get query by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const query = await prisma.query.findUnique({
      where: { id },
      include: {
        survey: {
          select: {
            id: true,
            title: true,
            type: true,
            year: true
          }
        }
      }
    });

    if (!query) {
      return res.status(404).json({
        error: 'Query not found',
        message: 'The requested query does not exist'
      });
    }

    // Check if user owns this query
    if (query.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this query'
      });
    }

    res.json({ query });

  } catch (error) {
    console.error('Fetch query error:', error);
    res.status(500).json({
      error: 'Failed to fetch query',
      message: 'An error occurred while fetching the query'
    });
  }
});

// Execute SQL query
router.post('/execute', requireStudent, validateQuery, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { sqlQuery, surveyId, parameters } = req.body;

    // Validate SQL query for security
    const sanitizedQuery = sanitizeSQLQuery(sqlQuery);
    if (!sanitizedQuery) {
      return res.status(400).json({
        error: 'Invalid SQL query',
        message: 'The SQL query contains forbidden operations'
      });
    }

    // Create query record
    const queryRecord = await prisma.query.create({
      data: {
        userId: req.user.id,
        surveyId,
        sqlQuery: sanitizedQuery,
        parameters,
        status: 'EXECUTING'
      }
    });

    // Emit real-time update
    req.app.get('io').emit('query_execution', {
      type: 'QUERY_STARTED',
      queryId: queryRecord.id,
      userId: req.user.id
    });

    try {
      // Execute the query
      const startTime = Date.now();
      const result = await executeSQLQuery(sanitizedQuery, parameters, req.user);
      const executionTime = Date.now() - startTime;

      // Update query record with result
      const updatedQuery = await prisma.query.update({
        where: { id: queryRecord.id },
        data: {
          result,
          status: 'COMPLETED',
          executionTime
        },
        include: {
          survey: {
            select: {
              id: true,
              title: true,
              type: true,
              year: true
            }
          }
        }
      });

      // Emit real-time update
      req.app.get('io').emit('query_execution', {
        type: 'QUERY_COMPLETED',
        queryId: queryRecord.id,
        result: {
          rowCount: result.length,
          executionTime
        }
      });

      res.json({
        message: 'Query executed successfully',
        query: updatedQuery,
        result: {
          data: result,
          rowCount: result.length,
          executionTime
        }
      });

    } catch (executionError) {
      // Update query record with error
      await prisma.query.update({
        where: { id: queryRecord.id },
        data: {
          result: { error: executionError.message },
          status: 'FAILED'
        }
      });

      // Emit real-time update
      req.app.get('io').emit('query_execution', {
        type: 'QUERY_FAILED',
        queryId: queryRecord.id,
        error: executionError.message
      });

      throw executionError;
    }

  } catch (error) {
    console.error('Execute query error:', error);
    res.status(500).json({
      error: 'Query execution failed',
      message: error.message || 'An error occurred while executing the query'
    });
  }
});

// Get predefined queries
router.get('/templates/age-distribution', async (req, res) => {
  try {
    const templates = [
      {
        name: 'Age Distribution by Knowledge Level',
        description: 'Analyze age distribution across different knowledge levels',
        sqlQuery: `
          SELECT 
            u.age,
            u.knowledge,
            COUNT(*) as count,
            ROUND(AVG(u.age), 2) as avg_age
          FROM users u
          WHERE u.age IS NOT NULL AND u.knowledge IS NOT NULL
          GROUP BY u.age, u.knowledge
          ORDER BY u.age, u.knowledge
        `,
        parameters: {}
      },
      {
        name: 'Age Groups Analysis',
        description: 'Group users by age ranges and analyze distribution',
        sqlQuery: `
          SELECT 
            CASE 
              WHEN u.age < 20 THEN 'Under 20'
              WHEN u.age BETWEEN 20 AND 29 THEN '20-29'
              WHEN u.age BETWEEN 30 AND 39 THEN '30-39'
              WHEN u.age BETWEEN 40 AND 49 THEN '40-49'
              WHEN u.age >= 50 THEN '50+'
              ELSE 'Unknown'
            END as age_group,
            u.knowledge,
            COUNT(*) as count
          FROM users u
          WHERE u.age IS NOT NULL AND u.knowledge IS NOT NULL
          GROUP BY age_group, u.knowledge
          ORDER BY age_group, u.knowledge
        `,
        parameters: {}
      },
      {
        name: 'Knowledge Level Distribution',
        description: 'Analyze knowledge level distribution across all users',
        sqlQuery: `
          SELECT 
            u.knowledge,
            COUNT(*) as total_users,
            ROUND(AVG(u.age), 2) as avg_age,
            MIN(u.age) as min_age,
            MAX(u.age) as max_age
          FROM users u
          WHERE u.knowledge IS NOT NULL
          GROUP BY u.knowledge
          ORDER BY total_users DESC
        `,
        parameters: {}
      }
    ];

    res.json({ templates });

  } catch (error) {
    console.error('Fetch query templates error:', error);
    res.status(500).json({
      error: 'Failed to fetch query templates',
      message: 'An error occurred while fetching query templates'
    });
  }
});

// Get query templates for survey data
router.get('/templates/survey-analysis', async (req, res) => {
  try {
    const templates = [
      {
        name: 'Survey Response Analysis',
        description: 'Analyze survey responses with user demographics',
        sqlQuery: `
          SELECT 
            s.title as survey_title,
            u.age,
            u.knowledge,
            COUNT(de.id) as response_count,
            AVG(CAST(de.data->>'score' AS FLOAT)) as avg_score
          FROM surveys s
          JOIN data_entries de ON s.id = de.survey_id
          JOIN users u ON de.user_id = u.id
          WHERE s.status = 'ACTIVE'
          GROUP BY s.title, u.age, u.knowledge
          ORDER BY s.title, u.age, u.knowledge
        `,
        parameters: {}
      },
      {
        name: 'Survey Participation by Age Group',
        description: 'Analyze survey participation across age groups',
        sqlQuery: `
          SELECT 
            s.title as survey_title,
            CASE 
              WHEN u.age < 20 THEN 'Under 20'
              WHEN u.age BETWEEN 20 AND 29 THEN '20-29'
              WHEN u.age BETWEEN 30 AND 39 THEN '30-39'
              WHEN u.age BETWEEN 40 AND 49 THEN '40-49'
              WHEN u.age >= 50 THEN '50+'
              ELSE 'Unknown'
            END as age_group,
            COUNT(DISTINCT de.user_id) as unique_participants,
            COUNT(de.id) as total_responses
          FROM surveys s
          JOIN data_entries de ON s.id = de.survey_id
          JOIN users u ON de.user_id = u.id
          WHERE s.status = 'ACTIVE'
          GROUP BY s.title, age_group
          ORDER BY s.title, age_group
        `,
        parameters: {}
      }
    ];

    res.json({ templates });

  } catch (error) {
    console.error('Fetch survey query templates error:', error);
    res.status(500).json({
      error: 'Failed to fetch survey query templates',
      message: 'An error occurred while fetching survey query templates'
    });
  }
});

// Helper function to sanitize SQL queries
function sanitizeSQLQuery(query) {
  const forbiddenKeywords = [
    'DROP', 'DELETE', 'TRUNCATE', 'ALTER', 'CREATE', 'INSERT', 'UPDATE',
    'GRANT', 'REVOKE', 'EXEC', 'EXECUTE', 'xp_', 'sp_'
  ];

  const upperQuery = query.toUpperCase();
  
  // Check for forbidden keywords
  for (const keyword of forbiddenKeywords) {
    if (upperQuery.includes(keyword)) {
      return null;
    }
  }

  // Only allow SELECT queries
  if (!upperQuery.trim().startsWith('SELECT')) {
    return null;
  }

  return query;
}

// Helper function to execute SQL queries
async function executeSQLQuery(sqlQuery, parameters, user) {
  try {
    // For demonstration, we'll use Prisma's raw query capabilities
    // In a real implementation, you might want to use a more sophisticated SQL engine
    
    // This is a simplified implementation - in production, you'd want:
    // 1. Better SQL parsing and validation
    // 2. Query optimization
    // 3. Result caching
    // 4. Rate limiting per user
    // 5. Query timeout handling

    const result = await prisma.$queryRawUnsafe(sqlQuery, ...Object.values(parameters || {}));
    return result;

  } catch (error) {
    console.error('SQL execution error:', error);
    throw new Error(`SQL execution failed: ${error.message}`);
  }
}

module.exports = router;
