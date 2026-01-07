import React, { useState, useEffect, useRef } from 'react';
import clarisLogo from './assets/claris-logo.png';

const DEFAULT_DETERMINANTS = [
  { id: 'pfd', name: 'PF&D', color: '#f59e0b', description: 'Personal, Fatigue & Delay' },
  { id: 'indirect', name: 'Indirect', color: '#8b5cf6', description: 'Non-productive time' }
];

const CLARIS_BLUE = '#0099cc';
const CLARIS_DARK = '#1a1a2e';

export default function StandardBuilder() {
  const [view, setView] = useState('home');
  const [studyName, setStudyName] = useState('');
  const [customDeterminants, setCustomDeterminants] = useState([]);
  const [newDeterminantName, setNewDeterminantName] = useState('');

  // Multi-worker state
  const [workers, setWorkers] = useState([{ id: Date.now(), name: '', performanceRating: 100 }]);
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerRating, setNewWorkerRating] = useState(100);

  // Study state - now tracks per-worker data
  const [isRunning, setIsRunning] = useState(false);
  const [studyStartTime, setStudyStartTime] = useState(null);
  const [workerData, setWorkerData] = useState({}); // { workerId: { laps: [], activeDeterminant: null, lapStartTime: null, pendingUnits: null } }
  const [selectedWorkerId, setSelectedWorkerId] = useState(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Qty input state
  const [showQtyInput, setShowQtyInput] = useState(false);
  const [qtyInputValue, setQtyInputValue] = useState('');
  const qtyInputRef = useRef(null);

  const [savedStudies, setSavedStudies] = useState(() => {
    const saved = localStorage.getItem('standardbuilder_studies');
    return saved ? JSON.parse(saved) : [];
  });

  const intervalRef = useRef(null);
  const COLORS = ['#10b981', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#84cc16'];
  const allDeterminants = [...DEFAULT_DETERMINANTS, ...customDeterminants];

  // Update current time every 100ms when running
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setCurrentTime(Date.now()), 100);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  useEffect(() => {
    localStorage.setItem('standardbuilder_studies', JSON.stringify(savedStudies));
  }, [savedStudies]);

  // Auto-focus qty input when shown
  useEffect(() => {
    if (showQtyInput && qtyInputRef.current) {
      qtyInputRef.current.focus();
    }
  }, [showQtyInput]);

  const formatTime = (ms) => {
    if (!ms || ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
  };

  const formatTimeSeconds = (ms) => (ms / 1000).toFixed(1) + 's';

  const addCustomDeterminant = () => {
    if (newDeterminantName.trim()) {
      const id = newDeterminantName.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now();
      const colorIndex = customDeterminants.length % COLORS.length;
      setCustomDeterminants([...customDeterminants, { id, name: newDeterminantName.trim(), color: COLORS[colorIndex] }]);
      setNewDeterminantName('');
    }
  };

  const removeCustomDeterminant = (id) => setCustomDeterminants(customDeterminants.filter(d => d.id !== id));

  // Worker management
  const addWorker = () => {
    if (newWorkerName.trim()) {
      setWorkers([...workers, { id: Date.now(), name: newWorkerName.trim(), performanceRating: newWorkerRating }]);
      setNewWorkerName('');
      setNewWorkerRating(100);
    }
  };

  const removeWorker = (id) => {
    if (workers.length > 1) {
      setWorkers(workers.filter(w => w.id !== id));
    }
  };

  const updateWorker = (id, field, value) => {
    setWorkers(workers.map(w => w.id === id ? { ...w, [field]: value } : w));
  };

  const startStudy = () => {
    const validWorkers = workers.filter(w => w.name.trim());
    if (validWorkers.length === 0 || !studyName.trim()) {
      alert('Please enter study name and at least one worker name');
      return;
    }

    const now = Date.now();
    setStudyStartTime(now);

    // Initialize worker data for each valid worker
    const initialWorkerData = {};
    validWorkers.forEach(worker => {
      initialWorkerData[worker.id] = {
        laps: [],
        activeDeterminant: null,
        lapStartTime: null,
        pendingUnits: null
      };
    });
    setWorkerData(initialWorkerData);
    setSelectedWorkerId(validWorkers[0].id);
    setWorkers(validWorkers);
    setIsRunning(true);
    setView('study');
  };

  // Switch to a new determinant - saves current lap with any pending units
  const switchDeterminant = (determinant) => {
    if (!selectedWorkerId) return;

    const now = Date.now();

    setWorkerData(prev => {
      const newData = { ...prev };
      const worker = { ...newData[selectedWorkerId] };

      // If there's an active determinant, save the lap with pending units
      if (worker.activeDeterminant && worker.lapStartTime) {
        const lapTime = now - worker.lapStartTime;
        worker.laps = [...worker.laps, {
          determinantId: worker.activeDeterminant.id,
          determinantName: worker.activeDeterminant.name,
          duration: lapTime,
          timestamp: worker.lapStartTime,
          color: worker.activeDeterminant.color,
          units: worker.pendingUnits
        }];
      }

      worker.lapStartTime = now;
      worker.activeDeterminant = determinant;
      worker.pendingUnits = null; // Reset pending units for new lap
      newData[selectedWorkerId] = worker;
      return newData;
    });

    // Close qty input if open
    setShowQtyInput(false);
    setQtyInputValue('');
  };

  // Handle +qty button tap
  const handleQtyButtonTap = (e) => {
    e.stopPropagation(); // Prevent triggering determinant switch
    const currentWorkerData = workerData[selectedWorkerId];
    // Pre-fill with existing value if any
    setQtyInputValue(currentWorkerData?.pendingUnits?.toString() || '');
    setShowQtyInput(true);
  };

  // Save qty value
  const handleQtySave = () => {
    const units = qtyInputValue.trim() ? parseInt(qtyInputValue, 10) : null;
    const validUnits = units && !isNaN(units) && units > 0 ? units : null;

    setWorkerData(prev => {
      const newData = { ...prev };
      const worker = { ...newData[selectedWorkerId] };
      worker.pendingUnits = validUnits;
      newData[selectedWorkerId] = worker;
      return newData;
    });

    setShowQtyInput(false);
    setQtyInputValue('');
  };

  // Handle key press in qty input
  const handleQtyKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleQtySave();
    }
  };

  const endStudy = () => {
    const now = Date.now();

    // Finalize all worker data
    const finalWorkerData = {};
    workers.forEach(worker => {
      const data = workerData[worker.id];
      let finalLaps = [...data.laps];

      // If worker has an active determinant, save final lap with any pending units
      if (data.activeDeterminant && data.lapStartTime) {
        finalLaps.push({
          determinantId: data.activeDeterminant.id,
          determinantName: data.activeDeterminant.name,
          duration: now - data.lapStartTime,
          timestamp: data.lapStartTime,
          color: data.activeDeterminant.color,
          units: data.pendingUnits
        });
      }

      finalWorkerData[worker.id] = {
        ...worker,
        laps: finalLaps
      };
    });

    setIsRunning(false);
    setShowQtyInput(false);

    // Create study object with multi-worker structure
    const study = {
      id: Date.now(),
      studyName,
      startTime: studyStartTime,
      endTime: now,
      totalDuration: now - studyStartTime,
      determinants: allDeterminants,
      workers: workers.map(w => ({
        id: w.id,
        name: w.name,
        performanceRating: w.performanceRating,
        laps: finalWorkerData[w.id].laps
      }))
    };

    setSavedStudies(prev => [study, ...prev]);
    setView('review');
  };

  const calculateSummary = (studyLaps, rating = 100) => {
    const summary = {};
    studyLaps.forEach(lap => {
      if (!summary[lap.determinantId]) {
        summary[lap.determinantId] = { name: lap.determinantName, color: lap.color, totalTime: 0, count: 0, totalUnits: 0, unitsCount: 0 };
      }
      summary[lap.determinantId].totalTime += lap.duration;
      summary[lap.determinantId].count += 1;
      if (lap.units && lap.units > 0) {
        summary[lap.determinantId].totalUnits += lap.units;
        summary[lap.determinantId].unitsCount += 1;
      }
    });
    Object.keys(summary).forEach(key => {
      summary[key].normalizedTime = summary[key].totalTime * (rating / 100);
      // Calculate time per unit if we have units
      if (summary[key].totalUnits > 0) {
        summary[key].timePerUnit = summary[key].normalizedTime / summary[key].totalUnits;
      }
    });
    return summary;
  };

  const exportStudyCSV = (study) => {
    // Check if it's multi-worker format
    if (study.workers) {
      let csv = 'Worker,Lap,Determinant,Duration (s),Normalized (s),Units,Time per Unit (s),Timestamp\n';
      study.workers.forEach(worker => {
        worker.laps.forEach((lap, i) => {
          const durationSec = (lap.duration / 1000).toFixed(2);
          const normalizedSec = ((lap.duration / 1000) * (worker.performanceRating / 100)).toFixed(2);
          const units = lap.units || '';
          const timePerUnit = lap.units ? (parseFloat(normalizedSec) / lap.units).toFixed(3) : '';
          csv += `${worker.name},${i + 1},${lap.determinantName},${durationSec},${normalizedSec},${units},${timePerUnit},${new Date(lap.timestamp).toISOString()}\n`;
        });
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${study.studyName}_${new Date(study.startTime).toISOString().split('T')[0]}.csv`;
      a.click();
    } else {
      // Legacy single-worker format
      let csv = 'Lap,Determinant,Duration (s),Normalized (s),Units,Time per Unit (s),Timestamp\n';
      study.laps.forEach((lap, i) => {
        const durationSec = (lap.duration / 1000).toFixed(2);
        const normalizedSec = ((lap.duration / 1000) * (study.performanceRating / 100)).toFixed(2);
        const units = lap.units || '';
        const timePerUnit = lap.units ? (parseFloat(normalizedSec) / lap.units).toFixed(3) : '';
        csv += `${i + 1},${lap.determinantName},${durationSec},${normalizedSec},${units},${timePerUnit},${new Date(lap.timestamp).toISOString()}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${study.studyName}_${study.workerName}_${new Date(study.startTime).toISOString().split('T')[0]}.csv`;
      a.click();
    }
  };

  const deleteStudy = (studyId) => {
    if (confirm('Delete this study?')) setSavedStudies(prev => prev.filter(s => s.id !== studyId));
  };

  const resetSetup = () => {
    setStudyName('');
    setCustomDeterminants([]);
    setWorkers([{ id: Date.now(), name: '', performanceRating: 100 }]);
    setWorkerData({});
    setSelectedWorkerId(null);
    setShowQtyInput(false);
    setView('home');
  };

  const ClarisLogo = ({ height = 40 }) => (
    <img src={clarisLogo} alt="Claris" style={{ height, width: 'auto' }} />
  );

  const styles = {
    container: { minHeight: '100vh', backgroundColor: '#f8fafc', color: '#1e293b', fontFamily: "'Inter', -apple-system, sans-serif", padding: '16px', maxWidth: '500px', margin: '0 auto' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '2px solid #0099cc20', paddingBottom: '16px' },
    brandSection: { display: 'flex', flexDirection: 'column', gap: '4px' },
    appName: { fontSize: '22px', fontWeight: '700', color: CLARIS_DARK, letterSpacing: '-0.5px', marginTop: '8px' },
    subtext: { fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' },
    button: { padding: '16px 24px', fontSize: '16px', fontWeight: '600', border: 'none', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit', width: '100%', marginBottom: '12px' },
    primaryButton: { backgroundColor: CLARIS_BLUE, color: '#ffffff' },
    secondaryButton: { backgroundColor: '#e2e8f0', color: '#1e293b' },
    dangerButton: { backgroundColor: '#dc2626', color: '#fff' },
    input: { width: '100%', padding: '14px 16px', fontSize: '16px', backgroundColor: '#ffffff', border: '2px solid #e2e8f0', borderRadius: '10px', color: '#1e293b', fontFamily: 'inherit', marginBottom: '12px', boxSizing: 'border-box' },
    label: { display: 'block', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px', fontWeight: '600' },
    card: { backgroundColor: '#ffffff', borderRadius: '14px', padding: '20px', marginBottom: '16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' },
    timer: { fontSize: '56px', fontWeight: '700', textAlign: 'center', fontVariantNumeric: 'tabular-nums', fontFamily: "'SF Mono', monospace", letterSpacing: '-2px', color: CLARIS_BLUE, marginBottom: '8px' },
    lapTimer: { fontSize: '22px', textAlign: 'center', color: '#64748b', marginBottom: '24px', fontFamily: 'monospace' },
    determinantButton: { width: '100%', padding: '20px', fontSize: '18px', fontWeight: '600', border: '3px solid transparent', borderRadius: '14px', cursor: 'pointer', fontFamily: 'inherit', marginBottom: '12px', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    activeBadge: { display: 'inline-block', padding: '4px 10px', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: '6px', fontSize: '11px', marginLeft: '10px', textTransform: 'uppercase', fontWeight: '700' },
    chip: { display: 'inline-flex', alignItems: 'center', padding: '8px 14px', backgroundColor: '#f1f5f9', borderRadius: '20px', fontSize: '14px', marginRight: '8px', marginBottom: '8px', fontWeight: '500' },
    removeChip: { marginLeft: '8px', cursor: 'pointer', opacity: 0.5 },
    summaryRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #f1f5f9' },
    historyItem: { backgroundColor: '#ffffff', borderRadius: '12px', padding: '16px', marginBottom: '10px', border: '1px solid #e2e8f0' },
    smallButton: { padding: '10px 14px', fontSize: '13px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', marginRight: '8px', fontWeight: '600' },
    recordingBadge: { padding: '6px 14px', backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '20px', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' },
    workerCard: { backgroundColor: '#f8fafc', borderRadius: '10px', padding: '16px', marginBottom: '12px', border: '1px solid #e2e8f0' },
    workerTab: { padding: '12px 16px', fontSize: '14px', fontWeight: '600', border: 'none', borderRadius: '10px 10px 0 0', cursor: 'pointer', fontFamily: 'inherit', marginRight: '4px', position: 'relative' },
    activeIndicator: { position: 'absolute', top: '8px', right: '8px', width: '8px', height: '8px', borderRadius: '50%' },
    qtyButton: { padding: '8px 12px', fontSize: '12px', fontWeight: '600', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' },
    qtyModal: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' },
    qtyModalContent: { backgroundColor: '#ffffff', borderRadius: '16px', padding: '20px', width: '100%', maxWidth: '280px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }
  };

  // Qty stepper handlers
  const handleQtyIncrement = () => {
    console.log('INCREMENT clicked, current value:', qtyInputValue);
    const current = parseInt(qtyInputValue, 10) || 0;
    const newVal = String(current + 1);
    console.log('Setting to:', newVal);
    setQtyInputValue(newVal);
  };

  const handleQtyDecrement = () => {
    console.log('DECREMENT clicked, current value:', qtyInputValue);
    const current = parseInt(qtyInputValue, 10) || 0;
    if (current > 0) {
      const newVal = String(current - 1);
      console.log('Setting to:', newVal);
      setQtyInputValue(newVal);
    }
  };

  const handleQtyInputChange = (e) => {
    const val = e.target.value;
    console.log('INPUT changed to:', val);
    // Only allow positive integers (or empty for clearing)
    if (val === '' || /^\d+$/.test(val)) {
      setQtyInputValue(val);
    }
  };

  const handleQtyFocus = (e) => {
    console.log('INPUT focused');
    // Auto-select all text on focus
    e.target.select();
  };

  const stepperButtonStyle = {
    width: '52px',
    height: '52px',
    minWidth: '52px',
    fontSize: '24px',
    fontWeight: '600',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e2e8f0',
    color: CLARIS_DARK
  };

  // Get active determinant for qty modal
  const qtyModalActiveDet = showQtyInput && selectedWorkerId ? workerData[selectedWorkerId]?.activeDeterminant : null;

  if (view === 'home') {
    return (
      <div style={styles.container}>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
        <div style={styles.header}>
          <div style={styles.brandSection}>
            <ClarisLogo height={36} />
            <div style={styles.appName}>StandardBuilder</div>
          </div>
        </div>
        <button style={{...styles.button, ...styles.primaryButton}} onClick={() => setView('setup')}>+ New Time Study</button>
        <button style={{...styles.button, ...styles.secondaryButton}} onClick={() => setView('history')}>View History ({savedStudies.length})</button>
        <div style={{...styles.card, marginTop: '24px'}}>
          <div style={{fontSize: '14px', color: '#64748b', marginBottom: '12px', fontWeight: '600'}}>How it works</div>
          <ol style={{margin: 0, paddingLeft: '20px', fontSize: '14px', lineHeight: '2', color: '#475569'}}>
            <li>Define your task determinants</li>
            <li>Add workers with performance ratings</li>
            <li>Start study — observe multiple workers</li>
            <li>Tap +qty to record units (optional)</li>
            <li>End study & review normalized times</li>
          </ol>
        </div>
        <div style={{textAlign: 'center', marginTop: '32px', fontSize: '12px', color: '#94a3b8'}}>Engineered Labor Standards Tool</div>
      </div>
    );
  }

  if (view === 'setup') {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.brandSection}>
            <ClarisLogo height={28} />
            <div style={{...styles.appName, fontSize: '18px', marginTop: '4px'}}>Study Setup</div>
          </div>
          <button style={{...styles.smallButton, backgroundColor: '#f1f5f9', color: '#64748b'}} onClick={() => setView('home')}>Cancel</button>
        </div>

        <div style={styles.card}>
          <label style={styles.label}>Study Name</label>
          <input type="text" value={studyName} onChange={(e) => setStudyName(e.target.value)} placeholder="e.g., Pick to Cart - Zone A" style={styles.input} />
        </div>

        <div style={styles.card}>
          <label style={styles.label}>Workers ({workers.filter(w => w.name.trim()).length})</label>

          {workers.map((worker, index) => (
            <div key={worker.id} style={styles.workerCard}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px'}}>
                <span style={{fontSize: '12px', color: '#94a3b8', fontWeight: '600'}}>Worker {index + 1}</span>
                {workers.length > 1 && (
                  <button
                    onClick={() => removeWorker(worker.id)}
                    style={{...styles.smallButton, backgroundColor: '#fef2f2', color: '#dc2626', marginRight: 0, padding: '6px 10px', fontSize: '12px'}}
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={worker.name}
                onChange={(e) => updateWorker(worker.id, 'name', e.target.value)}
                placeholder="Worker name"
                style={{...styles.input, marginBottom: '8px'}}
              />
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                <span style={{fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap'}}>Rating:</span>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={worker.performanceRating}
                  onChange={(e) => updateWorker(worker.id, 'performanceRating', parseInt(e.target.value))}
                  style={{flex: 1, accentColor: CLARIS_BLUE}}
                />
                <input
                  type="number"
                  value={worker.performanceRating}
                  onChange={(e) => updateWorker(worker.id, 'performanceRating', parseInt(e.target.value) || 100)}
                  style={{...styles.input, width: '70px', marginBottom: 0, textAlign: 'center', padding: '8px'}}
                />
                <span style={{fontSize: '12px', color: '#64748b'}}>%</span>
              </div>
            </div>
          ))}

          <div style={{display: 'flex', gap: '8px', marginTop: '8px'}}>
            <input
              type="text"
              value={newWorkerName}
              onChange={(e) => setNewWorkerName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addWorker()}
              placeholder="Add another worker..."
              style={{...styles.input, marginBottom: 0, flex: 1}}
            />
            <button onClick={addWorker} style={{...styles.smallButton, backgroundColor: '#10b981', color: '#fff', padding: '14px 18px'}}>Add</button>
          </div>
          <div style={{fontSize: '12px', color: '#94a3b8', marginTop: '8px'}}>Minimum 1 worker required</div>
        </div>

        <div style={styles.card}>
          <label style={styles.label}>Determinants</label>
          <div style={{marginBottom: '16px'}}>
            <div style={{fontSize: '12px', color: '#94a3b8', marginBottom: '8px'}}>Default (always included):</div>
            {DEFAULT_DETERMINANTS.map(d => <span key={d.id} style={{...styles.chip, borderLeft: `4px solid ${d.color}`}}>{d.name}</span>)}
          </div>
          {customDeterminants.length > 0 && (
            <div style={{marginBottom: '16px'}}>
              <div style={{fontSize: '12px', color: '#94a3b8', marginBottom: '8px'}}>Custom:</div>
              {customDeterminants.map(d => <span key={d.id} style={{...styles.chip, borderLeft: `4px solid ${d.color}`}}>{d.name}<span style={styles.removeChip} onClick={() => removeCustomDeterminant(d.id)}>✕</span></span>)}
            </div>
          )}
          <div style={{display: 'flex', gap: '8px'}}>
            <input type="text" value={newDeterminantName} onChange={(e) => setNewDeterminantName(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && addCustomDeterminant()} placeholder="Add determinant..." style={{...styles.input, marginBottom: 0, flex: 1}} />
            <button onClick={addCustomDeterminant} style={{...styles.smallButton, backgroundColor: '#10b981', color: '#fff', padding: '14px 18px'}}>Add</button>
          </div>
        </div>

        <button style={{...styles.button, ...styles.primaryButton}} onClick={startStudy}>Start Study</button>
      </div>
    );
  }

  if (view === 'study') {
    const selectedWorker = workers.find(w => w.id === selectedWorkerId);
    const selectedWorkerData = workerData[selectedWorkerId] || { laps: [], activeDeterminant: null, lapStartTime: null, pendingUnits: null };
    const elapsedTime = studyStartTime ? currentTime - studyStartTime : 0;
    const currentLapTime = selectedWorkerData.activeDeterminant && selectedWorkerData.lapStartTime
      ? currentTime - selectedWorkerData.lapStartTime
      : 0;

    return (
      <div style={{...styles.container, backgroundColor: '#f1f5f9'}}>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>

        {/* Qty Input Modal - rendered inline to avoid component recreation issues */}
        {showQtyInput && (
          <div style={styles.qtyModal} onClick={() => setShowQtyInput(false)}>
            <div style={styles.qtyModalContent} onClick={e => e.stopPropagation()}>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Units for</div>
                <div style={{ fontSize: '16px', fontWeight: '600', color: qtyModalActiveDet?.color }}>{qtyModalActiveDet?.name}</div>
              </div>

              {/* Stepper with typeable input: [ - ] [ input ] [ + ] */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <button
                  onClick={(e) => { e.stopPropagation(); handleQtyDecrement(); }}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={stepperButtonStyle}
                  type="button"
                >
                  −
                </button>
                <input
                  ref={qtyInputRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={qtyInputValue}
                  onChange={handleQtyInputChange}
                  onKeyPress={handleQtyKeyPress}
                  onFocus={handleQtyFocus}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  placeholder="0"
                  style={{
                    flex: 1,
                    height: '52px',
                    minHeight: '44px',
                    fontSize: '24px',
                    fontWeight: '600',
                    textAlign: 'center',
                    padding: '8px 12px',
                    backgroundColor: '#ffffff',
                    border: '2px solid #e2e8f0',
                    borderRadius: '12px',
                    color: CLARIS_DARK,
                    fontFamily: 'inherit',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
                <button
                  onClick={(e) => { e.stopPropagation(); handleQtyIncrement(); }}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={stepperButtonStyle}
                  type="button"
                >
                  +
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setShowQtyInput(false)}
                  style={{ ...styles.smallButton, backgroundColor: '#e2e8f0', color: '#64748b', flex: 1, marginRight: 0, padding: '14px' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleQtySave}
                  style={{ ...styles.smallButton, backgroundColor: CLARIS_BLUE, color: '#fff', flex: 1, marginRight: 0, padding: '14px' }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={styles.header}>
          <div>
            <div style={{fontSize: '16px', fontWeight: '700', color: CLARIS_DARK}}>{studyName}</div>
            <div style={{...styles.subtext, marginTop: '2px'}}>{workers.length} worker{workers.length > 1 ? 's' : ''}</div>
          </div>
          {isRunning && <div style={styles.recordingBadge}><div style={{width: '8px', height: '8px', backgroundColor: '#16a34a', borderRadius: '50%', animation: 'pulse 1.5s infinite'}}></div>REC</div>}
        </div>

        {/* Worker Tabs */}
        <div style={{display: 'flex', marginBottom: '16px', overflowX: 'auto'}}>
          {workers.map(worker => {
            const isSelected = worker.id === selectedWorkerId;
            const wData = workerData[worker.id];
            const hasActive = wData?.activeDeterminant != null;

            return (
              <button
                key={worker.id}
                onClick={() => setSelectedWorkerId(worker.id)}
                style={{
                  ...styles.workerTab,
                  backgroundColor: isSelected ? '#ffffff' : '#e2e8f0',
                  color: isSelected ? CLARIS_DARK : '#64748b',
                  borderBottom: isSelected ? '2px solid #ffffff' : '2px solid #e2e8f0',
                  boxShadow: isSelected ? '0 -2px 4px rgba(0,0,0,0.05)' : 'none'
                }}
              >
                {worker.name}
                <span style={{fontSize: '11px', color: '#94a3b8', marginLeft: '6px'}}>{worker.performanceRating}%</span>
                {hasActive && (
                  <div style={{
                    ...styles.activeIndicator,
                    backgroundColor: wData.activeDeterminant.color,
                    animation: 'pulse 1.5s infinite'
                  }}></div>
                )}
              </button>
            );
          })}
        </div>

        <div style={{...styles.card, textAlign: 'center', padding: '24px'}}>
          <div style={{fontSize: '12px', color: '#94a3b8', marginBottom: '8px'}}>Study Time</div>
          <div style={styles.timer}>{formatTime(elapsedTime)}</div>
          {selectedWorkerData.activeDeterminant && (
            <div style={styles.lapTimer}>
              <span style={{color: selectedWorkerData.activeDeterminant.color, fontSize: '24px'}}>●</span> {selectedWorkerData.activeDeterminant.name}: {formatTime(currentLapTime)}
              {selectedWorkerData.pendingUnits && (
                <span style={{color: '#94a3b8', fontSize: '14px', marginLeft: '8px'}}>({selectedWorkerData.pendingUnits} units)</span>
              )}
            </div>
          )}
          {!selectedWorkerData.activeDeterminant && isRunning && (
            <div style={{...styles.lapTimer, color: '#ef4444', fontSize: '14px'}}>Select a determinant for {selectedWorker?.name}</div>
          )}
        </div>

        <div style={{marginBottom: '24px'}}>
          {allDeterminants.map(d => {
            const isActive = selectedWorkerData.activeDeterminant?.id === d.id;
            const pendingUnits = isActive ? selectedWorkerData.pendingUnits : null;

            return (
              <button
                key={d.id}
                onClick={() => switchDeterminant(d)}
                style={{
                  ...styles.determinantButton,
                  backgroundColor: isActive ? d.color : '#ffffff',
                  color: isActive ? '#ffffff' : d.color,
                  borderColor: d.color,
                  transform: isActive ? 'scale(1.02)' : 'scale(1)',
                  boxShadow: isActive ? `0 4px 20px ${d.color}40` : '0 1px 3px rgba(0,0,0,0.08)'
                }}
              >
                <span>
                  {d.name}
                  {isActive && <span style={styles.activeBadge}>Active</span>}
                </span>

                {isActive && (
                  <button
                    onClick={handleQtyButtonTap}
                    style={{
                      ...styles.qtyButton,
                      backgroundColor: pendingUnits ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.2)',
                      color: '#ffffff'
                    }}
                  >
                    {pendingUnits ? `${pendingUnits} units` : '+qty'}
                  </button>
                )}
              </button>
            );
          })}
        </div>

        {selectedWorkerData.laps.length > 0 && (
          <div style={{...styles.card, maxHeight: '140px', overflowY: 'auto'}}>
            <div style={{fontSize: '12px', color: '#64748b', marginBottom: '8px', fontWeight: '600'}}>{selectedWorker?.name}'s laps ({selectedWorkerData.laps.length})</div>
            {[...selectedWorkerData.laps].reverse().slice(0, 5).map((lap, i) => (
              <div key={i} style={{fontSize: '13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between'}}>
                <span><span style={{color: lap.color}}>●</span> {lap.determinantName}</span>
                <span style={{fontFamily: 'monospace', color: '#64748b'}}>
                  {formatTimeSeconds(lap.duration)}
                  {lap.units && <span style={{color: '#94a3b8'}}> ({lap.units} units)</span>}
                </span>
              </div>
            ))}
          </div>
        )}

        <button style={{...styles.button, ...styles.dangerButton, marginTop: '16px'}} onClick={endStudy}>End Study</button>
      </div>
    );
  }

  if (view === 'review') {
    const lastStudy = savedStudies[0];

    // Handle both multi-worker and legacy single-worker formats
    const studyWorkers = lastStudy?.workers || (lastStudy ? [{
      id: 1,
      name: lastStudy.workerName,
      performanceRating: lastStudy.performanceRating,
      laps: lastStudy.laps
    }] : []);

    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.brandSection}>
            <ClarisLogo height={28} />
            <div style={{...styles.appName, fontSize: '18px', marginTop: '4px'}}>Study Complete</div>
          </div>
        </div>

        <div style={styles.card}>
          <div style={{marginBottom: '16px'}}>
            <div style={styles.subtext}>Study</div>
            <div style={{fontSize: '18px', fontWeight: '600'}}>{lastStudy?.studyName}</div>
          </div>
          <div style={{fontSize: '13px', color: '#64748b'}}>
            {studyWorkers.length} worker{studyWorkers.length > 1 ? 's' : ''} • {formatTime(lastStudy?.totalDuration || 0)} total
          </div>
        </div>

        {studyWorkers.map(worker => {
          const summary = calculateSummary(worker.laps, worker.performanceRating);
          const totalObserved = Object.values(summary).reduce((acc, s) => acc + s.totalTime, 0);
          const totalNormalized = Object.values(summary).reduce((acc, s) => acc + s.normalizedTime, 0);
          const totalUnits = Object.values(summary).reduce((acc, s) => acc + s.totalUnits, 0);

          return (
            <div key={worker.id} style={styles.card}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9'}}>
                <div>
                  <div style={{fontSize: '16px', fontWeight: '600', color: CLARIS_DARK}}>{worker.name}</div>
                  <div style={{fontSize: '12px', color: '#94a3b8'}}>{worker.performanceRating}% rating</div>
                </div>
                <div style={{textAlign: 'right'}}>
                  <div style={{fontSize: '12px', color: '#94a3b8'}}>Normalized</div>
                  <div style={{fontSize: '20px', fontWeight: '700', color: CLARIS_BLUE, fontFamily: 'monospace'}}>{formatTime(totalNormalized)}</div>
                </div>
              </div>

              <div style={{display: 'flex', justifyContent: 'space-between', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', marginBottom: '16px'}}>
                <div>
                  <div style={{fontSize: '11px', color: '#94a3b8'}}>Observed</div>
                  <div style={{fontSize: '16px', fontWeight: '600', fontFamily: 'monospace'}}>{formatTime(totalObserved)}</div>
                </div>
                <div style={{textAlign: 'center'}}>
                  <div style={{fontSize: '11px', color: '#94a3b8'}}>Observations</div>
                  <div style={{fontSize: '16px', fontWeight: '600'}}>{worker.laps.length}</div>
                </div>
                {totalUnits > 0 && (
                  <div style={{textAlign: 'right'}}>
                    <div style={{fontSize: '11px', color: '#94a3b8'}}>Total Units</div>
                    <div style={{fontSize: '16px', fontWeight: '600'}}>{totalUnits}</div>
                  </div>
                )}
              </div>

              {Object.entries(summary).map(([id, data]) => (
                <div key={id} style={{...styles.summaryRow, padding: '10px 0', flexDirection: 'column', alignItems: 'stretch', gap: '4px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                      <span style={{color: data.color, fontSize: '14px'}}>●</span>
                      <div>
                        <div style={{fontWeight: '500', fontSize: '14px'}}>{data.name}</div>
                        <div style={{fontSize: '11px', color: '#94a3b8'}}>{data.count} obs</div>
                      </div>
                    </div>
                    <div style={{textAlign: 'right', fontFamily: 'monospace', fontSize: '13px'}}>
                      <div style={{color: '#64748b'}}>{formatTimeSeconds(data.totalTime)}</div>
                      <div style={{color: CLARIS_BLUE, fontWeight: '600'}}>→ {formatTimeSeconds(data.normalizedTime)}</div>
                    </div>
                  </div>
                  {data.totalUnits > 0 && (
                    <div style={{display: 'flex', justifyContent: 'flex-end', gap: '12px', fontSize: '12px', color: '#64748b', paddingTop: '4px'}}>
                      <span>{data.totalUnits} units</span>
                      <span style={{color: CLARIS_BLUE, fontWeight: '600'}}>{(data.timePerUnit / 1000).toFixed(2)}s/unit</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}

        <button style={{...styles.button, ...styles.secondaryButton}} onClick={() => exportStudyCSV(lastStudy)}>Export CSV (All Workers)</button>
        <button style={{...styles.button, ...styles.primaryButton}} onClick={resetSetup}>+ New Study</button>
        <button style={{...styles.button, backgroundColor: 'transparent', color: '#64748b', border: '1px solid #e2e8f0'}} onClick={() => setView('history')}>View All Studies</button>
      </div>
    );
  }

  if (view === 'history') {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.brandSection}>
            <ClarisLogo height={28} />
            <div style={{...styles.appName, fontSize: '18px', marginTop: '4px'}}>Study History</div>
          </div>
          <button style={{...styles.smallButton, backgroundColor: '#f1f5f9', color: '#64748b'}} onClick={() => setView('home')}>Back</button>
        </div>
        <div style={{...styles.subtext, marginBottom: '16px'}}>{savedStudies.length} studies saved</div>
        {savedStudies.length === 0 ? (
          <div style={{textAlign: 'center', padding: '48px 24px', color: '#94a3b8'}}>
            <div style={{fontSize: '48px', marginBottom: '12px'}}>📋</div>
            No studies yet. Start your first time study!
          </div>
        ) : (
          savedStudies.map(study => {
            // Handle both multi-worker and legacy formats
            const studyWorkers = study.workers || [{
              name: study.workerName,
              performanceRating: study.performanceRating,
              laps: study.laps
            }];

            const totalNormalized = studyWorkers.reduce((total, worker) => {
              const summary = calculateSummary(worker.laps, worker.performanceRating);
              return total + Object.values(summary).reduce((acc, s) => acc + s.normalizedTime, 0);
            }, 0);

            return (
              <div key={study.id} style={styles.historyItem}>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                  <div style={{fontWeight: '600', color: CLARIS_DARK}}>{study.studyName}</div>
                  <div style={{fontSize: '12px', color: '#94a3b8'}}>{new Date(study.startTime).toLocaleDateString()}</div>
                </div>
                <div style={{fontSize: '13px', color: '#64748b', marginBottom: '8px'}}>
                  {studyWorkers.length} worker{studyWorkers.length > 1 ? 's' : ''}: {studyWorkers.map(w => w.name).join(', ')}
                </div>
                <div style={{fontSize: '13px', color: '#64748b', marginBottom: '12px'}}>
                  Total normalized: <span style={{color: CLARIS_BLUE, fontWeight: '600'}}>{formatTime(totalNormalized)}</span>
                </div>
                <div>
                  <button style={{...styles.smallButton, backgroundColor: '#f1f5f9', color: '#475569'}} onClick={() => exportStudyCSV(study)}>Export</button>
                  <button style={{...styles.smallButton, backgroundColor: '#fef2f2', color: '#dc2626'}} onClick={() => deleteStudy(study.id)}>Delete</button>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  return null;
}
