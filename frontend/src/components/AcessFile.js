// frontend/src/components/AccessFile.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Styles.css';

const AccessFile = ({ user }) => {
    const [requests, setRequests] = useState([]);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [fileData, setFileData] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const fetchRequests = async () => {
            try {
                const response = await axios.get('http://localhost:5000/get_requests', {
                    params: { staff_id: user._id }
                });
                setRequests(response.data.filter(req => req.status === 'approved' && !req.is_used));
            } catch (err) {
                setError('Failed to fetch requests');
            }
        };
        fetchRequests();
    }, [user._id]);

    const handleAccessFile = async () => {
        try {
            setError('');
            setSuccess('');

            if (!selectedRequest) {
                setError('Please select a request');
                return;
            }

            const response = await axios.post('http://localhost:5000/access_file', {
                file_name: selectedRequest.file_name,
                noise_image: selectedRequest.noise_image
            });

            setFileData(response.data);
            setSuccess('File accessed successfully');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to access file');
        }
    };

    return (
        <div className="access-file-container">
            <h2>Access Approved Files</h2>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <div className="request-list">
                <h3>Your Approved Requests:</h3>
                {requests.length === 0 ? (
                    <p>No approved requests available</p>
                ) : (
                    <select
                        onChange={(e) => setSelectedRequest(requests.find(r => r._id === e.target.value))}
                        className="request-select"
                    >
                        <option value="">Select a request</option>
                        {requests.map(req => (
                            <option key={req._id} value={req._id}>
                                {req.file_name} (Approved on: {new Date(req.processed_date).toLocaleDateString()})
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <button
                onClick={handleAccessFile}
                disabled={!selectedRequest}
                className="access-button"
            >
                Access File
            </button>

            {fileData && (
                <div className="file-data-container">
                    <h3>File Details:</h3>
                    <p><strong>File Name:</strong> {fileData.file_name}</p>
                    <p><strong>Owner:</strong> {fileData.owner_name}</p>
                    <p><strong>Upload Date:</strong> {new Date(fileData.upload_date).toLocaleString()}</p>

                    <div className="file-content">
                        <h4>Content:</h4>
                        {fileData.file_data.startsWith('data:image') ? (
                            <img src={fileData.file_data} alt="File content" className="file-image" />
                        ) : (
                            <pre>{fileData.file_data}</pre>
                        )}
                    </div>
                </div>
            )}

            {selectedRequest?.noise_image && (
                <div className="noise-image-container">
                    <h3>Your Access Token:</h3>
                    <img
                        src={`data:image/png;base64,${selectedRequest.noise_image}`}
                        alt="Noise image access token"
                        className="noise-image"
                    />
                    <p className="warning">This token will be invalid after use</p>
                </div>
            )}
        </div>
    );
};

export default AccessFile;