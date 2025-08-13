# Stathon - Student Management System

A full-stack student management system with real-time features, SQL querying capabilities, and comprehensive analytics.

## Features

- **Authentication System**: Student and Admin login panels
- **Data Entry Panel**: Submit and manage survey responses
- **Data Filtering Panel**: Advanced filtering and search capabilities
- **SQL Query Builder**: Execute custom SQL queries with predefined templates
- **Real-time Updates**: Live data updates using Socket.io
- **Analytics Dashboard**: Age and knowledge distribution analysis
- **Export Functionality**: Export data in JSON and CSV formats

## Tech Stack

### Backend
- Node.js with Express.js
- PostgreSQL database with Prisma ORM
- JWT authentication
- Socket.io for real-time features
- bcryptjs for password hashing
- express-validator for input validation

### Frontend
- React with TypeScript
- React Router for navigation
- React Query for server state management
- Socket.io client for real-time communication
- Tailwind CSS for styling
- Recharts for data visualization

## Quick Start

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn package manager

### Installation

1. **Clone and install dependencies:**
   ```bash
   npm run install-all
   ```

2. **Set up environment variables:**
   ```bash
   # Copy the example environment file
   cp backend/env.example backend/.env
   
   # Edit backend/.env with your database credentials
   DATABASE_URL="postgresql://username:password@localhost:5432/stathon"
   JWT_SECRET="your-secret-key"
   ```

3. **Set up the database:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. **Start the application:**
   ```bash
   npm run dev
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Demo Accounts

### Admin Account
- Email: admin@example.com
- Password: admin123

### Student Account
- Email: student@example.com
- Password: student123

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Surveys
- `GET /api/surveys` - Get all surveys
- `GET /api/surveys/:id` - Get survey by ID
- `POST /api/surveys` - Create survey (Admin only)
- `PUT /api/surveys/:id` - Update survey (Admin only)
- `DELETE /api/surveys/:id` - Delete survey (Admin only)

### Data Entries
- `GET /api/data` - Get all data entries
- `GET /api/data/:id` - Get data entry by ID
- `POST /api/data` - Create data entry
- `PUT /api/data/:id` - Update data entry
- `DELETE /api/data/:id` - Delete data entry
- `GET /api/data/export` - Export data (JSON/CSV)

### SQL Queries
- `GET /api/queries` - Get query history
- `POST /api/queries/execute` - Execute SQL query

### Analytics
- `GET /api/analytics/age-distribution` - Age distribution
- `GET /api/analytics/knowledge-distribution` - Knowledge distribution
- `GET /api/analytics/combined-distribution` - Combined analysis
- `GET /api/analytics/dashboard` - Dashboard summary

## SQL Query Examples

### Age Distribution
```sql
SELECT 
  age,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM "User" WHERE role = 'STUDENT'), 2) as percentage
FROM "User" 
WHERE role = 'STUDENT' 
GROUP BY age 
ORDER BY age;
```

### Knowledge Level Distribution
```sql
SELECT 
  knowledge,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM "User" WHERE role = 'STUDENT'), 2) as percentage
FROM "User" 
WHERE role = 'STUDENT' 
GROUP BY knowledge 
ORDER BY knowledge;
```

## Project Structure

```
stathon/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── routes/
│   │   ├── auth.js
│   │   ├── surveys.js
│   │   ├── data.js
│   │   ├── queries.js
│   │   └── analytics.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── scripts/
│   │   └── seed.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── surveys/
│   │   │   ├── data/
│   │   │   └── queries/
│   │   ├── contexts/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
├── package.json
└── README.md
```

## Development

### Running in Development Mode
```bash
npm run dev
```

### Running Backend Only
```bash
npm run server
```

### Running Frontend Only
```bash
npm run client
```

### Database Operations
```bash
# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Generate Prisma client
cd backend && npm run db:generate
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure PostgreSQL is running
   - Check DATABASE_URL in backend/.env
   - Run `npm run db:migrate` to create tables

2. **Port Already in Use**
   - Change ports in backend/.env and frontend/package.json
   - Kill processes using the ports

3. **Module Not Found Errors**
   - Run `npm run install-all` to install all dependencies
   - Clear node_modules and reinstall if needed

4. **JWT Token Issues**
   - Ensure JWT_SECRET is set in backend/.env
   - Clear browser localStorage if needed

## License

ISC License
