import React, { useState } from 'react';
import { healthService } from '../services/healthService';

const HealthForm = ({ user, onAnalysisComplete }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileUpload = async (event) => {
    event.preventDefault();
    if (!file) {
      setUploadError('Choose a report file before starting the analysis.');
      return;
    }

    setUploadError('');
    setUploading(true);
    try {
      const results = await healthService.analyzeReport(user.user_id, file);
      onAnalysisComplete(results);
    } catch (error) {
      const detail = error.response?.data?.detail;
      setUploadError(typeof detail === 'string' ? detail : 'The report could not be analyzed. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="report-analysis-only-page">
      <section className="prediction-report-panel" aria-labelledby="report-analysis-title">
        <div className="report-analysis-heading">
          <span className="panel-icon small" aria-hidden="true">◫</span>
          <div>
            <h2 id="report-analysis-title">Upload a health report</h2>
            <p>Upload a health report to extract measurements, summaries, and suggested next steps.</p>
          </div>
        </div>

        <form onSubmit={handleFileUpload} className="report-analysis-form">
          <label htmlFor="health-report-file">Choose a health report</label>
          <input
            id="health-report-file"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(event) => {
              setFile(event.target.files[0] || null);
              setUploadError('');
            }}
            aria-label="Choose a health report"
          />
          {file && <span className="report-file-name">Selected: {file.name}</span>}
          <small>Accepted formats: PDF, PNG, or JPG. Maximum size: 10 MB.</small>
          <button type="submit" disabled={uploading || !file}>
            {uploading ? 'Analyzing report…' : 'Upload & Analyze Report'}
          </button>
          {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
        </form>

        <p className="report-analysis-disclaimer">
          AI extracted information may be incomplete or incorrect. Review the results and discuss health concerns with a qualified healthcare professional.
        </p>
      </section>
    </div>
  );
};

export default HealthForm;
