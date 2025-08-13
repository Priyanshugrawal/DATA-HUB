import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  Edit, 
  Eye, 
  Calendar,
  User,
  BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';

const DataList = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [surveyFilter, setSurveyFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  const { data: dataEntries, isLoading, error } = useQuery(
    ['data-entries', searchTerm, surveyFilter, dateFilter],
    async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (surveyFilter !== 'all') params.append('surveyId', surveyFilter);
      if (dateFilter !== 'all') params.append('date', dateFilter);

      const response = await fetch(`/api/data?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch data entries');
      return response.json();
    }
  );

  const { data: surveys } = useQuery(
    ['surveys'],
    async () => {
      const response = await fetch('/api/surveys');
      if (!response.ok) throw new Error('Failed to fetch surveys');
      return response.json();
    }
  );

  const deleteMutation = useMutation(
    async (entryId) => {
      const response = await fetch(`/api/data/${entryId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete data entry');
    },
    {
      onSuccess: () => {
        toast.success('Data entry deleted successfully');
        queryClient.invalidateQueries(['data-entries']);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }
  );

  const handleDelete = (entryId) => {
    if (window.confirm('Are you sure you want to delete this data entry?')) {
      deleteMutation.mutate(entryId);
    }
  };

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (surveyFilter !== 'all') params.append('surveyId', surveyFilter);
      if (dateFilter !== 'all') params.append('date', dateFilter);
      params.append('format', format);

      const response = await fetch(`/api/data/export?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to export data');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `data-entries.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success(`Data exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Error loading data entries: {error.message}</p>
      </div>
    );
  }

  const filteredEntries = dataEntries?.filter((entry) => {
    const matchesSearch = 
      entry.data?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.data?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.survey?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSurvey = surveyFilter === 'all' || entry.surveyId.toString() === surveyFilter;
    const matchesDate = dateFilter === 'all' || 
      new Date(entry.createdAt).toDateString() === new Date(dateFilter).toDateString();
    
    return matchesSearch && matchesSurvey && matchesDate;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Data Entries</h1>
        {user?.role === 'ADMIN' && dataEntries?.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => handleExport('json')}
              className="btn-secondary flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="btn-secondary flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search entries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <select
              value={surveyFilter}
              onChange={(e) => setSurveyFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">All Surveys</option>
              {surveys?.map((survey) => (
                <option key={survey.id} value={survey.id}>
                  {survey.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">All Dates</option>
              <option value={new Date().toISOString().split('T')[0]}>Today</option>
              <option value={new Date(Date.now() - 24*60*60*1000).toISOString().split('T')[0]}>Yesterday</option>
              <option value={new Date(Date.now() - 7*24*60*60*1000).toISOString().split('T')[0]}>Last Week</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                setSearchTerm('');
                setSurveyFilter('all');
                setDateFilter('all');
              }}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Data Entries Table */}
      {filteredEntries?.length === 0 ? (
        <div className="text-center py-12">
          <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No data entries found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || surveyFilter !== 'all' || dateFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'No data entries have been submitted yet'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entry
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Survey
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Submitted By
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredEntries?.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {entry.data?.name || 'Anonymous'}
                      </div>
                      <div className="text-sm text-gray-500">
                        Age: {entry.data?.age || 'N/A'} | Knowledge: {entry.data?.knowledge || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {entry.survey?.title || 'Unknown Survey'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {entry.survey?.type || 'General'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm text-gray-900">
                          {entry.user?.name || 'Unknown User'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm text-gray-900">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            // Show entry details in a modal or navigate to detail page
                            alert(JSON.stringify(entry.data, null, 2));
                          }}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        
                        {(user?.role === 'ADMIN' || entry.userId === user?.id) && (
                          <>
                            <button
                              onClick={() => {
                                // Navigate to edit page or show edit modal
                                alert('Edit functionality would go here');
                              }}
                              className="text-gray-600 hover:text-gray-900"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(entry.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataList;
