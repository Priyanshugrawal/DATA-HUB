import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Calendar, 
  Users, 
  BarChart3, 
  FileText,
  Download,
  Eye,
  EyeOff
} from 'lucide-react';
import toast from 'react-hot-toast';

const SurveyDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showData, setShowData] = useState(false);

  const { data: survey, isLoading, error } = useQuery(
    ['survey', id],
    async () => {
      const response = await fetch(`/api/surveys/${id}`);
      if (!response.ok) throw new Error('Failed to fetch survey');
      return response.json();
    }
  );

  const { data: dataEntries } = useQuery(
    ['survey-data', id],
    async () => {
      const response = await fetch(`/api/data?surveyId=${id}`);
      if (!response.ok) throw new Error('Failed to fetch data entries');
      return response.json();
    },
    { enabled: !!survey }
  );

  const deleteMutation = useMutation(
    async () => {
      const response = await fetch(`/api/surveys/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete survey');
    },
    {
      onSuccess: () => {
        toast.success('Survey deleted successfully');
        navigate('/surveys');
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }
  );

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this survey? This action cannot be undone.')) {
      deleteMutation.mutate();
    }
  };

  const handleExportData = async (format) => {
    try {
      const response = await fetch(`/api/data/export?surveyId=${id}&format=${format}`);
      if (!response.ok) throw new Error('Failed to export data');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `survey-${id}-data.${format}`;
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
        <p className="text-red-600">Error loading survey: {error.message}</p>
        <Link to="/surveys" className="text-indigo-600 hover:text-indigo-500">
          Back to Surveys
        </Link>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Survey not found</p>
        <Link to="/surveys" className="text-indigo-600 hover:text-indigo-500">
          Back to Surveys
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            to="/surveys"
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Surveys
          </Link>
        </div>

        {user?.role === 'ADMIN' && (
          <div className="flex gap-2">
            <Link
              to={`/surveys/${id}/edit`}
              className="btn-secondary flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit Survey
            </Link>
            <button
              onClick={handleDelete}
              disabled={deleteMutation.isLoading}
              className="btn-danger flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              {deleteMutation.isLoading ? 'Deleting...' : 'Delete Survey'}
            </button>
          </div>
        )}
      </div>

      {/* Survey Details */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {survey.title}
            </h1>
            <p className="text-gray-600 text-lg">
              {survey.description}
            </p>
          </div>
          <span className={`px-3 py-1 text-sm font-medium rounded-full ${
            survey.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
            survey.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-800' :
            survey.status === 'COMPLETED' ? 'bg-blue-100 text-blue-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {survey.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-900">Created</p>
              <p className="text-sm text-gray-500">
                {new Date(survey.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-900">Responses</p>
              <p className="text-sm text-gray-500">
                {dataEntries?.length || 0} entries
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-900">Type</p>
              <p className="text-sm text-gray-500 capitalize">
                {survey.type?.toLowerCase() || 'General'}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Survey Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-700">Year</p>
              <p className="text-sm text-gray-900">{survey.year}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Last Updated</p>
              <p className="text-sm text-gray-900">
                {new Date(survey.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Data Entries Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Data Entries</h2>
            <div className="flex gap-2">
              {user?.role === 'ADMIN' && dataEntries?.length > 0 && (
                <>
                  <button
                    onClick={() => handleExportData('json')}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export JSON
                  </button>
                  <button
                    onClick={() => handleExportData('csv')}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </button>
                </>
              )}
              <button
                onClick={() => setShowData(!showData)}
                className="btn-secondary flex items-center gap-2"
              >
                {showData ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showData ? 'Hide Data' : 'Show Data'}
              </button>
            </div>
          </div>
        </div>

        {showData && (
          <div className="p-6">
            {dataEntries?.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No data entries</h3>
                <p className="mt-1 text-sm text-gray-500">
                  No responses have been submitted for this survey yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {dataEntries?.map((entry, index) => (
                  <div key={entry.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">
                        Entry #{index + 1}
                      </h4>
                      <span className="text-sm text-gray-500">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded p-3">
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                        {JSON.stringify(entry.data, null, 2)}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SurveyDetail;
