import React, { useEffect, useRef, useState } from 'react';
import { healthService } from '../services/healthService';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ImageScreening = ({ onScreeningComplete }) => {
  const [imageType, setImageType] = useState('skin');
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [isTypeMenuOpen, setIsTypeMenuOpen] = useState(false);
  const typeMenuRef = useRef(null);

  useEffect(() => {
    if (!image) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  useEffect(() => {
    if (!isTypeMenuOpen) return undefined;
    const closeMenu = (event) => {
      if (!typeMenuRef.current?.contains(event.target)) setIsTypeMenuOpen(false);
    };
    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, [isTypeMenuOpen]);

  const handleImageChange = (event) => {
    const selectedImage = event.target.files?.[0];
    event.target.value = '';
    setError('');

    if (!selectedImage) return;
    setImage(null);
    setResult(null);
    if (!SUPPORTED_IMAGE_TYPES.includes(selectedImage.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (selectedImage.size > MAX_IMAGE_SIZE_BYTES) {
      setError('The image must be 10 MB or smaller.');
      return;
    }

    setImage(selectedImage);
  };

  const clearImage = () => {
    setImage(null);
    setError('');
    setResult(null);
  };

  const handleImageTypeChange = (nextType) => {
    setImageType(nextType);
    setImage(null);
    setError('');
    setResult(null);
    setIsTypeMenuOpen(false);
  };

  const analyzeImage = async () => {
    if (!image || isAnalyzing) return;

    setIsAnalyzing(true);
    setError('');
    setResult(null);
    try {
      const screenImage = imageType === 'skin'
        ? healthService.screenSkinImage
        : healthService.screenBoneXray;
      const screeningResult = await screenImage(image);
      setResult(screeningResult);
      onScreeningComplete?.({ imageType, fileName: image.name, result: screeningResult });
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
        'The image could not be screened. Please try again later.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <section className="glass-panel dashboard-card card-span-2 image-screening-card">
      <div className="panel-row between">
        <div>
          <span className="panel-icon small">🩻</span>
          <strong>Image Screening</strong>
        </div>
        <span className="tag">Experimental</span>
      </div>

      <p className="image-screening-intro">
        Choose a skin photo or musculoskeletal bone X-ray for AI image analysis. Your image is
        sent to an external analysis service for this request and is not stored by this app.
      </p>

      <div className="image-screening-type" ref={typeMenuRef}>
        <span className="image-screening-type-label">Image type</span>
        <div className="image-screening-type-select">
          <button
            type="button"
            className="image-screening-type-button"
            aria-haspopup="listbox"
            aria-expanded={isTypeMenuOpen}
            disabled={isAnalyzing}
            onClick={() => setIsTypeMenuOpen((open) => !open)}
          >
            <span>{imageType === 'skin' ? 'Skin photo' : 'Bone X-ray'}</span>
            <span className="image-screening-type-chevron" aria-hidden="true">⌄</span>
          </button>
          {isTypeMenuOpen && (
            <div className="image-screening-type-menu" role="listbox" aria-label="Image type">
              <button
                type="button"
                role="option"
                aria-selected={imageType === 'skin'}
                className={imageType === 'skin' ? 'selected' : ''}
                onClick={() => handleImageTypeChange('skin')}
              >
                Skin photo
              </button>
              <button
                type="button"
                role="option"
                aria-selected={imageType === 'bone-xray'}
                className={imageType === 'bone-xray' ? 'selected' : ''}
                onClick={() => handleImageTypeChange('bone-xray')}
              >
                Bone X-ray
              </button>
            </div>
          )}
        </div>
      </div>

      <label className="image-screening-upload">
        <span className="image-screening-upload-icon" aria-hidden="true">＋</span>
        <span>{image ? 'Choose a different image' : 'Choose an image'}</span>
        <small>
          {imageType === 'skin' ? 'Skin photo' : 'Musculoskeletal bone X-ray'} · JPG, PNG, or WebP · Up to 10 MB
        </small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={isAnalyzing}
          onChange={handleImageChange}
          aria-label="Choose a medical image"
        />
      </label>

      {error && <p className="image-screening-error" role="alert">{error}</p>}

      {image && (
        <div className="image-screening-preview">
          <img src={previewUrl} alt={`Local preview of ${image.name}`} />
          <div className="image-screening-file">
            <strong>{image.name}</strong>
            <small>{(image.size / (1024 * 1024)).toFixed(2)} MB</small>
          </div>
          <button
            type="button"
            className="image-screening-clear"
            onClick={clearImage}
            disabled={isAnalyzing}
          >
            Remove image
          </button>
        </div>
      )}

      {image && (
        <button
          type="button"
          className="image-screening-analyze"
          onClick={analyzeImage}
          disabled={isAnalyzing}
        >
          {isAnalyzing
            ? 'Screening image…'
            : imageType === 'skin' ? 'Screen skin image' : 'Screen bone X-ray'}
        </button>
      )}

      {result && (
        <div className="image-screening-result" aria-live="polite">
          <h3>Image analysis</h3>
          {result.ai_analysis && (
            <div className="image-screening-details">
              <dl className="screening-result-fields">
                <div>
                  <dt>Image Status</dt>
                  <dd>{result.ai_analysis.image_status}</dd>
                </div>
                <div>
                  <dt>Detected Condition</dt>
                  <dd>{result.ai_analysis.detected_condition}</dd>
                </div>
                <div>
                  <dt>Priority Level</dt>
                  <dd>{result.ai_analysis.priority_level}</dd>
                </div>
                <div>
                  <dt>Confidence Score</dt>
                  <dd>
                    {result.ai_analysis.confidence_score}% <small>AI estimate, not clinically calibrated</small>
                  </dd>
                </div>
                <div>
                  <dt>Abnormality Location</dt>
                  <dd>{result.ai_analysis.abnormality_location}</dd>
                </div>
                <div>
                  <dt>AI Explanation</dt>
                  <dd>{result.ai_analysis.ai_explanation}</dd>
                </div>
                <div>
                  <dt>Recommended Action</dt>
                  <dd>{result.ai_analysis.recommended_action}</dd>
                </div>
              </dl>
            </div>
          )}
          {result.disclaimer && <p className="image-screening-disclaimer">{result.disclaimer}</p>}
        </div>
      )}

    </section>
  );
};

export default ImageScreening;
