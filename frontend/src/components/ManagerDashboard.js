import React, { useState, useEffect } from 'react';
import StoreData from './StoreData';

const ManagerDashboard = ({ user, setUser }) => {
  const [files, setFiles] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        await fetchFiles();
        await fetchPendingRequests();
      } catch (err) {
        setError('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const fetchFiles = async () => {
    try {
      const response = await fetch('http://localhost:5000/get_files');
      const data = await response.json();
      if (response.ok) {
        setFiles(data || []); // Ensure we always have an array
      } else {
        setError('Failed to fetch files');
        setFiles([]); // Set to empty array on error
      }
    } catch (err) {
      setError('An error occurred while fetching files');
      setFiles([]); // Set to empty array on error
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const response = await fetch(`http://localhost:5000/get_pending_requests?manager_id=${user.id}`);
      const data = await response.json();
      if (response.ok) {
        setPendingRequests(data || []); // Ensure we always have an array
      } else {
        setError('Failed to fetch pending requests');
        setPendingRequests([]); // Set to empty array on error
      }
    } catch (err) {
      setError('An error occurred while fetching pending requests');
      setPendingRequests([]); // Set to empty array on error
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleRequestAction = async (requestId, action) => {
    try {
      const response = await fetch('http://localhost:5000/handle_request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          request_id: requestId,
          action: action
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setMessage(`Request ${action}d successfully`);
        fetchPendingRequests();
      } else {
        setError(data.error || `Failed to ${action} request`);
      }
    } catch (err) {
      setError(`An error occurred while ${action}ing the request`);
    }
  };

  if (isLoading) {
    return <div className="app-container">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h2 className="dashboard-title">Manager Dashboard</h2>
          <p>Manage files and access requests</p>
        </div>
        <div className="user-info">
          <div className="user-avatar">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <span className="user-name">{user.username}</span>
          <button className="logout-btn secondary-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="section">
        <div className="section-header">
          <h3 className="section-title">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Store New File
          </h3>
          <button 
            className="action-btn"
            onClick={() => setShowStoreModal(true)}
          >
            + Add File
          </button>
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          My Files
        </h3>
        <div className="grid-container">
          {files && files.filter(f => f.owner_id === user.id).map((file) => (
            <div key={file._id} className="file-card">
              <h4 className="file-name">{file.file_name}</h4>
              <p className="file-meta">Uploaded: {new Date(file.upload_date).toLocaleDateString()}</p>
              <p className="file-meta">Size: {(file.file_data?.length / 1024).toFixed(2)} KB</p>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
          </svg>
          Pending Access Requests
        </h3>
        {pendingRequests && pendingRequests.length === 0 ? (
          <p>No pending requests.</p>
        ) : (
          <div>
            {pendingRequests.map((request) => (
              <div key={request._id} className="request-item">
                <div className="request-header">
                  <div>
                    <strong>{request.file_name}</strong>
                    <p>Requested by: {request.staff_id}</p>
                    <p>Requested on: {new Date(request.request_date).toLocaleString()}</p>
                  </div>
                  <div className="request-actions">
                    <button
                      className="action-btn"
                      onClick={() => handleRequestAction(request._id, 'approve')}
                    >
                      Approve
                    </button>
                    <button
                      className="secondary-btn"
                      onClick={() => handleRequestAction(request._id, 'deny')}
                    >
                      Deny
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showStoreModal && (
        <StoreData
          managerId={user.id}
          onClose={() => setShowStoreModal(false)}
          onSuccess={() => {
            setShowStoreModal(false);
            fetchFiles();
            setMessage('File stored successfully');
          }}
        />
      )}
    </div>
  );
};

export default ManagerDashboard;