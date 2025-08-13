import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { 
  Users, 
  FileText, 
  Database, 
  BarChart3, 
  Plus, 
  Search,
  TrendingUp,
  Activity
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import LoadingSpinner from '../common/LoadingSpinner';

const Dashboard = () => {
  const { user, isAdmin } = useAuth();
  const { connected } = useSocket();

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery(
    'dashboard',
    async () => {
      const response = await axios.get('/api/analytics/dashboard');
      return response.data.dashboard;
    },
    {
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000
    }
  );

  // Fetch surveys for quick access
  const { data: surveys } = useQuery(
    'surveys-dashboard',
    async () => {
      const response = await axios.get('/api/surveys?limit=5');
      return response.data.surveys;
    }
  );

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div className="text-red-600">Error loading dashboard</div>;

  const stats = dashboardData?.stats || {};
  const recentActivity = dashboardData?.recentActivity || {};

  const quickActions = [
    {
      title: 'Create Survey',
      description: 'Create a new survey',
      icon: Plus,
      href: '/admin',
      color: 'bg-blue-500',
      adminOnly: true
    },
    {
      title: 'Enter Data',
      description: 'Add survey responses',
      icon: Database,
      href: '/surveys',
      color: 'bg-green-500'
    },
    {
      title: 'Run Queries',
      description: 'Execute SQL queries',
      icon: Search,
      href: '/queries',
      color: 'bg-purple-500'
    },
    {
      title: 'View Analytics',
      description: 'Analyze data trends',
      icon: BarChart3,
      href: '/analytics',
      color: 'bg-orange-500'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.firstName || user?.username}!
        </h1>
        <p className="mt-2 text-gray-600">
          Here's what's happening with your survey data today.
        </p>
        <div className="mt-4 flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm text-gray-500">
            {connected ? 'Real-time updates active' : 'Real-time updates disconnected'}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalUsers || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <FileText className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Surveys</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeSurveys || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Database className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Data Entries</p>
              <p className="text-2xl font-bold text-gray-900">
                {recentActivity.entries?.length || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <BarChart3 className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Queries Run</p>
              <p className="text-2xl font-bold text-gray-900">
                {recentActivity.queries?.length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
            </div>
            <div className="p-6 space-y-4">
              {quickActions.map((action) => {
                if (action.adminOnly && !isAdmin) return null;
                
                return (
                  <Link
                    key={action.title}
                    to={action.href}
                    className="flex items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200"
                  >
                    <div className={`p-2 rounded-lg ${action.color} text-white`}>
                      <action.icon className="h-5 w-5" />
                    </div>
                    <div className="ml-4">
                      <h4 className="text-sm font-medium text-gray-900">{action.title}</h4>
                      <p className="text-sm text-gray-500">{action.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {/* Recent Data Entries */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                    <Database className="h-4 w-4 mr-2" />
                    Recent Data Entries
                  </h4>
                  <div className="space-y-2">
                    {recentActivity.entries?.slice(0, 3).map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {entry.user.firstName} {entry.user.lastName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {entry.survey.title}
                          </p>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                    {(!recentActivity.entries || recentActivity.entries.length === 0) && (
                      <p className="text-sm text-gray-500">No recent data entries</p>
                    )}
                  </div>
                </div>

                {/* Recent Queries */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                    <Search className="h-4 w-4 mr-2" />
                    Recent Queries
                  </h4>
                  <div className="space-y-2">
                    {recentActivity.queries?.slice(0, 3).map((query) => (
                      <div key={query.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {query.user.firstName} {query.user.lastName}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {query.sqlQuery.substring(0, 50)}...
                          </p>
                        </div>
                        <div className="ml-4 text-right">
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            query.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                            query.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {query.status}
                          </span>
                        </div>
                      </div>
                    ))}
                    {(!recentActivity.queries || recentActivity.queries.length === 0) && (
                      <p className="text-sm text-gray-500">No recent queries</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Surveys */}
      {surveys && surveys.length > 0 && (
        <div className="mt-8">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Active Surveys</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {surveys.map((survey) => (
                  <Link
                    key={survey.id}
                    to={`/surveys/${survey.id}`}
                    className="block p-4 border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all duration-200"
                  >
                    <h4 className="text-sm font-medium text-gray-900 mb-2">{survey.title}</h4>
                    <p className="text-xs text-gray-500 mb-3">{survey.description}</p>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{survey.type}</span>
                      <span>{survey.year}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
