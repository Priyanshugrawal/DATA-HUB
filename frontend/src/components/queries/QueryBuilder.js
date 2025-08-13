import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Play, 
  Save, 
  History, 
  Database, 
  Code, 
  Download,
  Copy,
  Check,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const QueryBuilder = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [sqlQuery, setSqlQuery] = useState('');
  const [queryName, setQueryName] = useState('');
  const [queryDescription, setQueryDescription] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const { data: queryHistory } = useQuery(
    ['query-history'],
    async () => {
      const response = await fetch('/api/queries');
      if (!response.ok) throw new Error('Failed to fetch query history');
      return response.json();
    }
  );

  const executeMutation = useMutation(
    async ({ query, name, description }) => {
      const response = await fetch('/api/queries/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          name,
          description,
        }),
      });
      if (!response.ok) throw new Error('Failed to execute query');
      return response.json();
    },
    {
      onSuccess: (data) => {
        setResults(data.result);
        setError(null);
        toast.success('Query executed successfully');
        queryClient.invalidateQueries(['query-history']);
      },
      onError: (error) => {
        setError(error.message);
        setResults(null);
        toast.error('Query execution failed');
      },
    }
  );

  const handleExecute = () => {
    if (!sqlQuery.trim()) {
      toast.error('Please enter a SQL query');
      return;
    }

    setIsExecuting(true);
    executeMutation.mutate({
      query: sqlQuery,
      name: queryName,
      description: queryDescription,
    }, {
      onSettled: () => {
        setIsExecuting(false);
      },
    });
  };

  const handleSaveQuery = () => {
    if (!sqlQuery.trim()) {
      toast.error('Please enter a SQL query');
      return;
    }

    if (!queryName.trim()) {
      toast.error('Please enter a query name');
      return;
    }

    // Save query to history
    executeMutation.mutate({
      query: sqlQuery,
      name: queryName,
      description: queryDescription,
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const exportResults = (format) => {
    if (!results) return;

    let content = '';
    let filename = 'query-results';

    if (format === 'json') {
      content = JSON.stringify(results, null, 2);
      filename += '.json';
    } else if (format === 'csv') {
      if (results.length > 0) {
        const headers = Object.keys(results[0]);
        const csvContent = [
          headers.join(','),
          ...results.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
        ].join('\n');
        content = csvContent;
      }
      filename += '.csv';
    }

    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    toast.success(`Results exported as ${format.toUpperCase()}`);
  };

  const predefinedQueries = [
    {
      name: 'Age Distribution',
      description: 'Get distribution of students by age',
      query: `SELECT 
  age,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM "User" WHERE role = 'STUDENT'), 2) as percentage
FROM "User" 
WHERE role = 'STUDENT' 
GROUP BY age 
ORDER BY age;`
    },
    {
      name: 'Knowledge Level Distribution',
      description: 'Get distribution of students by knowledge level',
      query: `SELECT 
  knowledge,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM "User" WHERE role = 'STUDENT'), 2) as percentage
FROM "User" 
WHERE role = 'STUDENT' 
GROUP BY knowledge 
ORDER BY knowledge;`
    },
    {
      name: 'Age and Knowledge Combined',
      description: 'Get distribution by age and knowledge level',
      query: `SELECT 
  age,
  knowledge,
  COUNT(*) as count
FROM "User" 
WHERE role = 'STUDENT' 
GROUP BY age, knowledge 
ORDER BY age, knowledge;`
    },
    {
      name: 'Survey Responses Count',
      description: 'Get count of responses for each survey',
      query: `SELECT 
  s.title as survey_title,
  COUNT(de.id) as response_count
FROM "Survey" s
LEFT JOIN "DataEntry" de ON s.id = de.surveyId
GROUP BY s.id, s.title
ORDER BY response_count DESC;`
    },
    {
      name: 'Recent Data Entries',
      description: 'Get recent data entries with user information',
      query: `SELECT 
  de.id,
  de.data,
  de."createdAt",
  u.name as user_name,
  s.title as survey_title
FROM "DataEntry" de
JOIN "User" u ON de.userId = u.id
JOIN "Survey" s ON de.surveyId = s.id
ORDER BY de."createdAt" DESC
LIMIT 10;`
    }
  ];

  const loadPredefinedQuery = (query) => {
    setSqlQuery(query.query);
    setQueryName(query.name);
    setQueryDescription(query.description);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">SQL Query Builder</h1>
        <div className="flex gap-2">
          {results && (
            <>
              <button
                onClick={() => exportResults('json')}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </button>
              <button
                onClick={() => exportResults('csv')}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Query Editor */}
        <div className="lg:col-span-2 space-y-6">
          {/* Query Form */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Query Name (Optional)
                </label>
                <input
                  type="text"
                  value={queryName}
                  onChange={(e) => setQueryName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter a name for this query"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={queryDescription}
                  onChange={(e) => setQueryDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter a description for this query"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  SQL Query
                </label>
                <div className="relative">
                  <textarea
                    value={sqlQuery}
                    onChange={(e) => setSqlQuery(e.target.value)}
                    rows={12}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                    placeholder="Enter your SQL query here..."
                  />
                  <button
                    onClick={() => copyToClipboard(sqlQuery)}
                    className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleExecute}
                  disabled={isExecuting || !sqlQuery.trim()}
                  className="btn-primary flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  {isExecuting ? 'Executing...' : 'Execute Query'}
                </button>
                <button
                  onClick={handleSaveQuery}
                  disabled={!sqlQuery.trim() || !queryName.trim()}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Query
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <h3 className="text-sm font-medium text-red-800">Query Error</h3>
              </div>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
          )}

          {results && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Query Results</h3>
                <p className="text-sm text-gray-500">
                  {results.length} row{results.length !== 1 ? 's' : ''} returned
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {results.length > 0 && Object.keys(results[0]).map((key) => (
                        <th key={key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {results.map((row, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        {Object.values(row).map((value, cellIndex) => (
                          <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {value !== null && value !== undefined ? String(value) : 'NULL'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Predefined Queries */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <Database className="h-5 w-5" />
              Predefined Queries
            </h3>
            <div className="space-y-3">
              {predefinedQueries.map((query, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-3">
                  <h4 className="font-medium text-gray-900 text-sm mb-1">
                    {query.name}
                  </h4>
                  <p className="text-gray-600 text-xs mb-2">
                    {query.description}
                  </p>
                  <button
                    onClick={() => loadPredefinedQuery(query)}
                    className="text-indigo-600 hover:text-indigo-500 text-xs font-medium"
                  >
                    Load Query
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Query History */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent Queries
            </h3>
            {queryHistory?.length === 0 ? (
              <p className="text-gray-500 text-sm">No recent queries</p>
            ) : (
              <div className="space-y-3">
                {queryHistory?.slice(0, 5).map((query) => (
                  <div key={query.id} className="border border-gray-200 rounded-lg p-3">
                    <h4 className="font-medium text-gray-900 text-sm mb-1">
                      {query.name || 'Unnamed Query'}
                    </h4>
                    <p className="text-gray-600 text-xs mb-2">
                      {query.description || 'No description'}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 text-xs">
                        {new Date(query.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        onClick={() => {
                          setSqlQuery(query.query);
                          setQueryName(query.name || '');
                          setQueryDescription(query.description || '');
                        }}
                        className="text-indigo-600 hover:text-indigo-500 text-xs font-medium"
                      >
                        Load
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Database Schema Info */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <Code className="h-5 w-5" />
              Database Schema
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <h4 className="font-medium text-gray-900">User</h4>
                <p className="text-gray-600 text-xs">id, name, email, age, knowledge, role, createdAt</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Survey</h4>
                <p className="text-gray-600 text-xs">id, title, description, type, year, status, createdAt</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">DataEntry</h4>
                <p className="text-gray-600 text-xs">id, surveyId, userId, data, createdAt</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QueryBuilder;
