import React, { useState } from 'react';

const RequestAccess = ({ file, staffId, onClose, onSuccess }) => {
  const [managerId, setManagerId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/request_access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          staff_id: staffId,
          manager_id: file.owner_id,
          file_name: file.file_name
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onSuccess();
      } else {
        setError(data.error || 'Failed to submit request');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Request Access</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>File Name</label>
            <input
              type="text"
              value={file.file_name}
              readOnly
              className="form-group input"
            />
          </div>
          <div className="form-group">
            <label>File Owner</label>
            <input
              type="text"
              value={file.owner_name}
              readOnly
              className="form-group input"
            />
          </div>
          <div className="form-group">
            <button type="submit" disabled={isLoading}>
              {isLoading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequestAccess;