import React, { useState } from 'react';
import { healthService } from '../services/healthService';
import RiskCard from './RiskCard';

const HealthForm = ({ user, onAnalysisComplete, onPredictionComplete }) => {
  const [formData, setFormData] = useState({
    age: '', gender: '', systolic_bp: '', diastolic_bp: '',
    blood_sugar: '', bmi: '', heart_rate: '', smoking: '', exercise: '',
    cigs_per_day: '', bp_meds: '', prevalent_stroke: '', prevalent_hyp: '',
    diabetes: '', tot_chol: ''
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Report Upload State
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const numericData = Object.fromEntries(
        Object.entries(formData).map(([key, value]) => [key, key === 'bmi' ? parseFloat(value) : parseInt(value, 10)])
      );
      const prediction = await healthService.predictRisk(numericData);
      setResult(prediction);
      const timestamp = prediction.timestamp || new Date().toISOString();
      onPredictionComplete({ data: numericData, prediction, timestamp });
      try {
        await healthService.saveHealthLog(user.user_id, numericData);
      } catch (saveError) {
        setError('Your prediction is ready, but the reading could not be saved. Please check your connection and try again.');
      }
    } catch (error) {
      setError(error.response?.data?.detail || 'Could not analyze your health details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Choose a report file before starting the analysis.');
      return;
    }

    setUploadError('');
    setUploading(true);
    try {
      const userId = user?.user_id || 'test_user_123';
      const results = await healthService.analyzeReport(userId, file);
      onAnalysisComplete(results);
    } catch (error) {
      const detail = error.response?.data?.detail;
      setUploadError(typeof detail === 'string' ? detail : 'The report could not be analyzed. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-4xl font-extrabold text-center mb-8 text-white drop-shadow-lg uppercase tracking-widest font-serif">
        Smart Health Predictor
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-8">
          {/* Manual Prediction Form */}
          <div className="bg-white/30 backdrop-blur-md border border-white/20 p-6 rounded-3xl shadow-2xl space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Manual Input</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Age</label>
                  <input type="number" name="age" required value={formData.age} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Gender</label>
                  <select name="gender" required value={formData.gender} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select gender</option>
                    <option value="0" className="text-gray-900">Male</option>
                    <option value="1" className="text-gray-900">Female</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Systolic BP</label>
                  <input type="number" name="systolic_bp" required value={formData.systolic_bp} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Diastolic BP</label>
                  <input type="number" name="diastolic_bp" required value={formData.diastolic_bp} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Blood Sugar / glucose (mg/dL)</label>
                  <input type="number" name="blood_sugar" required value={formData.blood_sugar} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">BMI</label>
                  <input type="number" step="0.1" name="bmi" required value={formData.bmi} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Heart Rate</label>
                  <input type="number" name="heart_rate" required value={formData.heart_rate} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Smoking</label>
                  <select name="smoking" required value={formData.smoking} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Exercise (tracking only; not used by model)</label>
                  <select name="exercise" required value={formData.exercise} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Cigarettes per day</label>
                  <input type="number" name="cigs_per_day" required value={formData.cigs_per_day} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Total cholesterol (mg/dL)</label>
                  <input type="number" name="tot_chol" required value={formData.tot_chol} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Taking BP medication?</label>
                  <select name="bp_meds" required value={formData.bp_meds} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Have you previously been diagnosed with or had a stroke?</label>
                  <select name="prevalent_stroke" required value={formData.prevalent_stroke} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Have you been diagnosed with hypertension (high blood pressure)?</label>
                  <select name="prevalent_hyp" required value={formData.prevalent_hyp} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
                <div className="text-left">
                  <label className="block text-sm font-medium text-white mb-1 ml-1">Have you been diagnosed with diabetes?</label>
                  <select name="diabetes" required value={formData.diabetes} onChange={handleChange} className="w-full p-2 bg-white/20 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition-all">
                    <option value="" className="text-gray-900">Select Yes or No</option>
                    <option value="0" className="text-gray-900">No</option>
                    <option value="1" className="text-gray-900">Yes</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-indigo-600 active:scale-95 transition-all duration-200 disabled:opacity-70">
                {loading ? 'Analyzing...' : 'Analyze Health Risk'}
              </button>
              {error && <p className="form-error" role="alert">{error}</p>}
            </form>

          </div>
        </div>

        <div className="flex flex-col justify-center space-y-6">
          {result && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <RiskCard
                riskLevel={result.risk_level}
                riskScore={result.estimated_risk_percent}
                recommendations={result.recommendations}
                explanation={result.explanation}
              />
            </div>
          )}

          {!result && (
            <div className="text-center p-10 border-2 border-dashed border-white/30 rounded-3xl text-white/60 backdrop-blur-sm">
              Enter your health parameters or upload a report to see your risk prediction.
            </div>
          )}

          <section className="prediction-report-panel">
            <h2 className="text-xl font-semibold text-white">AI Report Analysis</h2>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                setFile(e.target.files[0] || null);
                setUploadError('');
              }}
              aria-label="Choose a health report"
              className="block w-full text-sm text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-white file:text-indigo-600 hover:file:bg-white/90 transition-all cursor-pointer"
            />
            <button
              type="button"
              onClick={handleFileUpload}
              disabled={uploading || !file}
              className="w-full bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-indigo-600 active:scale-95 transition-all duration-200 disabled:opacity-70"
            >
              {uploading ? 'Analyzing Report...' : 'Upload & Analyze Report'}
            </button>
            {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
          </section>

          <div className="p-4 bg-white/20 backdrop-blur-sm border border-white/30 rounded-2xl text-white text-xs leading-relaxed">
            <strong className="font-bold">Disclaimer:</strong> This experimental model estimates 10-year coronary heart disease risk from the Framingham study dataset. Its score is not a calibrated personal probability, diagnosis, or substitute for medical advice. Please consult a qualified healthcare professional.
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthForm;
