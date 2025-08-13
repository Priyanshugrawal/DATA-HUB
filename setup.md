# Survey Data API Gateway - Setup Guide

This guide will help you set up and run the Survey Data API Gateway project.

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL database
- Git

## Quick Start

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install all dependencies (backend + frontend)
npm run install-all
```

### 2. Database Setup

1. **Install PostgreSQL** if you haven't already
2. **Create a database**:
   ```sql
   CREATE DATABASE survey_data_gateway;
   ```

3. **Set up environment variables**:
   ```bash
   # Copy the example environment file
   cp backend/env.example backend/.env
   
   # Edit the .env file with your database credentials
   DATABASE_URL="postgresql://username:password@localhost:5432/survey_data_gateway"
   JWT_SECRET="your-super-secret-jwt-key-here-make-it-long-and-random"
   ```

### 3. Database Migration and Seeding

```bash
# Generate Prisma client
cd backend && npm run db:generate

# Run database migrations
npm run db:migrate

# Seed the database with sample data
npm run db:seed
```

### 4. Start the Application

```bash
# Start both backend and frontend (development mode)
npm run dev

# Or start them separately:
# Backend only
npm run server

# Frontend only  
npm run client
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/health

## Demo Accounts

After running the seed script, you can use these demo accounts:

### Admin Account
- **Email**: admin@survey.com
- **Password**: admin123
- **Role**: ADMIN (full access)

### Student Account
- **Email**: john.doe@student.com
- **Password**: student123
- **Role**: STUDENT (limited access)

## Features Overview

### 🔐 Authentication System
- **Student/Admin Login Panel**: Role-based authentication
- **JWT Token Management**: Secure session handling
- **Profile Management**: Update user information

### 📊 Data Management
- **Data Entry Panel**: Add survey responses
- **Data Filtering Panel**: Advanced filtering and search
- **Bulk Operations**: Import/export data

### 🔍 SQL Query System
- **Query Builder**: Visual SQL query interface
- **Query Templates**: Pre-built queries for common analysis
- **Real-time Execution**: Live query processing
- **Age Distribution**: SQL-based age analysis
- **Knowledge Distribution**: SQL-based knowledge level analysis

### 📈 Analytics Dashboard
- **Real-time Analytics**: Live data visualization
- **Age Distribution Charts**: Visual age analysis
- **Knowledge Level Analysis**: Knowledge distribution charts
- **Survey Statistics**: Comprehensive survey metrics

### 🔄 Real-time Features
- **Live Updates**: Real-time data synchronization
- **Socket.io Integration**: WebSocket communication
- **Live Notifications**: Toast notifications for updates

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Surveys
- `GET /api/surveys` - List all surveys
- `POST /api/surveys` - Create new survey (Admin only)
- `GET /api/surveys/:id` - Get survey details
- `PUT /api/surveys/:id` - Update survey (Admin only)
- `DELETE /api/surveys/:id` - Delete survey (Admin only)

### Data Management
- `GET /api/data` - List data entries with filtering
- `POST /api/data` - Create new data entry
- `PUT /api/data/:id` - Update data entry
- `DELETE /api/data/:id` - Delete data entry
- `POST /api/data/bulk` - Bulk data operations (Admin only)
- `GET /api/data/export/:surveyId` - Export data (Admin only)

### Query System
- `GET /api/queries` - Get query history
- `POST /api/queries/execute` - Execute SQL query
- `GET /api/queries/templates/age-distribution` - Age distribution templates
- `GET /api/queries/templates/survey-analysis` - Survey analysis templates

### Analytics
- `GET /api/analytics/age-distribution` - Age distribution analysis
- `GET /api/analytics/knowledge-distribution` - Knowledge distribution analysis
- `GET /api/analytics/combined-distribution` - Combined analysis
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/history` - Analytics history

## SQL Query Examples

### Age Distribution by Knowledge Level
```sql
SELECT 
  u.age,
  u.knowledge,
  COUNT(*) as count,
  ROUND(AVG(u.age), 2) as avg_age
FROM users u
WHERE u.age IS NOT NULL AND u.knowledge IS NOT NULL
GROUP BY u.age, u.knowledge
ORDER BY u.age, u.knowledge
```

### Age Groups Analysis
```sql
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
```

### Survey Response Analysis
```sql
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
```

## Project Structure

```
stathon/
├── backend/                 # Node.js API server
│   ├── routes/             # API route handlers
│   ├── middleware/         # Custom middleware
│   ├── prisma/            # Database schema and migrations
│   ├── scripts/           # Database seeding and utilities
│   └── server.js          # Main server file
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   └── App.js         # Main app component
│   └── public/            # Static assets
├── package.json           # Root package.json
└── README.md             # Project documentation
```

## Development

### Backend Development
```bash
cd backend
npm run dev  # Start with nodemon
npm test     # Run tests
```

### Frontend Development
```bash
cd frontend
npm start    # Start development server
npm test     # Run tests
npm build    # Build for production
```

### Database Development
```bash
cd backend
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run migrations
npm run db:seed      # Seed database
```

## Production Deployment

### Environment Variables
Set these environment variables for production:

```bash
NODE_ENV=production
DATABASE_URL="your-production-database-url"
JWT_SECRET="your-production-jwt-secret"
FRONTEND_URL="your-frontend-url"
```

### Build for Production
```bash
# Build frontend
cd frontend && npm run build

# Start backend in production mode
cd backend && npm start
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check your DATABASE_URL in .env
   - Ensure PostgreSQL is running
   - Verify database exists

2. **Port Already in Use**
   - Change PORT in .env file
   - Kill existing processes on the port

3. **JWT Token Issues**
   - Ensure JWT_SECRET is set
   - Check token expiration

4. **CORS Issues**
   - Verify FRONTEND_URL in .env
   - Check CORS configuration in server.js

### Getting Help

If you encounter issues:
1. Check the console logs
2. Verify all environment variables are set
3. Ensure all dependencies are installed
4. Check database connectivity

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
