import React, { useState } from 'react';

const StoreData = ({ managerId, onClose, onSuccess }) => {
  const [fileName, setFileName] = useState('');
  const [fileData, setFileData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setFileData(event.target.result.split(',')[1]); // Get base64 part
    };
    reader.readAsDataURL(file);
    setFileName(file.name);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fileData) {
      setError('Please select a file');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/store_data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          owner_id: managerId,
          file_name: fileName,
          file_data: fileData
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onSuccess();
      } else {
        setError(data.error || 'Failed to store file');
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
          <h3 className="modal-title">Store New File</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>File</label>
            <input
              type="file"
              onChange={handleFileChange}
              required
              className="form-group input"
            />
          </div>
          {fileName && (
            <div className="form-group">
              <label>File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                required
                className="form-group input"
              />
            </div>
          )}
          <div className="form-group">
            <button type="submit" disabled={isLoading}>
              {isLoading ? 'Storing...' : 'Store File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StoreData;