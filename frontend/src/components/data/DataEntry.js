import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const DataEntry = () => {
  const { surveyId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dynamicFields, setDynamicFields] = useState([]);

  const { data: survey, isLoading: surveyLoading } = useQuery(
    ['survey', surveyId],
    async () => {
      const response = await fetch(`/api/surveys/${surveyId}`);
      if (!response.ok) throw new Error('Failed to fetch survey');
      return response.json();
    }
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm();

  const createMutation = useMutation(
    async (data) => {
      const response = await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          surveyId: parseInt(surveyId),
          data: data,
        }),
      });
      if (!response.ok) throw new Error('Failed to create data entry');
      return response.json();
    },
    {
      onSuccess: () => {
        toast.success('Data entry created successfully');
        queryClient.invalidateQueries(['survey-data', surveyId]);
        navigate(`/surveys/${surveyId}`);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }
  );

  const addDynamicField = () => {
    const newField = {
      id: Date.now(),
      key: '',
      value: '',
      type: 'text',
    };
    setDynamicFields([...dynamicFields, newField]);
  };

  const removeDynamicField = (id) => {
    setDynamicFields(dynamicFields.filter(field => field.id !== id));
  };

  const updateDynamicField = (id, field, value) => {
    setDynamicFields(dynamicFields.map(f => 
      f.id === id ? { ...f, [field]: value } : f
    ));
  };

  const onSubmit = async (formData) => {
    const data = { ...formData };
    
    // Add dynamic fields to data
    dynamicFields.forEach(field => {
      if (field.key && field.value) {
        data[field.key] = field.value;
      }
    });

    createMutation.mutate(data);
  };

  if (surveyLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Survey not found</p>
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
            to={`/surveys/${surveyId}`}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Survey
          </Link>
        </div>
      </div>

      {/* Survey Info */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Submit Data Entry
        </h1>
        <h2 className="text-lg text-gray-600 mb-4">
          {survey.title}
        </h2>
        <p className="text-gray-600">
          {survey.description}
        </p>
      </div>

      {/* Data Entry Form */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Name
              </label>
              <input
                {...register('name', { required: 'Name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Age
              </label>
              <input
                {...register('age', {
                  required: 'Age is required',
                  min: { value: 1, message: 'Age must be at least 1' },
                  max: { value: 120, message: 'Age must be less than 120' },
                })}
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your age"
              />
              {errors.age && (
                <p className="mt-1 text-sm text-red-600">{errors.age.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Knowledge Level
              </label>
              <select
                {...register('knowledge', { required: 'Knowledge level is required' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select knowledge level</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
                <option value="EXPERT">Expert</option>
              </select>
              {errors.knowledge && (
                <p className="mt-1 text-sm text-red-600">{errors.knowledge.message}</p>
              )}
            </div>
          </div>

          {/* Additional Comments */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Comments
            </label>
            <textarea
              {...register('comments')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Any additional comments or feedback..."
            />
          </div>

          {/* Dynamic Fields */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Additional Fields</h3>
              <button
                type="button"
                onClick={addDynamicField}
                className="btn-secondary flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Field
              </button>
            </div>

            {dynamicFields.length > 0 && (
              <div className="space-y-4">
                {dynamicFields.map((field) => (
                  <div key={field.id} className="flex gap-4 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Field Name
                      </label>
                      <input
                        type="text"
                        value={field.key}
                        onChange={(e) => updateDynamicField(field.id, 'key', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="Enter field name"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Field Type
                      </label>
                      <select
                        value={field.type}
                        onChange={(e) => updateDynamicField(field.id, 'type', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="email">Email</option>
                        <option value="date">Date</option>
                      </select>
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Value
                      </label>
                      <input
                        type={field.type}
                        value={field.value}
                        onChange={(e) => updateDynamicField(field.id, 'value', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="Enter value"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDynamicField(field.id)}
                      className="btn-danger p-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <Link
              to={`/surveys/${surveyId}`}
              className="btn-secondary"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={createMutation.isLoading}
              className="btn-primary flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {createMutation.isLoading ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DataEntry;
