import React, { useEffect, useRef, useState } from 'react';
import Login from './pages/Login';
import HomePage from './pages/HomePage';
import HealthForm from './components/HealthForm';
import ImageScreening from './components/ImageScreening';
import WatchConnectivity from './components/WatchConnectivity';
import { healthService } from './services/healthService';

const navItems = [
  { key: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
  { key: 'history', icon: 'history', label: 'History' },
  { key: 'watch', icon: 'watch', label: 'Watch' },
  { key: 'wellness', icon: 'wellness', label: 'Wellness' },
  { key: 'prediction', icon: 'prediction', label: 'AI Reports' },
  { key: 'image-screening', icon: 'screening', label: 'Screening' },
  { key: 'assistant', icon: 'assistant', label: 'Chatbot' },
  { key: 'reports', icon: 'reports', label: 'Reports' },
  { key: 'profile', icon: 'profile', label: 'Profile' },
];

const DockIcon = ({ name }) => {
  const sharedProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  const shapes = {
    dashboard: (
      <g {...sharedProps}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </g>
    ),
    history: (
      <g {...sharedProps}>
        <path d="M4 19.5h16M4.5 18V5" />
        <path d="m6.5 15 4-4 3 2 5-6" />
        <path d="M15.5 7H19v3.5" />
      </g>
    ),
    wellness: (
      <g {...sharedProps}>
        <path d="M20 5c-6.5 0-12 2.7-12 8.1A5.9 5.9 0 0 0 14 19c5.3 0 6-8.1 6-14Z" />
        <path d="M4 20c2.5-4.5 5.6-7.4 10-10" />
      </g>
    ),
    watch: (
      <g {...sharedProps}>
        <path d="M8 4.5h8M8 19.5h8" />
        <rect x="6" y="6" width="12" height="12" rx="4" />
        <path d="M9 12h1.5l1-2 1.5 4 1-2H15" />
      </g>
    ),
    prediction: (
      <g {...sharedProps}>
        <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.8 2.8m6.4 6.4L18 18m0-12-2.8 2.8m-6.4 6.4L6 18" />
        <circle cx="12" cy="12" r="3.5" />
      </g>
    ),
    screening: (
      <g {...sharedProps}>
        <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
        <path d="M12 8v8M8 12h8" />
      </g>
    ),
    assistant: (
      <g {...sharedProps}>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" />
        <path d="M8 8.5h8M8 12h5" />
      </g>
    ),
    reports: (
      <g {...sharedProps}>
        <path d="M7 3.5h7l4.5 4.5v12A1.5 1.5 0 0 1 17 21.5H7A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5Z" />
        <path d="M14 3.5V8h4.5M8.5 12h7M8.5 15.5h7M8.5 19h4" />
      </g>
    ),
    profile: (
      <g {...sharedProps}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </g>
    ),
  };

  return (
    <svg className="dock-icon" viewBox="0 0 24 24" aria-hidden="true">
      {shapes[name]}
    </svg>
  );
};

const pageCopy = {
  dashboard: ['', 'Your health overview for today.'],
  history: ['Health History', 'Review your recent health readings.'],
  wellness: ['Daily Wellness', 'Small, repeatable actions shaped by your latest check-in.'],
  watch: ['Smartwatch', 'Connect a compatible Bluetooth heart-rate device.'],
  prediction: ['AI Report Analysis', 'Upload a health report to extract measurements and suggested next steps.'],
  'image-screening': ['Image Screening', 'Review an image and find safe next steps.'],
  assistant: ['Health Chatbot', 'Ask questions about your health and wellness.'],
  reports: ['Health Reports', 'Your health summaries and assessments.'],
  profile: ['Your Profile', 'Manage your personal health information.'],
};

const profileAvatars = [
  { id: 'avatar_1', emoji: '👩🏻', label: 'Ava', gender: 1 },
  { id: 'avatar_2', emoji: '👨🏽', label: 'Noah', gender: 0 },
  { id: 'avatar_3', emoji: '👩🏽', label: 'Mia', gender: 1 },
  { id: 'avatar_4', emoji: '👨🏻', label: 'Leo', gender: 0 },
  { id: 'avatar_5', emoji: '👩🏿', label: 'Zuri', gender: 1 },
  { id: 'avatar_6', emoji: '👨🏿', label: 'Kai', gender: 0 },
];

const getDefaultProfileAvatar = (gender) => (
  profileAvatars.find((avatar) => avatar.gender === Number(gender)) || profileAvatars[0]
);

const getProfileAvatar = (avatarId, gender) => {
  const avatar = profileAvatars.find((option) => option.id === avatarId);
  if (avatar && (gender === undefined || gender === null || avatar.gender === Number(gender))) {
    return avatar;
  }
  return getDefaultProfileAvatar(gender);
};

const getLocalDateKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWellnessGoals = (record) => {
  const data = record?.data || {};
  const goals = [
    {
      id: 'movement',
      title: data.exercise ? 'Keep your movement routine' : 'Add a short movement break',
      detail: data.exercise
        ? 'Make time for the activity that already works for you.'
        : 'Choose a comfortable 10-minute walk or stretch break today.',
    },
    {
      id: 'checkin',
      title: 'Notice how you feel',
      detail: 'Take a minute to note your energy, mood, and any changes you want to discuss at your next visit.',
    },
    {
      id: 'routine',
      title: 'Protect a steady sleep routine',
      detail: 'Pick a realistic wind-down time and give yourself room to rest.',
    },
  ];

  if (Number(data.smoking) === 1) {
    goals[1] = {
      id: 'support',
      title: 'Choose one smoke-free moment',
      detail: 'Notice one trigger and consider asking a healthcare professional about support when you are ready.',
    };
  } else if (Number(data.prevalent_hyp) === 1 || Number(data.bp_meds) === 1) {
    goals[1] = {
      id: 'blood-pressure',
      title: 'Keep a calm blood-pressure check-in',
      detail: 'If you already monitor at home, follow your clinician’s measurement instructions and bring the readings to your next visit.',
    };
  }

  return goals;
};

const isHealthAssessmentRecord = (record) => {
  const data = record?.data;
  return Boolean(data && [
    'age', 'gender', 'systolic_bp', 'diastolic_bp', 'blood_sugar', 'bmi', 'heart_rate',
    'smoking', 'exercise', 'cigs_per_day', 'bp_meds', 'prevalent_stroke', 'prevalent_hyp',
    'diabetes', 'tot_chol',
  ].every((key) => data[key] !== undefined && data[key] !== null));
};

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

function App() {
  const hasAccountAction = useRef(
    new URL(window.location.href).searchParams.has('verify_email')
    || new URL(window.location.href).searchParams.has('reset_password')
  );
  const [view, setView] = useState('dashboard');
  const [showLogin, setShowLogin] = useState(hasAccountAction.current);
  const [loginMode, setLoginMode] = useState('login');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('health_theme') === 'light' ? 'light' : 'dark';
    } catch (error) {
      return 'dark';
    }
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [healthHistory, setHealthHistory] = useState([]);
  const [analysisActivities, setAnalysisActivities] = useState([]);
  const [latestPrediction, setLatestPrediction] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [reportsReloadKey, setReportsReloadKey] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [wellnessDay, setWellnessDay] = useState(getLocalDateKey);
  const [completedWellnessGoals, setCompletedWellnessGoals] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileNotice, setProfileNotice] = useState('');
  const [profileUsername, setProfileUsername] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    age: '',
    gender: '',
    height_cm: '',
    weight_kg: '',
    blood_group: '',
    avatar_id: getDefaultProfileAvatar(user?.gender).id,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('health_theme', theme);
    } catch (error) {
      // The selected theme still applies for this session if storage is unavailable.
    }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    if (!user?.user_id) {
      setCompletedWellnessGoals([]);
      return;
    }
    const storageKey = `health_wellness_${user.user_id}_${wellnessDay}`;
    try {
      const savedGoals = JSON.parse(localStorage.getItem(storageKey) || '[]');
      setCompletedWellnessGoals(Array.isArray(savedGoals) ? savedGoals : []);
    } catch (error) {
      setCompletedWellnessGoals([]);
    }
  }, [user?.user_id, wellnessDay]);

  useEffect(() => {
    const refreshDay = () => setWellnessDay(getLocalDateKey());
    const timer = window.setInterval(refreshDay, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const toggleWellnessGoal = (goalId) => {
    const nextCompleted = completedWellnessGoals.includes(goalId)
      ? completedWellnessGoals.filter((id) => id !== goalId)
      : [...completedWellnessGoals, goalId];
    setCompletedWellnessGoals(nextCompleted);
    try {
      localStorage.setItem(`health_wellness_${user.user_id}_${wellnessDay}`, JSON.stringify(nextCompleted));
    } catch (error) {
      // Keep today's check-ins available in this session if browser storage is unavailable.
    }
  };

  const exportHealthData = () => {
    const exportPayload = {
      exported_at: new Date().toISOString(),
      profile: user,
      health_readings: healthHistory,
      saved_results: savedReports,
    };
    const file = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `smart-health-export-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
  };

  useEffect(() => {
    if (hasAccountAction.current) {
      return;
    }

    const savedUser = localStorage.getItem('health_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setIsAuthenticated(true);
      } catch (error) {
        localStorage.removeItem('health_user');
        setHistoryError('Saved login information was invalid. Please sign in again.');
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?.user_id) return undefined;

    let cancelled = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const records = await healthService.getUserHistory(user.user_id);
        const sortedRecords = [...records].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        if (cancelled) return;
        setHealthHistory(sortedRecords);

        const latestRecord = [...sortedRecords].reverse().find(isHealthAssessmentRecord);
        if (latestRecord?.data) {
          const prediction = await healthService.predictRisk(latestRecord.data);
          if (!cancelled) {
            setLatestPrediction({ data: latestRecord.data, prediction, timestamp: latestRecord.timestamp });
          }
        } else if (!cancelled) {
          setLatestPrediction(null);
        }
      } catch (error) {
        if (!cancelled) {
          setHistoryError('Could not load your saved health results. Please check your connection and try again.');
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    loadHistory();
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.user_id]);

  useEffect(() => {
    if (!isAuthenticated || !user?.user_id) {
      setAnalysisActivities([]);
      return;
    }
    try {
      const savedActivities = localStorage.getItem(`health_activity_${user.user_id}`);
      setAnalysisActivities(savedActivities ? JSON.parse(savedActivities) : []);
    } catch (error) {
      setAnalysisActivities([]);
    }
  }, [isAuthenticated, user?.user_id]);

  useEffect(() => {
    if (!isAuthenticated || !user?.user_id) {
      setSavedReports([]);
      return undefined;
    }

    let cancelled = false;
    setReportsLoading(true);
    setReportsError('');
    healthService.getReportResults(user.user_id)
      .then((reports) => {
        if (!cancelled) {
          setSavedReports((current) => [
            ...reports,
            ...current.filter((report) => String(report._id).startsWith('pending-')),
          ]);
        }
      })
      .catch(() => {
        if (!cancelled) setReportsError('Could not load saved reports. Check your connection and try again.');
      })
      .finally(() => {
        if (!cancelled) setReportsLoading(false);
      });

    return () => { cancelled = true; };
  }, [isAuthenticated, user?.user_id, reportsReloadKey]);

  const addAnalysisActivity = (activity) => {
    const entry = { ...activity, id: `${Date.now()}-${Math.random()}`, timestamp: activity.timestamp || new Date().toISOString() };
    const next = [...analysisActivities, entry];
    setAnalysisActivities(next);
    if (user?.user_id) {
      try {
        localStorage.setItem(`health_activity_${user.user_id}`, JSON.stringify(next));
      } catch (error) {
        // Keep this result visible for the current session if browser storage is unavailable.
      }
    }
  };

  const saveAnalysisResult = async (resultType, result, timestamp) => {
    if (!user?.user_id) return;
    const localId = `pending-${Date.now()}-${Math.random()}`;
    const pendingReport = {
      _id: localId,
      user_id: user.user_id,
      result_type: resultType,
      result,
      timestamp: timestamp || new Date().toISOString(),
    };
    setSavedReports((current) => [pendingReport, ...current]);
    setReportsError('');
    try {
      const savedReport = await healthService.saveReportResult(
        user.user_id,
        resultType,
        result,
        pendingReport.timestamp
      );
      setSavedReports((current) => [
        savedReport,
        ...current.filter((item) => item._id !== localId && item._id !== savedReport._id),
      ]);
    } catch (error) {
      setReportsError('This result is visible for now, but could not be saved. Check the backend storage and try again.');
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    setHealthHistory([]);
    setLatestPrediction(null);
    setHistoryError('');
    setView('dashboard');
    localStorage.setItem('health_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setIsAuthenticated(false);
    setShowLogin(false);
    setLoginMode('login');
    setHealthHistory([]);
    setLatestPrediction(null);
    setHistoryError('');
    localStorage.removeItem('health_user');
  };

  const handleChatSubmit = async (event) => {
    event.preventDefault();
    const content = chatDraft.trim();
    if (!content || chatLoading) return;

    const nextMessages = [...chatMessages, { role: 'user', content }];
    setChatMessages(nextMessages);
    setChatDraft('');
    setChatError('');
    setChatLoading(true);

    try {
      const response = await healthService.chat(nextMessages.slice(-20));
      setChatMessages((current) => [...current, { role: 'assistant', content: response.reply }]);
    } catch (error) {
      const detail = error.response?.data?.detail;
      setChatError(typeof detail === 'string' ? detail : 'Could not send your question. Please try again.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleReportAnalysisComplete = (analysis) => {
    saveAnalysisResult('health-report', analysis, analysis.analyzed_at);
    addAnalysisActivity({
      type: 'Health report analysis',
      timestamp: analysis.analyzed_at,
      summary: `${analysis.file_name}: ${analysis.summary}`,
    });
    setView('reports');
  };

  const handleImageScreeningComplete = ({ imageType, fileName, result }) => {
    const detail = imageType === 'bone-xray'
      ? result.prediction
      : result.matches.map((match) => match.category.replaceAll('_', ' ')).join(', ');
    addAnalysisActivity({
      type: imageType === 'bone-xray' ? 'Bone X-ray screening' : 'Skin image screening',
      summary: `${fileName}: ${detail}`,
    });
    saveAnalysisResult(imageType === 'bone-xray' ? 'bone-xray' : 'skin-scan', {
      file_name: fileName,
      ...result,
    });
  };

  const healthAssessmentHistory = healthHistory.filter(isHealthAssessmentRecord);
  const latestRecord = [...healthAssessmentHistory].reverse()[0];
  const latestHeartRateEntry = [...healthHistory].reverse().find((entry) => (
    entry.data?.heart_rate !== undefined && entry.data?.heart_rate !== null
  ));
  const dashboardVitalsRecord = latestRecord || latestHeartRateEntry ? {
    data: {
      ...(latestRecord?.data || {}),
      ...(latestHeartRateEntry ? { heart_rate: latestHeartRateEntry.data.heart_rate } : {}),
    },
  } : null;
  const beginProfileEdit = () => {
    setProfileUsername(user?.username || (user?.user_id === 'admin_123' ? 'admin' : user?.user_id === 'user_456' ? 'user' : ''));
    setProfilePassword('');
    setProfileForm({
      name: user?.name || '',
      age: user?.age ?? latestRecord?.data.age ?? '',
      gender: user?.gender ?? '',
      height_cm: user?.height_cm ?? '',
      weight_kg: user?.weight_kg ?? '',
      blood_group: user?.blood_group || '',
      avatar_id: getProfileAvatar(user?.avatar_id, user?.gender).id,
    });
    setProfileError('');
    setProfileNotice('');
    setEditingProfile(true);
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileNotice('');
    setProfileSaving(true);
    try {
      const response = await healthService.updateProfile({
        user_id: user.user_id,
        username: profileUsername.trim(),
        password: profilePassword,
        name: profileForm.name.trim(),
        age: Number(profileForm.age),
        gender: Number(profileForm.gender),
        height_cm: profileForm.height_cm === '' ? null : Number(profileForm.height_cm),
        weight_kg: profileForm.weight_kg === '' ? null : Number(profileForm.weight_kg),
        blood_group: profileForm.blood_group || null,
        avatar_id: profileForm.avatar_id,
      });
      const updatedUser = { ...user, username: profileUsername.trim(), ...response.profile };
      setUser(updatedUser);
      localStorage.setItem('health_user', JSON.stringify(updatedUser));
      setProfilePassword('');
      setEditingProfile(false);
      setProfileNotice('Your profile was updated.');
    } catch (error) {
      const detail = error.response?.data?.detail;
      setProfileError(typeof detail === 'string' ? detail : 'Could not update your profile. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleProfileFieldChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((current) => {
      if (name !== 'gender') {
        return { ...current, [name]: value };
      }
      return {
        ...current,
        gender: value,
        avatar_id: getDefaultProfileAvatar(value).id,
      };
    });
  };

  const filteredHealthHistory = [...healthHistory]
    .reverse()
    .filter((entry) => {
      const readingText = Object.values(entry.data || {}).filter((value) => value !== null && value !== undefined).join(' ');
      const searchText = `${new Date(entry.timestamp).toLocaleString()} ${readingText}`.toLowerCase();
      return searchText.includes(historySearch.trim().toLowerCase());
    });

  if (!isAuthenticated) {
    if (!showLogin) {
      return <HomePage
        onSignIn={() => { setLoginMode('login'); setShowLogin(true); }}
        onRegister={() => { setLoginMode('register'); setShowLogin(true); }}
      />;
    }
    return <Login
      onLogin={handleLogin}
      onBackHome={() => setShowLogin(false)}
      initialMode={loginMode}
      theme={theme}
      onToggleTheme={toggleTheme}
    />;
  }

  const [pageTitle, pageSubtitle] = pageCopy[view];

  return (
    <div className="app-shell">
      <aside
        className="sidebar glass-panel"
      >
        <div className="brand-row">
          <img className="brand-mark" src="/smart-health-mark.png" alt="" />
          <div className="brand-text">
            <span className="brand-main">Smart</span>
            <span className="brand-accent">Health</span>
          </div>
        </div>

        <div className="nav-block">
          <p className="nav-title">Main Menu</p>
          <div className="nav-items">
            {navItems.map((item) => (
              <button
                key={item.key}
                className={`nav-item ${view === item.key ? 'active' : ''}`}
                aria-label={item.label}
                data-label={item.label}
                onClick={() => setView(item.key)}
              >
                <span className="dock-item-icon"><DockIcon name={item.icon} /></span>
                <span className="dock-item-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

      </aside>

      <div className={`content-panel ${view === 'prediction' ? 'prediction-layout' : ''}`}>
        <header className={`topbar glass-panel ${view === 'dashboard' ? 'dashboard-topbar' : ''}`}>
          <div className="topbar-heading">
            {view === 'dashboard' && <p className="dashboard-date">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}
            <h2>
              {view === 'dashboard' ? (
                <>{getTimeGreeting()}, <span>{user?.name || 'John Doe'}</span></>
              ) : (
                <>{pageTitle}</>
              )}
            </h2>
            {view !== 'dashboard' && <p>{pageSubtitle}</p>}
          </div>

          <div className="topbar-right">
            {view === 'history' && (
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  aria-label="Search health history"
                  placeholder="Search history..."
                  value={historySearch}
                  onChange={(event) => setHistorySearch(event.target.value)}
                />
                {historySearch && <button className="clear-search" type="button" onClick={() => setHistorySearch('')} aria-label="Clear history search">×</button>}
              </label>
            )}
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            </button>
            <button
              type="button"
              className="top-profile-button"
              onClick={() => setView('profile')}
              aria-label="Open your profile"
              title="Open your profile"
            >
              <span className="top-date-box">
                <span className="top-profile-name">{user?.name || 'John Doe'}</span>
              </span>
              <span className="top-avatar" aria-hidden="true">
                {user?.name?.trim()?.charAt(0).toUpperCase() || 'U'}
              </span>
            </button>
          </div>
        </header>

        {view === 'dashboard' && <DashboardQuickNav currentView={view} onNavigate={setView} />}

        <main className={`dashboard-grid page-${view}`}>
          {view === 'dashboard' && (
            <>
              <DashboardRiskPanel prediction={latestPrediction?.prediction} />
              <section className="glass-panel hero-block dashboard-vitals-card">
                <LiveVitalsPanel record={dashboardVitalsRecord} loading={historyLoading} />
                {historyError && <p className="inline-error">{historyError}</p>}
              </section>
              <DashboardTrendPanel history={healthHistory} />
              <section className="glass-panel dashboard-card model-inputs-card">
                <DashboardModelInputs
                  data={latestPrediction?.data}
                  activities={analysisActivities}
                  onAnalyze={() => setView('prediction')}
                />
              </section>
            </>
          )}

          {view === 'assistant' && <section className="glass-panel dashboard-card assistant-card">
            <div className="panel-row between">
              <div>
                <span className="panel-icon small">✦</span>
                <strong>Health Chatbot</strong>
              </div>
              {latestPrediction && <span className="tag">Personalized</span>}
            </div>
            {latestPrediction ? (
              <div className="assistant-box">
                <p>{latestPrediction.prediction.explanation}</p>
                <ul>{latestPrediction.prediction.recommendations.map((item, index) => <li key={item}>{index + 1}. {item}</li>)}</ul>
              </div>
            ) : <EmptyState onAction={() => setView('prediction')} action="Enter health details">Personalized guidance will appear after your first analysis.</EmptyState>}
            {chatMessages.length > 0 && <div className="chat-messages" role="log" aria-live="polite">
              {chatMessages.map((message, index) => (
                <div key={`${message.role}-${index}`} className={`chat-message ${message.role}`}>
                  <strong>{message.role === 'user' ? 'You' : 'Health assistant'}</strong>
                  <p>{message.content}</p>
                </div>
              ))}
              {chatLoading && <p className="chat-status" role="status">The assistant is responding…</p>}
            </div>}
            {chatError && <p className="chat-error" role="alert">{chatError}</p>}
            <form className="chat-input-row" onSubmit={handleChatSubmit}>
              <input
                type="text"
                aria-label="Message the health chatbot"
                placeholder="Ask a question about your health..."
                maxLength={2000}
                value={chatDraft}
                onChange={(event) => setChatDraft(event.target.value)}
                disabled={chatLoading}
              />
              <button type="submit" aria-label="Send message" disabled={chatLoading || !chatDraft.trim()}>
                {chatLoading ? '…' : '↑'}
              </button>
            </form>
          </section>}

          {view === 'image-screening' && <ImageScreening onScreeningComplete={handleImageScreeningComplete} />}

          {view === 'watch' && <WatchConnectivity
            userId={user?.user_id}
            onReadingSaved={(reading) => setHealthHistory((current) => [
              ...current,
              {
                timestamp: reading.timestamp,
                source: 'wearable',
                data: { heart_rate: reading.heart_rate, activity_type: reading.activity_type },
              },
            ].sort((first, second) => new Date(first.timestamp) - new Date(second.timestamp)))}
          />}

          {view === 'history' && <section className="glass-panel dashboard-card history-card">
            <div className="panel-row between">
              <div>
                <span className="panel-icon small">▣</span>
                <strong>Health History</strong>
              </div>
              <div className="history-actions">
                {healthHistory.length > 0 && <span className="tag">{healthHistory.length} entries</span>}
                <button type="button" className="report-analyze-again" onClick={exportHealthData}>Export my data</button>
              </div>
            </div>

            {healthHistory.length > 0 ? <div className="history-grid">
              {filteredHealthHistory.map((entry, idx) => (
                <div key={`${entry.timestamp}-${idx}`} className="history-item">
                  <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  {entry.source === 'wearable' ? <>
                    <strong>Smartwatch heart rate: {entry.data.heart_rate ?? '—'} bpm</strong>
                    <small>Bluetooth reading · {entry.data.activity_type || 'wearable'}</small>
                  </> : <>
                    <strong>{entry.data.systolic_bp}/{entry.data.diastolic_bp} mmHg</strong>
                    <small>Heart rate {entry.data.heart_rate} bpm · Sugar {entry.data.blood_sugar} mg/dL · BMI {entry.data.bmi}</small>
                  </>}
                </div>
              ))}
            </div> : <EmptyState loading={historyLoading} onAction={() => setView('prediction')} action="Add health details">{historyError || 'Your submitted health readings will appear here.'}</EmptyState>}
            {healthHistory.length > 0 && filteredHealthHistory.length === 0 && <EmptyState>No health history matches “{historySearch}”.</EmptyState>}
          </section>}

          {view === 'wellness' && (() => {
            const goals = getWellnessGoals(latestRecord);
            const completedCount = goals.filter((goal) => completedWellnessGoals.includes(goal.id)).length;
            const progress = Math.round((completedCount / goals.length) * 100);
            return <section className="glass-panel dashboard-card wellness-card">
              <div className="wellness-heading">
                <div>
                  <span className="panel-icon small">✦</span>
                  <strong>Today’s small steps</strong>
                  <p>{new Date(`${wellnessDay}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                </div>
                <span className="tag">{completedCount} of {goals.length} done</span>
              </div>
              <div className="wellness-progress" role="progressbar" aria-label="Daily wellness goals completed" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
                <span style={{ width: `${progress}%` }} />
              </div>
              <div className="wellness-goals">
                {goals.map((goal) => {
                  const isComplete = completedWellnessGoals.includes(goal.id);
                  return <label className={`wellness-goal ${isComplete ? 'complete' : ''}`} key={goal.id}>
                    <input type="checkbox" checked={isComplete} onChange={() => toggleWellnessGoal(goal.id)} />
                    <span className="wellness-goal-copy">
                      <strong>{goal.title}</strong>
                      <small>{goal.detail}</small>
                    </span>
                  </label>;
                })}
              </div>
              <p className="wellness-note">Suggestions are general wellness prompts based on your latest entry, not medical advice. Your check-ins stay in this browser.</p>
            </section>;
          })()}

          {view === 'reports' && <section className="glass-panel dashboard-card card-span-2 reports-page-card">
            <div className="panel-row between">
              <div>
                <span className="panel-icon small">◫</span>
                <strong>Saved Health Results</strong>
              </div>
              <div className="reports-actions">
                <span className="tag">{savedReports.length} results</span>
                <button className="report-analyze-again" type="button" onClick={() => setView('prediction')}>Analyze another</button>
              </div>
            </div>
            {reportsError && <p className="profile-form-message error" role="alert">{reportsError}</p>}
            {reportsError && savedReports.length === 0 && (
              <button type="button" className="report-analyze-again" onClick={() => setReportsReloadKey((key) => key + 1)}>Retry loading results</button>
            )}
            {reportsLoading && savedReports.length === 0 ? <EmptyState loading>Loading saved results…</EmptyState> : savedReports.length ? (
              <div className="saved-reports-list">
                {savedReports.map((report) => {
                  const result = report.result || {};
                  const prediction = result.prediction || {};
                  const typeLabels = {
                    'health-risk': 'Health risk analysis',
                    'health-report': 'Uploaded health report',
                    'skin-scan': 'Skin image scan',
                    'bone-xray': 'Bone X-ray scan',
                  };
                  return (
                    <article className="report-analysis-result saved-report-result" key={report._id}>
                      <div className="report-analysis-heading">
                        <div>
                          <strong>{result.file_name || typeLabels[report.result_type] || 'Health result'}</strong>
                          <small>{typeLabels[report.result_type] || 'Health result'} · {new Date(report.timestamp).toLocaleString()}</small>
                        </div>
                        {report.result_type === 'health-report' && result.confidence_score && <span className="tag">Confidence: {result.confidence_score}</span>}
                      </div>

                      {report.result_type === 'health-report' && <>
                        <p className="report-analysis-summary">{result.summary}</p>
                        <h3>Detected measurements</h3>
                        <div className="report-metrics-grid">
                          {Object.entries(result.detected_metrics || {}).map(([metric, value]) => (
                            <div key={metric} className="report-metric">
                              <span>{metric.replaceAll('_', ' ')}</span>
                              <strong>{value || 'Not found'}</strong>
                            </div>
                          ))}
                        </div>
                        {Array.isArray(result.recommendations) && result.recommendations.length > 0 && <>
                          <h3>Recommended next steps</h3>
                          <ul className="report-recommendations">
                            {result.recommendations.map((recommendation, index) => (
                              <li key={`${index}-${recommendation}`}>{recommendation}</li>
                            ))}
                          </ul>
                        </>}
                      </>}

                      {report.result_type === 'health-risk' && <>
                        <div className="risk-box saved-report-risk">
                          <strong>{prediction.risk_level || 'Risk result'}</strong>
                          {prediction.estimated_risk_percent !== undefined && <span>Estimated score: {prediction.estimated_risk_percent}%</span>}
                        </div>
                        <p className="report-analysis-summary">{prediction.explanation}</p>
                        {result.data && <p className="saved-report-reading">Blood pressure {result.data.systolic_bp}/{result.data.diastolic_bp} mmHg · Glucose {result.data.blood_sugar} mg/dL · BMI {result.data.bmi}</p>}
                      </>}

                      {(report.result_type === 'skin-scan' || report.result_type === 'bone-xray') && <>
                        {result.prediction && <p className="report-analysis-summary">Screening result: <strong>{result.prediction}</strong></p>}
                        {Array.isArray(result.matches) && <>
                          <h3>Result matches</h3>
                          <ul className="report-recommendations">
                            {result.matches.map((match) => <li key={match.category}>{String(match.category).replaceAll('_', ' ')}</li>)}
                          </ul>
                        </>}
                        <p className="report-disclaimer">Experimental screening result only; not a diagnosis or a substitute for assessment by a qualified healthcare professional.</p>
                      </>}
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState onAction={() => setView('prediction')} action="Analyze a report">No saved results yet. Health analyses, uploaded reports, and image scans will be saved here.</EmptyState>
            )}
          </section>}

          {view === 'profile' && <section className="glass-panel dashboard-card card-span-2 profile-panel">
            <div className="panel-row between">
              <div>
                <span className="panel-icon small">☰</span>
                <strong>User Profile</strong>
              </div>
              {!editingProfile && (
                <button type="button" className="profile-edit-trigger" onClick={beginProfileEdit}>
                  Edit profile
                </button>
              )}
            </div>
            {editingProfile ? (
              <form className="profile-edit-form" onSubmit={handleProfileSave}>
                <fieldset className="profile-avatar-fieldset">
                  <legend>Choose a profile picture</legend>
                  <div className="profile-avatar-options">
                    {profileAvatars
                      .filter((avatar) => profileForm.gender === '' || avatar.gender === Number(profileForm.gender))
                      .map((avatar) => (
                      <button
                        key={avatar.id}
                        type="button"
                        className={`profile-avatar-option ${profileForm.avatar_id === avatar.id ? 'selected' : ''}`}
                        onClick={() => setProfileForm((current) => ({ ...current, avatar_id: avatar.id }))}
                        aria-label={`Choose ${avatar.label} profile picture`}
                        aria-pressed={profileForm.avatar_id === avatar.id}
                      >
                        <span className="profile-avatar-illustration" aria-hidden="true">{avatar.emoji}</span>
                        <span>{avatar.label}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label>
                  <span>Account username (verification only)</span>
                  <input
                    type="text"
                    autoComplete="username"
                    value={profileUsername}
                    onChange={(event) => setProfileUsername(event.target.value)}
                    required
                  />
                </label>
                <label>
                  <span>Confirm your password to save</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={profilePassword}
                    onChange={(event) => setProfilePassword(event.target.value)}
                    required
                  />
                </label>
                <div className="profile-edit-grid">
                  <label>
                    <span>Full name</span>
                    <input name="name" type="text" value={profileForm.name} onChange={handleProfileFieldChange} required maxLength="100" />
                  </label>
                  <label>
                    <span>Age</span>
                    <input name="age" type="number" min="18" max="120" value={profileForm.age} onChange={handleProfileFieldChange} required />
                  </label>
                  <label>
                    <span>Gender</span>
                    <select name="gender" value={profileForm.gender} onChange={handleProfileFieldChange} required>
                      <option value="" disabled>Select</option>
                      <option value="0">Male</option>
                      <option value="1">Female</option>
                    </select>
                  </label>
                  <label>
                    <span>Height (cm)</span>
                    <input name="height_cm" type="number" min="50" max="260" step="0.1" value={profileForm.height_cm} onChange={handleProfileFieldChange} />
                  </label>
                  <label>
                    <span>Weight (kg)</span>
                    <input name="weight_kg" type="number" min="20" max="500" step="0.1" value={profileForm.weight_kg} onChange={handleProfileFieldChange} />
                  </label>
                  <label>
                    <span>Blood group</span>
                    <select name="blood_group" value={profileForm.blood_group} onChange={handleProfileFieldChange}>
                      <option value="">Prefer not to say</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                        <option key={group} value={group}>{group}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {profileError && <p className="profile-form-message error" role="alert">{profileError}</p>}
                <div className="profile-edit-actions">
                  <button type="button" className="profile-cancel-btn" onClick={() => setEditingProfile(false)} disabled={profileSaving}>Cancel</button>
                  <button type="submit" className="profile-save-btn" disabled={profileSaving}>
                    {profileSaving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                {profileNotice && <p className="profile-form-message success" role="status">{profileNotice}</p>}
                <div className="profile-panel-inner">
                  <div className="profile-profile-avatar" aria-label={`${getProfileAvatar(user?.avatar_id, user?.gender).label} profile picture`}>
                    {getProfileAvatar(user?.avatar_id, user?.gender).emoji}
                  </div>
                  <div className="profile-info">
                    <h4>{user?.name || 'John Doe'}</h4>
                    <p>
                      {user?.age ? `Age ${user.age}` : latestRecord ? `Age ${latestRecord.data.age}` : 'Age not provided'}
                      {user?.gender !== undefined && user.gender !== null ? ` · ${user.gender === 0 ? 'Male' : 'Female'}` : ''}
                    </p>
                    <small>Account profile</small>
                  </div>
                </div>
                <div className="profile-meta">
                  {user?.height_cm && <span>Height: {user.height_cm} cm</span>}
                  {user?.weight_kg && <span>Weight: {user.weight_kg} kg</span>}
                  {user?.blood_group && <span>Blood group: {user.blood_group}</span>}
                  {latestRecord && <>
                    <span>BMI: {latestRecord.data.bmi}</span>
                    <span>Heart rate: {latestRecord.data.heart_rate} bpm</span>
                    <span>Blood pressure: {latestRecord.data.systolic_bp}/{latestRecord.data.diastolic_bp}</span>
                  </>}
                  {!user?.height_cm && !user?.weight_kg && !user?.blood_group && !latestRecord && <span>No optional health details added yet.</span>}
                </div>
              </>
            )}
            <button className="profile-logout-btn" onClick={handleLogout}>
              <span>⎋</span>
              Logout
            </button>
          </section>}

          {view === 'prediction' && <div className="prediction-page-content"><HealthForm user={user} onAnalysisComplete={handleReportAnalysisComplete} /></div>}
        </main>
      </div>
    </div>
  );
}

function DashboardQuickNav({ currentView, onNavigate }) {
  const items = [
    ['dashboard', 'Overview'],
    ['history', 'History'],
    ['watch', 'Watch'],
    ['wellness', 'Wellness'],
    ['prediction', 'AI Reports'],
    ['reports', 'Reports'],
  ];

  return (
    <nav className="dashboard-inner-nav" aria-label="Health dashboard sections">
      <span className="dashboard-inner-brand"><img src="/smart-health-mark.png" alt="" />Smart Health</span>
      <div className="dashboard-inner-tabs">
        {items.map(([key, label]) => <button key={key} type="button" className={currentView === key ? 'active' : ''} aria-current={currentView === key ? 'page' : undefined} onClick={() => onNavigate(key)}>{label}</button>)}
      </div>
      <button className="dashboard-inner-profile" type="button" onClick={() => onNavigate('profile')}>Profile</button>
    </nav>
  );
}

function DashboardRiskPanel({ prediction }) {
  const rawPercent = Number(prediction?.estimated_risk_percent);
  const hasPercent = prediction?.estimated_risk_percent !== undefined && Number.isFinite(rawPercent);
  const percent = hasPercent ? Math.max(0, Math.min(100, rawPercent)) : null;
  const circumference = 2 * Math.PI * 48;
  const levelClass = prediction?.risk_level === 'High Risk' ? 'high' : prediction?.risk_level === 'Moderate Risk' ? 'moderate' : 'low';

  return (
    <section className="glass-panel dashboard-risk-card">
      <div className="dashboard-risk-meter" role="img" aria-label={percent === null ? 'No saved risk score' : `${percent}% estimated ten-year coronary heart disease score`}>
        <svg viewBox="0 0 112 112" aria-hidden="true">
          <circle className="risk-meter-track" cx="56" cy="56" r="48" />
          {percent !== null && <circle
            className="risk-meter-value"
            cx="56"
            cy="56"
            r="48"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - percent / 100)}
          />}
        </svg>
        <div className="dashboard-risk-meter-label">
          <strong>{percent === null ? '—' : `${percent}%`}</strong>
          <span>10-yr CHD</span>
        </div>
      </div>
      <div className="dashboard-risk-copy">
        <span className={`dashboard-risk-tag ${prediction ? levelClass : ''}`}>
          {prediction?.risk_level || 'No assessment yet'}
        </span>
        <h3>Latest risk result</h3>
        <p>{prediction?.explanation || 'A saved health assessment will appear here when available.'}</p>
        <small>Model estimate only. Not a diagnosis or a calibrated personal probability.</small>
      </div>
    </section>
  );
}

function DashboardTrendPanel({ history }) {
  const recent = history.slice(-10);
  const getLatestValue = (key) => [...history].reverse()
    .find((entry) => entry.data?.[key] !== null && entry.data?.[key] !== undefined && Number.isFinite(Number(entry.data[key])))
    ?.data[key];
  const metrics = [
    { key: 'heart_rate', label: 'Heart rate', unit: 'bpm', color: 'heart' },
    { key: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg', color: 'pressure' },
    { key: 'blood_sugar', label: 'Blood sugar', unit: 'mg/dL', color: 'glucose' },
  ];

  return (
    <section className="glass-panel dashboard-card dashboard-trends-card">
      <div className="dashboard-section-heading">
        <span>Health trends</span>
        {recent.length > 0 && <small>{recent.length} recent entries</small>}
      </div>
      {history.length > 0 ? <>
        <div className="dashboard-trend-content">
          <div className="dashboard-trend-donut" aria-hidden="true">
            <div><strong>Health</strong><span>trends</span></div>
          </div>
          <div className="dashboard-trend-metrics">
            {metrics.map((metric) => {
              const value = getLatestValue(metric.key);
              return <div className="dashboard-trend-row" key={metric.key}>
                <div><span className={`dashboard-trend-swatch ${metric.color}`} /><span>{metric.label}</span></div>
                <strong>{value === undefined ? '—' : value}<small>{value === undefined ? '' : ` ${metric.unit}`}</small></strong>
              </div>;
            })}
            <p>Latest available values from your saved health and wearable readings.</p>
          </div>
        </div>
      </> : <p className="dashboard-empty-copy">Your saved readings will appear here as a visual trend summary.</p>}
    </section>
  );
}

function DashboardModelInputs({ data, activities, onAnalyze }) {
  const rows = data ? [
    ['Age', data.age],
    ['Systolic BP', data.systolic_bp],
    ['Blood sugar', data.blood_sugar],
    ['BMI', data.bmi],
    ['Exercise', data.exercise ? 'Yes' : 'No'],
  ] : [];

  return (
    <>
      <div className="dashboard-section-heading"><span>Model inputs</span></div>
      {rows.length > 0 ? <div className="dashboard-model-inputs">
        {rows.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div> : <p className="dashboard-empty-copy">Inputs from your latest saved risk assessment will appear here.</p>}
      {activities.length > 0 && <div className="dashboard-recent-activity">
        {activities.slice(-2).reverse().map((activity) => <div key={activity.id}>
          <span>{activity.type}</span><small>{new Date(activity.timestamp).toLocaleDateString()}</small>
        </div>)}
      </div>}
      <div className="dashboard-report-cta">
        <p>AI report analyses and screening results are saved in your reports.</p>
        <button type="button" onClick={onAnalyze}>Analyze a health report <span aria-hidden="true">→</span></button>
      </div>
    </>
  );
}

function EmptyState({ children, action, onAction, loading = false }) {
  return (
    <div className="empty-state">
      <p>{children}</p>
      {onAction && <button type="button" onClick={onAction}>{action}</button>}
      {loading && <span className="sr-only">Loading</span>}
    </div>
  );
}

function LiveVitalsPanel({ record, loading }) {
  const data = record?.data;
  const has = (key) => data?.[key] !== undefined && data?.[key] !== null;
  const hasBloodPressure = has('systolic_bp') && has('diastolic_bp');
  const values = [
    {
      label: 'Blood pressure',
      value: hasBloodPressure ? `${data.systolic_bp}/${data.diastolic_bp}` : '—',
      unit: hasBloodPressure ? 'mmHg' : '',
      badge: hasBloodPressure ? (data.systolic_bp >= 130 || data.diastolic_bp >= 80 ? 'Stage 1 high' : 'In range') : 'No reading',
      tone: hasBloodPressure ? (data.systolic_bp >= 130 || data.diastolic_bp >= 80 ? 'amber' : 'green') : 'muted',
    },
    {
      label: 'Blood sugar',
      value: has('blood_sugar') ? data.blood_sugar : '—',
      unit: has('blood_sugar') ? 'mg/dL' : '',
      badge: has('blood_sugar') ? (data.blood_sugar >= 100 ? 'Above 100 mg/dL' : 'Below 100 mg/dL') : 'No reading',
      tone: has('blood_sugar') ? (data.blood_sugar >= 100 ? 'amber' : 'green') : 'muted',
    },
    {
      label: 'BMI',
      value: has('bmi') ? data.bmi : '—',
      unit: '',
      badge: has('bmi') ? (data.bmi >= 25 ? 'Overweight' : 'In range') : 'No reading',
      tone: has('bmi') ? (data.bmi >= 25 ? 'amber' : 'green') : 'muted',
    },
    {
      label: 'Heart rate',
      value: has('heart_rate') ? data.heart_rate : '—',
      unit: has('heart_rate') ? 'bpm' : '',
      badge: has('heart_rate') ? (data.heart_rate >= 60 && data.heart_rate <= 100 ? 'Normal' : 'Review reading') : 'No reading',
      tone: has('heart_rate') ? (data.heart_rate >= 60 && data.heart_rate <= 100 ? 'green' : 'amber') : 'muted',
    },
    {
      label: 'Smoking',
      value: has('smoking') ? (data.smoking ? 'Yes' : 'No') : '—',
      unit: '',
      badge: has('smoking') ? (data.smoking ? 'Recorded' : 'Good') : 'No reading',
      tone: has('smoking') ? (data.smoking ? 'amber' : 'green') : 'muted',
    },
    {
      label: 'Exercise',
      value: has('exercise') ? (data.exercise ? 'Yes' : 'No') : '—',
      unit: '',
      badge: has('exercise') ? (data.exercise ? 'Active' : 'Not active') : 'No reading',
      tone: has('exercise') ? (data.exercise ? 'green' : 'muted') : 'muted',
    },
  ];

  return (
    <>
      <div className="live-vitals-heading">
        <strong>Your vitals</strong>
      </div>
      {loading ? <p className="live-vitals-loading">Loading saved readings…</p> : (
        <div className="live-vitals-grid">
          {values.map((item) => (
            <div className="live-vital-tile" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}{item.unit && <small>{item.unit}</small>}</strong>
              <em className={`vital-badge ${item.tone}`}>{item.badge}</em>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default App;
