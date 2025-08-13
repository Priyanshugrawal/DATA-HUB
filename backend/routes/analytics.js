const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireStudent } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get age distribution analytics
router.get('/age-distribution', requireStudent, async (req, res) => {
  try {
    const { surveyId, groupBy = 'age' } = req.query;

    let query = '';
    let parameters = {};

    if (surveyId) {
      // Age distribution for specific survey
      query = `
        SELECT 
          u.age,
          COUNT(DISTINCT u.id) as user_count,
          COUNT(de.id) as response_count,
          ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
        FROM users u
        LEFT JOIN data_entries de ON u.id = de.user_id AND de.survey_id = $1
        WHERE u.age IS NOT NULL
        GROUP BY u.age
        ORDER BY u.age
      `;
      parameters = [surveyId];
    } else {
      // Overall age distribution
      query = `
        SELECT 
          u.age,
          COUNT(*) as user_count,
          COUNT(de.id) as total_responses,
          ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
        FROM users u
        LEFT JOIN data_entries de ON u.id = de.user_id
        WHERE u.age IS NOT NULL
        GROUP BY u.age
        ORDER BY u.age
      `;
    }

    const ageDistribution = await prisma.$queryRawUnsafe(query, ...parameters);

    // Calculate age groups
    const ageGroups = {
      'Under 20': 0,
      '20-29': 0,
      '30-39': 0,
      '40-49': 0,
      '50+': 0
    };

    ageDistribution.forEach(row => {
      const age = parseInt(row.age);
      if (age < 20) ageGroups['Under 20'] += parseInt(row.user_count);
      else if (age < 30) ageGroups['20-29'] += parseInt(row.user_count);
      else if (age < 40) ageGroups['30-39'] += parseInt(row.user_count);
      else if (age < 50) ageGroups['40-49'] += parseInt(row.user_count);
      else ageGroups['50+'] += parseInt(row.user_count);
    });

    // Store analytics data
    await prisma.analytics.create({
      data: {
        type: 'AGE_DISTRIBUTION',
        data: {
          detailed: ageDistribution,
          grouped: ageGroups,
          surveyId: surveyId || null
        },
        filters: { surveyId, groupBy }
      }
    });

    res.json({
      ageDistribution: {
        detailed: ageDistribution,
        grouped: ageGroups,
        summary: {
          totalUsers: ageDistribution.reduce((sum, row) => sum + parseInt(row.user_count), 0),
          totalResponses: ageDistribution.reduce((sum, row) => sum + parseInt(row.response_count || row.total_responses), 0),
          averageAge: ageDistribution.reduce((sum, row) => sum + (parseInt(row.age) * parseInt(row.user_count)), 0) / 
                     ageDistribution.reduce((sum, row) => sum + parseInt(row.user_count), 0)
        }
      }
    });

  } catch (error) {
    console.error('Age distribution analytics error:', error);
    res.status(500).json({
      error: 'Failed to generate age distribution analytics',
      message: 'An error occurred while generating age distribution analytics'
    });
  }
});

