const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@survey.com' },
    update: {},
    create: {
      email: 'admin@survey.com',
      username: 'admin',
      firstName: 'Admin',
      lastName: 'User',
      password: adminPassword,
      role: 'ADMIN',
      age: 35,
      knowledge: 'ADVANCED'
    }
  });

  console.log('✅ Admin user created:', admin.email);

  // Create sample students
  const students = [
    {
      email: 'john.doe@student.com',
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
      password: await bcrypt.hash('student123', 12),
      age: 22,
      knowledge: 'BEGINNER'
    },
    {
      email: 'jane.smith@student.com',
      username: 'janesmith',
      firstName: 'Jane',
      lastName: 'Smith',
      password: await bcrypt.hash('student123', 12),
      age: 25,
      knowledge: 'INTERMEDIATE'
    },
    {
      email: 'mike.johnson@student.com',
      username: 'mikejohnson',
      firstName: 'Mike',
      lastName: 'Johnson',
      password: await bcrypt.hash('student123', 12),
      age: 28,
      knowledge: 'ADVANCED'
    }
  ];

  for (const studentData of students) {
    const student = await prisma.user.upsert({
      where: { email: studentData.email },
      update: {},
      create: studentData
    });
    console.log('✅ Student created:', student.email);
  }

  // Create sample surveys
  const surveys = [
    {
      title: 'Student Learning Preferences Survey',
      description: 'A comprehensive survey to understand student learning preferences and study habits',
      type: 'EDUCATION',
      year: 2024,
      status: 'ACTIVE',
      metadata: {
        questions: [
          'What is your preferred learning style?',
          'How many hours do you study per day?',
          'What subjects do you find most challenging?'
        ],
        categories: ['learning_style', 'study_habits', 'academic_performance']
      }
    },
    {
      title: 'Technology Usage Survey',
      description: 'Survey to understand how students use technology for learning',
      type: 'TECHNOLOGY',
      year: 2024,
      status: 'ACTIVE',
      metadata: {
        questions: [
          'What devices do you use for studying?',
          'How often do you use online learning platforms?',
          'What are your favorite educational apps?'
        ],
        categories: ['device_usage', 'online_learning', 'educational_apps']
      }
    },
    {
      title: 'Career Aspirations Survey',
      description: 'Understanding student career goals and aspirations',
      type: 'CAREER',
      year: 2024,
      status: 'ACTIVE',
      metadata: {
        questions: [
          'What is your dream career?',
          'What skills do you want to develop?',
          'How do you plan to achieve your career goals?'
        ],
        categories: ['career_goals', 'skill_development', 'planning']
      }
    }
  ];

  for (const surveyData of surveys) {
    const survey = await prisma.survey.create({
      data: {
        title: surveyData.title,
        description: surveyData.description,
        type: surveyData.type,
        year: surveyData.year,
        status: surveyData.status
      }
    });
    console.log('✅ Survey created:', survey.title);
  }

  // Create sample data entries
  const allStudents = await prisma.user.findMany({
    where: { role: 'STUDENT' }
  });

  const allSurveys = await prisma.survey.findMany({
    where: { status: 'ACTIVE' }
  });

  // Generate sample data entries
  for (const student of allStudents) {
    for (const survey of allSurveys) {
      // Create 1-3 data entries per student per survey
      const numEntries = Math.floor(Math.random() * 3) + 1;
      
      for (let i = 0; i < numEntries; i++) {
        const dataEntry = await prisma.dataEntry.create({
          data: {
            surveyId: survey.id,
            userId: student.id,
            data: JSON.stringify({
              score: Math.floor(Math.random() * 100) + 1,
              responses: {
                question1: "Sample response 1",
                question2: "Sample response 2",
                question3: "Sample response 3"
              },
              timestamp: new Date().toISOString()
            })
          }
        });
      }
    }
  }

  console.log('✅ Sample data entries created');

  // Create sample queries
  const sampleQueries = [
    {
      sqlQuery: 'SELECT age, knowledge, COUNT(*) as count FROM users WHERE role = \'STUDENT\' GROUP BY age, knowledge ORDER BY age, knowledge',
      parameters: '{}',
      status: 'COMPLETED',
      result: JSON.stringify({ rowCount: 15, executionTime: 45 })
    },
    {
      sqlQuery: 'SELECT s.title, COUNT(de.id) as response_count FROM surveys s LEFT JOIN data_entries de ON s.id = de.survey_id GROUP BY s.title ORDER BY response_count DESC',
      parameters: '{}',
      status: 'COMPLETED',
      result: JSON.stringify({ rowCount: 3, executionTime: 32 })
    }
  ];

  for (const queryData of sampleQueries) {
    const query = await prisma.query.create({
      data: {
        ...queryData,
        userId: admin.id
      }
    });
    console.log('✅ Sample query created:', query.id);
  }

  console.log('🎉 Database seeding completed successfully!');
}

function getRandomResponse(question) {
  const responses = {
    'What is your preferred learning style?': ['Visual', 'Auditory', 'Kinesthetic', 'Reading/Writing'],
    'How many hours do you study per day?': ['1-2 hours', '3-4 hours', '5-6 hours', 'More than 6 hours'],
    'What subjects do you find most challenging?': ['Mathematics', 'Science', 'Literature', 'History', 'Languages'],
    'What devices do you use for studying?': ['Laptop', 'Desktop', 'Tablet', 'Smartphone', 'Multiple devices'],
    'How often do you use online learning platforms?': ['Daily', 'Weekly', 'Monthly', 'Rarely', 'Never'],
    'What are your favorite educational apps?': ['Khan Academy', 'Coursera', 'Duolingo', 'Quizlet', 'YouTube'],
    'What is your dream career?': ['Software Engineer', 'Doctor', 'Teacher', 'Business Owner', 'Artist', 'Scientist'],
    'What skills do you want to develop?': ['Programming', 'Communication', 'Leadership', 'Creativity', 'Analytical thinking'],
    'How do you plan to achieve your career goals?': ['Further education', 'Internships', 'Networking', 'Self-study', 'Mentorship']
  };

  const questionResponses = responses[question] || ['Yes', 'No', 'Maybe', 'Not sure'];
  return questionResponses[Math.floor(Math.random() * questionResponses.length)];
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
