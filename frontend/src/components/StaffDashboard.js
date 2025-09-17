import React, { useState, useEffect } from 'react';
import RequestAccess from './RequestAccess';
import axios from 'axios';

const StaffDashboard = ({ user, setUser }) => {
  const [files, setFiles] = useState([]);
  const [requests, setRequests] = useState([]);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [fileData, setFileData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [filesRes, requestsRes] = await Promise.all([
          axios.get('http://localhost:5000/get_files'),
          axios.get(`http://localhost:5000/get_requests?staff_id=${user.id}`)
        ]);
        setFiles(filesRes.data || []);
        setRequests(requestsRes.data || []);
      } catch (err) {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user.id]);

  const handleLogout = () => {
    setUser(null);
  };

  const handleRequestAccess = (file) => {
    setSelectedFile(file);
    setShowRequestModal(true);
  };

  const decodeFileContent = (content, fileName) => {
    try {
      if (content.startsWith('data:')) {
        const commaIndex = content.indexOf(',');
        if (commaIndex !== -1) {
          content = content.substring(commaIndex + 1);
        }
      }

      const binaryString = atob(content);
      const textExtensions = ['.txt', '.csv', '.json', '.xml', '.html', '.js', '.css'];
      const isTextFile = textExtensions.some(ext => fileName.toLowerCase().endsWith(ext));

      if (isTextFile) return binaryString;

      const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.bmp'];
      if (imageExtensions.some(ext => fileName.toLowerCase().endsWith(ext))) {
        const mimeType = fileName.toLowerCase().endsWith('.png') ? 'image/png' :
          fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg') ? 'image/jpeg' :
          fileName.toLowerCase().endsWith('.gif') ? 'image/gif' : 'image/bmp';
        return `data:${mimeType};base64,${content}`;
      }

      if (fileName.toLowerCase().endsWith('.pdf')) {
        return `data:application/pdf;base64,${content}`;
      }

      return binaryString;
    } catch (error) {
      console.error("Error decoding file:", error);
      return content;
    }
  };

  const handleAccessFile = async (requestId, noiseImage, fileName) => {
    try {
      const response = await axios.post('http://localhost:5000/access_file', {
        noise_image: noiseImage,
        file_name: fileName
      });

      if (response.data.file_data) {
        setFileData({
          ...response.data,
          file_data: decodeFileContent(response.data.file_data, response.data.file_name)
        });
        setMessage(`File accessed successfully: ${response.data.file_name}`);
        fetchRequests();
      } else {
        setError(response.data.error || 'Failed to access file');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred while accessing the file');
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/get_requests?staff_id=${user.id}`);
      setRequests(response.data || []);
    } catch (err) {
      setError('Failed to fetch requests');
    }
  };

  const renderFileContent = () => {
    if (!fileData || !fileData.file_data) return null;

    if (fileData.file_data.startsWith('data:image')) {
      return (
        <div className="file-preview-container">
          <img
            src={fileData.file_data}
            alt="Accessed file content"
            className="file-preview-image"
          />
        </div>
      );
    }

    if (fileData.file_data.startsWith('data:application/pdf')) {
      return (
        <div className="file-preview-container">
          <iframe
            src={fileData.file_data}
            title={fileData.file_name}
            className="file-preview-iframe"
          />
          <a href={fileData.file_data} download={fileData.file_name} className="download-link">
            Download PDF
          </a>
        </div>
      );
    }

    if (fileData.file_name.toLowerCase().endsWith('.json') ||
      (fileData.file_data.startsWith('{') && fileData.file_data.endsWith('}')) ||
      (fileData.file_data.startsWith('[') && fileData.file_data.endsWith(']'))) {
      try {
        const jsonData = JSON.parse(fileData.file_data);
        return (
          <div className="file-preview-container">
            <pre>{JSON.stringify(jsonData, null, 2)}</pre>
          </div>
        );
      } catch (e) {}
    }

    return (
      <div className="file-preview-container">
        <pre>{fileData.file_data}</pre>
        <a
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(fileData.file_data)}`}
          download={fileData.file_name}
          className="download-link"
        >
          Download File
        </a>
      </div>
    );
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h2 className="dashboard-title">Staff Dashboard</h2>
          <p>Manage your file access requests</p>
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

      {loading && <div className="loading-indicator">Loading...</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="section">
        <h3 className="section-title">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Available Files
        </h3>
        <div className="grid-container">
          {files.map((file) => (
            <div key={file._id} className="file-card">
              <h4 className="file-name">{file.file_name}</h4>
              <p className="file-meta">Owner: {file.owner_name}</p>
              <p className="file-meta">Uploaded: {new Date(file.upload_date).toLocaleDateString()}</p>
              <button 
                className="action-btn" 
                onClick={() => handleRequestAccess(file)}
              >
                Request Access
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
          </svg>
          My Access Requests
        </h3>
        {requests.length === 0 ? (
          <p>No access requests yet.</p>
        ) : (
          <div>
            {requests.map((request) => (
              <div key={request._id} className="request-item">
                <div className="request-header">
                  <div>
                    <strong>{request.file_name}</strong>
                    <span className={`status-badge status-${request.status}`}>
                      {request.status}
                    </span>
                  </div>
                  {request.status === 'approved' && !request.is_used && (
                    <button
                      className="action-btn"
                      onClick={() => handleAccessFile(request._id, request.noise_image, request.file_name)}
                    >
                      Access File
                    </button>
                  )}
                </div>
                <p>Requested on: {new Date(request.request_date).toLocaleString()}</p>
                {request.status === 'approved' && request.noise_image && (
                  <div>
                    <p>Access Token:</p>
                    <img 
                      src={`data:image/png;base64,${request.noise_image}`} 
                      alt="Access token" 
                      className="noise-image"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {fileData && (
        <div className="section">
          <h3 className="section-title">File Content: {fileData.file_name}</h3>
          <div className="file-preview-meta">
            <p><strong>Owner:</strong> {fileData.owner_name}</p>
            <p><strong>Upload Date:</strong> {new Date(fileData.upload_date).toLocaleString()}</p>
          </div>
          {renderFileContent()}
        </div>
      )}

      {showRequestModal && (
        <RequestAccess
          file={selectedFile}
          staffId={user.id}
          onClose={() => setShowRequestModal(false)}
          onSuccess={() => {
            setShowRequestModal(false);
            fetchRequests();
            setMessage('Access request submitted successfully');
          }}
        />
      )}
    </div>
  );
};

export default StaffDashboard;