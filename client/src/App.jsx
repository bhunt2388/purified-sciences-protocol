import { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase.js';
import posthog from './lib/posthog.js';
import Auth from './components/Auth.jsx';
import Onboarding from './components/Onboarding.jsx';
import Layout from './components/Layout.jsx';

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionIdRef = useRef(null);
  const sessionStartRef = useRef(null);
  const heartbeatRef = useRef(null);

  async function startAppSession(userId) {
    try {
      const { data, error } = await supabase
        .from('app_sessions')
        .insert({ user_id: userId })
        .select('id')
        .single();
      if (!error && data) {
        sessionIdRef.current = data.id;
        sessionStartRef.current = Date.now();
      }
    } catch (err) {
      console.error('Error starting app session:', err);
    }
  }

  async function endAppSession() {
    if (!sessionIdRef.current || !sessionStartRef.current) return;
    const durationSeconds = Math.floor((Date.now() - sessionStartRef.current) / 1000);
    try {
      await supabase
        .from('app_sessions')
        .update({ ended_at: new Date().toISOString(), duration_seconds: durationSeconds })
        .eq('id', sessionIdRef.current);
    } catch (err) {
      console.error('Error ending app session:', err);
    }
    sessionIdRef.current = null;
    sessionStartRef.current = null;
  }

  async function pingAppSession() {
    if (!sessionIdRef.current) return;
    try {
      await supabase
        .from('app_sessions')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', sessionIdRef.current);
    } catch (err) {
      console.error('Error pinging app session:', err);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchProfile(session.user.id);
        startAppSession(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        if (session) {
          // Identify user in PostHog on login/session restore
          posthog.identify(session.user.id, { email: session.user.email });
          fetchProfile(session.user.id);
          // Only start a new session if one isn't already active
          if (!sessionIdRef.current) {
            startAppSession(session.user.id);
          }
        } else {
          posthog.reset();
          setProfile(null);
          setLoading(false);
          endAppSession();
        }
      }
    );

    // Heartbeat every 60 seconds
    heartbeatRef.current = setInterval(pingAppSession, 60000);

    // End session on page unload
    function handleUnload() {
      endAppSession();
    }
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      subscription.unsubscribe();
      clearInterval(heartbeatRef.current);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  async function fetchProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        setProfile(null);
      } else if (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  function handleProfileUpdate(updatedProfile) {
    setProfile(updatedProfile);
  }

  const isOnboarded = profile && profile.age_range;

  if (loading) {
    return (
      <div className="phone-shell">
        <div className="screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="phone-shell">
        <Auth />
      </div>
    );
  }

  if (!isOnboarded) {
    return (
      <div className="phone-shell">
        <Onboarding
          session={session}
          profile={profile}
          onComplete={handleProfileUpdate}
        />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="phone-shell">
        <Layout
          session={session}
          profile={profile}
          onProfileUpdate={handleProfileUpdate}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
