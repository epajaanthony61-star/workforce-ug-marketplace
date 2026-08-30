import React from 'react';
import { jobsAPI } from '../services/api';

function JobCard({ job, onApply }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getUrgencyColor = (urgency) => {
    switch(urgency) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-green-100 text-green-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">{job.title}</h3>
          <p className="text-sm text-gray-500 mt-1">
            {job.location.district} • {job.location.address}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getUrgencyColor(job.urgency)}`}>
          {job.urgency.toUpperCase()}
        </span>
      </div>

      <p className="text-gray-600 mb-4 line-clamp-2">{job.description}</p>

      <div className="flex flex-wrap gap-2 mb-4">
        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {job.category}
        </span>
        {job.subcategories?.slice(0, 3).map((sub, idx) => (
          <span key={idx} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
            {sub}
          </span>
        ))}
      </div>

      {job.images && job.images.length > 0 && (
        <div className="mb-4">
          <img 
            src={job.images[0]} 
            alt="Job" 
            className="w-full h-48 object-cover rounded-lg"
          />
        </div>
      )}

      {job.milestones && job.milestones.length > 0 && (
        <div className="mb-4">
          <h4 className="font-medium text-gray-700 mb-2">Milestones:</h4>
          <div className="space-y-2">
            {job.milestones.map((milestone, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm">
                <span className="text-gray-600">{milestone.title}</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(milestone.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border-t pt-4 mt-4">
        <div className="flex justify-between items-center mb-4">
          <div>
            <p className="text-sm text-gray-500">Budget</p>
            <p className="text-lg font-bold text-gray-900">
              {formatCurrency(job.budget.amount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Posted</p>
            <p className="text-sm text-gray-700">
              {new Date(job.createdAt).toLocaleDateString('en-UG')}
            </p>
          </div>
        </div>

        {onApply && (
          <button
            onClick={() => onApply(job._id)}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            Apply Now
          </button>
        )}

        {!onApply && (
          <div className="text-center text-sm text-gray-500">
            {job.applications?.length || 0} applications
          </div>
        )}
      </div>
    </div>
  );
}

export default JobCard;