// Get knowledge distribution analytics
router.get('/knowledge-distribution', requireStudent, async (req, res) => {
  try {
    const { surveyId, includeAge = false } = req.query;

    let query = '';
    let parameters = {};

    if (surveyId) {
      // Knowledge distribution for specific survey
      if (includeAge === 'true') {
        query = `
          SELECT 
            u.knowledge,
            u.age,
            COUNT(DISTINCT u.id) as user_count,
            COUNT(de.id) as response_count,
            ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
          FROM users u
          LEFT JOIN data_entries de ON u.id = de.user_id AND de.survey_id = $1
          WHERE u.knowledge IS NOT NULL
          GROUP BY u.knowledge, u.age
          ORDER BY u.knowledge, u.age
        `;
      } else {
        query = `
          SELECT 
            u.knowledge,
            COUNT(DISTINCT u.id) as user_count,
            COUNT(de.id) as response_count,
            ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score,
            ROUND(AVG(u.age), 2) as avg_age
          FROM users u
          LEFT JOIN data_entries de ON u.id = de.user_id AND de.survey_id = $1
          WHERE u.knowledge IS NOT NULL
          GROUP BY u.knowledge
          ORDER BY u.knowledge
        `;
      }
      parameters = [surveyId];
    } else {
      // Overall knowledge distribution
      if (includeAge === 'true') {
        query = `
          SELECT 
            u.knowledge,
            u.age,
            COUNT(*) as user_count,
            COUNT(de.id) as total_responses,
            ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
          FROM users u
          LEFT JOIN data_entries de ON u.id = de.user_id
          WHERE u.knowledge IS NOT NULL
          GROUP BY u.knowledge, u.age
          ORDER BY u.knowledge, u.age
        `;
      } else {
        query = `
          SELECT 
            u.knowledge,
            COUNT(*) as user_count,
            COUNT(de.id) as total_responses,
            ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score,
            ROUND(AVG(u.age), 2) as avg_age
          FROM users u
          LEFT JOIN data_entries de ON u.id = de.user_id
          WHERE u.knowledge IS NOT NULL
          GROUP BY u.knowledge
          ORDER BY u.knowledge
        `;
      }
    }

    const knowledgeDistribution = await prisma.$queryRawUnsafe(query, ...parameters);

    // Group by knowledge level if age is included
    let groupedData = {};
    if (includeAge === 'true') {
      knowledgeDistribution.forEach(row => {
        if (!groupedData[row.knowledge]) {
          groupedData[row.knowledge] = {
            totalUsers: 0,
            totalResponses: 0,
            ageDistribution: {}
          };
        }
        groupedData[row.knowledge].totalUsers += parseInt(row.user_count);
        groupedData[row.knowledge].totalResponses += parseInt(row.response_count || row.total_responses);
        groupedData[row.knowledge].ageDistribution[row.age] = parseInt(row.user_count);
      });
    }

    // Store analytics data
    await prisma.analytics.create({
      data: {
        type: 'KNOWLEDGE_DISTRIBUTION',
        data: {
          detailed: knowledgeDistribution,
          grouped: includeAge === 'true' ? groupedData : null,
          surveyId: surveyId || null
        },
        filters: { surveyId, includeAge }
      }
    });

    res.json({
      knowledgeDistribution: {
        detailed: knowledgeDistribution,
        grouped: includeAge === 'true' ? groupedData : null,
        summary: {
          totalUsers: knowledgeDistribution.reduce((sum, row) => sum + parseInt(row.user_count), 0),
          totalResponses: knowledgeDistribution.reduce((sum, row) => sum + parseInt(row.response_count || row.total_responses), 0),
          levels: knowledgeDistribution.map(row => row.knowledge)
        }
      }
    });

  } catch (error) {
    console.error('Knowledge distribution analytics error:', error);
    res.status(500).json({
      error: 'Failed to generate knowledge distribution analytics',
      message: 'An error occurred while generating knowledge distribution analytics'
    });
  }
});

