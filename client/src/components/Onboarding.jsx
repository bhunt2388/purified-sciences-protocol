import { useState } from 'react';
import { supabase } from '../lib/supabase';

const AGE_RANGES = ['18-24', '25-34', '35-44', '45-54', '55+'];
const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const GOALS = ['Recovery', 'Performance', 'Weight Loss', 'Longevity', 'Hormone Optimization', 'Anti-Aging', 'Other'];

export default function Onboarding({ session, profile, onComplete }) {
  const [step, setStep] = useState(1);
  const [ageRange, setAgeRange] = useState('');
  const [gender, setGender] = useState('');
  const [experience, setExperience] = useState('');
  const [goals, setGoals] = useState([]);
  const [aiMode, setAiMode] = useState('research');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleGoal(goal) {
    setGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  }

  function canAdvance() {
    if (step === 1) return ageRange && gender && experience;
    if (step === 2) return goals.length > 0;
    if (step === 3) return true;
    return true;
  }

  function nextStep() {
    if (canAdvance() && step < 4) setStep(step + 1);
  }

  function prevStep() {
    if (step > 1) setStep(step - 1);
  }

  async function handleComplete(skipToDashboard = true) {
    setSaving(true);
    setError('');
    try {
      const userId = session.user.id;
      const profileData = {
        id: userId,
        email: session.user.email,
        age_range: ageRange,
        gender,
        experience_level: experience,
        goals,
        ai_mode: aiMode,
      };

      const { data, error: upsertError } = await supabase
        .from('users')
        .upsert(profileData, { onConflict: 'id' })
        .select()
        .single();

      if (upsertError) throw upsertError;
      onComplete(data);
    } catch (err) {
      setError(err.message || 'Failed to save profile');
      setSaving(false);
    }
  }

  const s = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100%',
      padding: '32px 20px',
      background: '#060F1A',
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
    },
    dots: {
      display: 'flex',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 32,
    },
    dot: (active) => ({
      width: 10,
      height: 10,
      borderRadius: '50%',
      background: active ? '#027fff' : 'rgba(255,255,255,0.12)',
      transition: 'background 0.2s',
    }),
    title: {
      fontSize: 22,
      fontWeight: 700,
      marginBottom: 8,
      margin: 0,
    },
    subtitle: {
      fontSize: 14,
      color: '#4A6A8A',
      marginBottom: 24,
    },
    label: {
      fontSize: 13,
      color: '#4A6A8A',
      marginBottom: 6,
      display: 'block',
      textAlign: 'left',
    },
    select: {
      width: '100%',
      padding: '12px 14px',
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      color: '#E6EDF3',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      appearance: 'none',
      outline: 'none',
      marginBottom: 16,
      boxSizing: 'border-box',
    },
    expRow: {
      display: 'flex',
      gap: 10,
      marginTop: 4,
    },
    expCard: (active) => ({
      flex: 1,
      padding: '16px 8px',
      borderRadius: 12,
      border: active ? '2px solid #027fff' : '1px solid rgba(255,255,255,0.06)',
      background: active ? 'rgba(2,127,255,0.1)' : '#0B1929',
      textAlign: 'center',
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: 600,
      color: active ? '#027fff' : '#E6EDF3',
      transition: 'all 0.2s',
    }),
    goalGrid: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 10,
    },
    goalPill: (active) => ({
      padding: '10px 18px',
      borderRadius: 20,
      border: active ? '2px solid #027fff' : '1px solid rgba(255,255,255,0.06)',
      background: active ? 'rgba(2,127,255,0.15)' : '#0B1929',
      color: active ? '#027fff' : '#E6EDF3',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s',
    }),
    modeCard: (active) => ({
      flex: 1,
      padding: '20px 14px',
      borderRadius: 14,
      border: active ? '2px solid #027fff' : '1px solid rgba(255,255,255,0.06)',
      background: active ? 'rgba(2,127,255,0.08)' : '#0B1929',
      cursor: 'pointer',
      textAlign: 'center',
      transition: 'all 0.2s',
    }),
    modeIcon: {
      fontSize: 28,
      marginBottom: 8,
    },
    modeTitle: (active) => ({
      fontSize: 15,
      fontWeight: 700,
      color: active ? '#027fff' : '#E6EDF3',
      marginBottom: 6,
    }),
    modeDesc: {
      fontSize: 12,
      color: '#4A6A8A',
      lineHeight: '1.4',
    },
    btnRow: {
      display: 'flex',
      gap: 12,
      marginTop: 'auto',
      paddingTop: 32,
    },
    btnPrimary: {
      flex: 1,
      padding: '14px 0',
      background: '#027fff',
      border: 'none',
      borderRadius: 12,
      color: '#fff',
      fontSize: 15,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
    },
    btnGhost: {
      flex: 1,
      padding: '14px 0',
      background: 'transparent',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 12,
      color: '#4A6A8A',
      fontSize: 15,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
    },
    errorText: {
      color: '#FF4757',
      fontSize: 13,
      textAlign: 'center',
      marginTop: 8,
    },
  };

  return (
    <div style={s.container}>
      <div style={s.dots}>
        {[1, 2, 3, 4].map((d) => (
          <div key={d} style={s.dot(d <= step)} />
        ))}
      </div>

      {step === 1 && (
        <div>
          <h2 style={s.title}>Tell us about yourself</h2>
          <p style={s.subtitle}>This helps personalize your experience.</p>

          <label style={s.label}>Age Range</label>
          <select style={s.select} value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
            <option value="" disabled>Select age range</option>
            {AGE_RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>

          <label style={s.label}>Gender</label>
          <select style={s.select} value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="" disabled>Select gender</option>
            {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>

          <label style={s.label}>Experience Level</label>
          <div style={s.expRow}>
            {EXPERIENCE_LEVELS.map((lv) => (
              <div
                key={lv}
                style={s.expCard(experience === lv)}
                onClick={() => setExperience(lv)}
              >
                {lv}
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 style={s.title}>What are your goals?</h2>
          <p style={s.subtitle}>Select all that apply.</p>
          <div style={s.goalGrid}>
            {GOALS.map((g) => (
              <div
                key={g}
                style={s.goalPill(goals.includes(g))}
                onClick={() => toggleGoal(g)}
              >
                {g}
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <h2 style={s.title}>Choose your AI mode</h2>
          <p style={s.subtitle}>You can change this anytime.</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={s.modeCard(aiMode === 'research')} onClick={() => setAiMode('research')}>
              <div style={s.modeIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={aiMode === 'research' ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                </svg>
              </div>
              <div style={s.modeTitle(aiMode === 'research')}>Research Mode</div>
              <div style={s.modeDesc}>AI suggestions based on published research and study data</div>
            </div>
            <div style={s.modeCard(aiMode === 'community')} onClick={() => setAiMode('community')}>
              <div style={s.modeIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={aiMode === 'community' ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </div>
              <div style={s.modeTitle(aiMode === 'community')}>Community Mode</div>
              <div style={s.modeDesc}>AI suggestions based on what users with similar profiles are running</div>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#00E7C3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h2 style={s.title}>You're all set!</h2>
          <p style={s.subtitle}>Ready to build your first protocol?</p>
          <button
            style={{ ...s.btnPrimary, marginTop: 24, maxWidth: 300, alignSelf: 'center' }}
            onClick={() => handleComplete(false)}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Build Your First Protocol'}
          </button>
          <button
            style={{ background: 'none', border: 'none', color: '#4A6A8A', fontSize: 14, marginTop: 16, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}
            onClick={() => handleComplete(true)}
            disabled={saving}
          >
            Skip to Dashboard
          </button>
          {error && <p style={s.errorText}>{error}</p>}
        </div>
      )}

      {step < 4 && (
        <div style={s.btnRow}>
          {step > 1 && (
            <button style={s.btnGhost} onClick={prevStep}>Back</button>
          )}
          <button
            style={{ ...s.btnPrimary, opacity: canAdvance() ? 1 : 0.5 }}
            onClick={nextStep}
            disabled={!canAdvance()}
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}
