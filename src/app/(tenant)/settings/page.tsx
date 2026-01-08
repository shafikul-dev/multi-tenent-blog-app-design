'use client';

import { useState } from 'react';
import { useTenant, useHasPermission } from '@/lib/tenant';
import { updateTenantSettings } from './actions';

export default function SettingsPage() {
  const { tenant, membership } = useTenant();
  const canEdit = useHasPermission('admin');
  
  const [name, setName] = useState(tenant.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canEdit || !membership?.userId) return;
    
    setSaving(true);
    setMessage('');
    
    try {
      await updateTenantSettings({ name }, membership.userId);
      setMessage('Settings saved successfully!');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        Tenant Settings
      </h1>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            General Settings
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage your organization&apos;s basic information
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Subdomain (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Subdomain
            </label>
            <div className="mt-1">
              <input
                type="text"
                value={tenant.slug}
                disabled
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-500">
                Your subdomain cannot be changed
              </p>
            </div>
          </div>

          {/* Organization Name */}
          <div>
            <label 
              htmlFor="name" 
              className="block text-sm font-medium text-gray-700"
            >
              Organization Name
            </label>
            <div className="mt-1">
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canEdit}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>

          {/* Role Display */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Your Role
            </label>
            <div className="mt-1">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800 capitalize">
                {membership?.role || 'Unknown'}
              </span>
            </div>
          </div>

          {/* Message */}
          {message && (
            <div 
              className={`p-3 rounded-md text-sm ${
                message.includes('success') 
                  ? 'bg-green-50 text-green-700' 
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {message}
            </div>
          )}

          {/* Submit Button */}
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          {!canEdit && (
            <p className="text-sm text-amber-600">
              You need admin or owner permissions to edit settings.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