// Get combined age and knowledge distribution
router.get('/combined-distribution', requireStudent, async (req, res) => {
  try {
    const { surveyId } = req.query;

    let query = '';
    let parameters = {};

    if (surveyId) {
      query = `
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
          COUNT(DISTINCT u.id) as user_count,
          COUNT(de.id) as response_count,
          ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
        FROM users u
        LEFT JOIN data_entries de ON u.id = de.user_id AND de.survey_id = $1
        WHERE u.age IS NOT NULL AND u.knowledge IS NOT NULL
        GROUP BY age_group, u.knowledge
        ORDER BY age_group, u.knowledge
      `;
      parameters = [surveyId];
    } else {
      query = `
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
          COUNT(*) as user_count,
          COUNT(de.id) as total_responses,
          ROUND(AVG(CAST(de.data->>'score' AS FLOAT)), 2) as avg_score
        FROM users u
        LEFT JOIN data_entries de ON u.id = de.user_id
        WHERE u.age IS NOT NULL AND u.knowledge IS NOT NULL
        GROUP BY age_group, u.knowledge
        ORDER BY age_group, u.knowledge
      `;
    }

    const combinedDistribution = await prisma.$queryRawUnsafe(query, ...parameters);

    // Create matrix for visualization
    const ageGroups = ['Under 20', '20-29', '30-39', '40-49', '50+'];
    const knowledgeLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
    
    const matrix = {};
    ageGroups.forEach(ageGroup => {
      matrix[ageGroup] = {};
      knowledgeLevels.forEach(level => {
        matrix[ageGroup][level] = 0;
      });
    });

    combinedDistribution.forEach(row => {
      if (matrix[row.age_group] && matrix[row.age_group][row.knowledge] !== undefined) {
        matrix[row.age_group][row.knowledge] = parseInt(row.user_count);
      }
    });

    // Store analytics data
    await prisma.analytics.create({
      data: {
        type: 'SURVEY_STATS',
        data: {
          detailed: combinedDistribution,
          matrix: matrix,
          surveyId: surveyId || null
        },
        filters: { surveyId }
      }
    });

    res.json({
      combinedDistribution: {
        detailed: combinedDistribution,
        matrix: matrix,
        summary: {
          totalUsers: combinedDistribution.reduce((sum, row) => sum + parseInt(row.user_count), 0),
          totalResponses: combinedDistribution.reduce((sum, row) => sum + parseInt(row.response_count || row.total_responses), 0),
          ageGroups: ageGroups,
          knowledgeLevels: knowledgeLevels
        }
      }
    });

  } catch (error) {
    console.error('Combined distribution analytics error:', error);
    res.status(500).json({
      error: 'Failed to generate combined distribution analytics',
      message: 'An error occurred while generating combined distribution analytics'
    });
  }
});

// Get real-time analytics dashboard
router.get('/dashboard', requireStudent, async (req, res) => {
  try {
    const { surveyId } = req.query;

    // Get recent analytics data
    const recentAnalytics = await prisma.analytics.findMany({
      where: {
        type: {
          in: ['AGE_DISTRIBUTION', 'KNOWLEDGE_DISTRIBUTION', 'SURVEY_STATS']
        },
        ...(surveyId && { filters: { path: ['surveyId'], equals: surveyId } })
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Get user activity stats
    const userStats = await prisma.user.aggregate({
      _count: { id: true },
      _avg: { age: true }
    });

    // Get survey participation stats
    const surveyStats = await prisma.survey.aggregate({
      _count: { id: true },
      where: { status: 'ACTIVE' }
    });

    // Get recent data entries
    const recentEntries = await prisma.dataEntry.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        },
        survey: {
          select: {
            title: true
          }
        }
      }
    });

    // Get recent queries
    const recentQueries = await prisma.query.findMany({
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
      dashboard: {
        recentAnalytics,
        stats: {
          totalUsers: userStats._count.id,
          averageAge: userStats._avg.age,
          activeSurveys: surveyStats._count.id
        },
        recentActivity: {
          entries: recentEntries,
          queries: recentQueries
        }
      }
    });

  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      error: 'Failed to generate dashboard analytics',
      message: 'An error occurred while generating dashboard analytics'
    });
  }
});

// Get analytics history
router.get('/history', requireStudent, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      type, 
      startDate, 
      endDate 
    } = req.query;

    const skip = (page - 1) * limit;
    const where = {};

    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const analytics = await prisma.analytics.findMany({
      where,
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' }
    });

    const total = await prisma.analytics.count({ where });

    res.json({
      analytics,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Analytics history error:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics history',
      message: 'An error occurred while fetching analytics history'
    });
  }
});

module.exports = router;
