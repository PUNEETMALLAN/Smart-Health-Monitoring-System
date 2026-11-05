import React, { useCallback, useEffect, useRef, useState } from 'react';
import { healthService } from '../services/healthService';

const HEART_RATE_SERVICE = 'heart_rate';
const HEART_RATE_MEASUREMENT = 'heart_rate_measurement';
const AUTO_SAVE_INTERVAL_MS = 60 * 1000;

const getConnectionError = (error) => {
  if (error?.name === 'NotFoundError') return 'No device was selected. Keep your watch awake and try again.';
  if (error?.name === 'SecurityError') return 'Bluetooth permission was blocked. Allow Bluetooth access for this site and try again.';
  if (error?.name === 'NetworkError') return 'Could not connect. Make sure the device is nearby and is not connected to another app.';
  return error?.message || 'The Bluetooth device could not be connected.';
};

function WatchConnectivity({ userId, onReadingSaved }) {
  const deviceRef = useRef(null);
  const characteristicRef = useRef(null);
  const notificationHandlerRef = useRef(null);
  const lastSavedAtRef = useRef(0);
  const [deviceName, setDeviceName] = useState('');
  const [connected, setConnected] = useState(false);
  const [heartRate, setHeartRate] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const clearConnection = () => {
    setConnected(false);
    setHeartRate(null);
    characteristicRef.current = null;
    notificationHandlerRef.current = null;
  };

  useEffect(() => {
    return () => {
      const device = deviceRef.current;
      if (device?.gatt?.connected) device.gatt.disconnect();
    };
  }, []);

  const connectWatch = async () => {
    setError('');
    setNotice('');
    if (!navigator.bluetooth) {
      setError('This browser does not provide Web Bluetooth. Try a supported desktop browser over HTTPS or localhost.');
      return;
    }

    setConnecting(true);
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [HEART_RATE_SERVICE] }],
      });
      lastSavedAtRef.current = 0;
      deviceRef.current = device;
      device.addEventListener('gattserverdisconnected', clearConnection);

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(HEART_RATE_SERVICE);
      const characteristic = await service.getCharacteristic(HEART_RATE_MEASUREMENT);
      const handleMeasurement = (event) => {
        const value = event.target.value;
        if (!value || value.byteLength < 2) return;
        const flags = value.getUint8(0);
        const bpm = flags & 0x01 ? value.getUint16(1, true) : value.getUint8(1);
        setHeartRate(bpm);
      };

      notificationHandlerRef.current = handleMeasurement;
      characteristicRef.current = characteristic;
      characteristic.addEventListener('characteristicvaluechanged', handleMeasurement);
      await characteristic.startNotifications();
      setDeviceName(device.name || 'Bluetooth heart-rate device');
      setConnected(true);
    } catch (connectError) {
      if (deviceRef.current?.gatt?.connected) deviceRef.current.gatt.disconnect();
      setError(getConnectionError(connectError));
      clearConnection();
    } finally {
      setConnecting(false);
    }
  };

  const disconnectWatch = async () => {
    const characteristic = characteristicRef.current;
    const handler = notificationHandlerRef.current;
    if (characteristic && handler) {
      characteristic.removeEventListener('characteristicvaluechanged', handler);
      try {
        await characteristic.stopNotifications();
      } catch {
        // The device may already have disconnected.
      }
    }
    if (deviceRef.current?.gatt?.connected) deviceRef.current.gatt.disconnect();
    clearConnection();
    setNotice('Watch disconnected.');
  };

  const saveReading = useCallback(async (bpm) => {
    if (bpm === null || !userId || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    const reading = {
      user_id: userId,
      timestamp: new Date().toISOString(),
      heart_rate: bpm,
      activity_type: 'smartwatch',
    };
    try {
      const response = await healthService.logWearableData(reading);
      lastSavedAtRef.current = Date.now();
      onReadingSaved?.({ ...reading, ...response });
      setNotice(response.warnings?.length
        ? 'Reading synced. Please discuss this measurement with a healthcare professional if you have concerns.'
        : 'Live reading synced to your health history.');
    } catch (saveError) {
      setError(saveError.response?.data?.detail || 'Could not save this reading. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }, [onReadingSaved, saving, userId]);

  useEffect(() => {
    if (!connected || heartRate === null) return undefined;
    const waitMs = Math.max(0, AUTO_SAVE_INTERVAL_MS - (Date.now() - lastSavedAtRef.current));
    const timer = window.setTimeout(() => saveReading(heartRate), waitMs);
    return () => window.clearTimeout(timer);
  }, [connected, heartRate, saveReading]);

  return (
    <section className="glass-panel dashboard-card watch-card">
      <div className="watch-heading">
        <div>
          <span className="panel-icon small">♥</span>
          <strong>Smartwatch connection</strong>
        </div>
        <span className={`watch-status ${connected ? 'connected' : ''}`}>
          <i />{connected ? 'Connected' : 'Not connected'}
        </span>
      </div>

      <p className="watch-intro">
        Connect a Bluetooth Low Energy device that supports the standard Heart Rate service to view a live pulse reading.
      </p>

      <div className="watch-reading-panel" aria-live="polite">
        <span>{connected ? deviceName : 'Live heart rate'}</span>
        <strong>{heartRate === null ? '—' : heartRate}<small>{heartRate === null ? '' : ' bpm'}</small></strong>
      <p>{connected ? (heartRate === null ? 'Waiting for the next sensor update…' : 'Live sensor measurement · auto-sync every minute') : 'Connect a compatible device to begin.'}</p>
      </div>

      <div className="watch-actions">
        {connected ? (
          <>
            <span className="watch-sync-indicator" role="status">{saving ? 'Syncing reading…' : 'Automatic sync is on'}</span>
            <button type="button" className="watch-secondary-button" onClick={disconnectWatch}>Disconnect</button>
          </>
        ) : (
          <button type="button" className="watch-primary-button" onClick={connectWatch} disabled={connecting}>
            {connecting ? 'Connecting…' : 'Connect a watch'}
          </button>
        )}
      </div>

      {error && <p className="watch-message error" role="alert">{error}</p>}
      {notice && <p className="watch-message" role="status">{notice}</p>}
      <p className="watch-footnote">
        Bluetooth support depends on your browser, operating system, and device. Live heart-rate readings sync automatically once per minute while connected. Apple Health and Google Health Connect require a native mobile integration.
      </p>
    </section>
  );
}

export default WatchConnectivity;
