import React, { useState, useEffect } from 'react';
import { auth, db, logout } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { LogOut, Search, Compass, Target, DollarSign, Briefcase } from 'lucide-react';
import { motion } from 'motion/react';
import LocalBusinesses from './LocalBusinesses';
import BusinessIdeas from './BusinessIdeas';
import Pipeline from './Pipeline';

export default function Dashboard({ user }: { user: any }) {
  const [capital, setCapital] = useState<string>('');
  const [preferences, setPreferences] = useState<string>('');
  const [isProfileSetup, setIsProfileSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'local' | 'ideas' | 'pipeline'>('local');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCapital(data.capital?.toString() || '');
          setPreferences(data.preferences?.join(', ') || '');
          if (data.capital) setIsProfileSetup(true);
        }
      } catch (e) {
        console.error("Error fetching profile", e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSaveProfile = async () => {
    try {
      const numCapital = parseFloat(capital);
      if (isNaN(numCapital)) return;

      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);

      await setDoc(docRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || '',
        capital: numCapital,
        preferences: preferences.split(',').map(p => p.trim()).filter(p => p),
        ...(docSnap.exists() ? {} : { createdAt: new Date().toISOString() }),
      }, { merge: true });
      
      setIsProfileSetup(true);
    } catch (e) {
      console.error("Error saving profile", e);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">Loading...</div>;
  }

  if (!isProfileSetup) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md">
          <Card>
            <CardHeader>
              <CardTitle>Set Up Your Investor Profile</CardTitle>
              <CardDescription>Tell us about your investment capacity to find the right matches.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-500" /> Available Capital ($)
                </label>
                <Input 
                  type="number" 
                  placeholder="e.g. 50000" 
                  value={capital} 
                  onChange={(e) => setCapital(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-500" /> Preferred Industries
                </label>
                <Input 
                  placeholder="e.g. Cafe, Tech, Real Estate (comma separated)" 
                  value={preferences} 
                  onChange={(e) => setPreferences(e.target.value)} 
                />
              </div>
              <Button onClick={handleSaveProfile} className="w-full mt-4">Start Scouting</Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500/20 rounded-full flex items-center justify-center">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="font-bold text-lg tracking-tight">VentureScout</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-zinc-400 hidden sm:block">
              Capital: <span className="text-emerald-400 font-mono">${parseFloat(capital).toLocaleString()}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={logout} className="text-zinc-400 hover:text-white">
              <LogOut className="w-4 h-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-4 mb-8 border-b border-zinc-800 pb-px overflow-x-auto">
          <button
            onClick={() => setActiveTab('local')}
            className={`pb-4 text-sm font-medium transition-colors relative whitespace-nowrap ${activeTab === 'local' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4" /> Local Businesses
            </div>
            {activeTab === 'local' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('ideas')}
            className={`pb-4 text-sm font-medium transition-colors relative whitespace-nowrap ${activeTab === 'ideas' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4" /> AI Business Ideas
            </div>
            {activeTab === 'ideas' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('pipeline')}
            className={`pb-4 text-sm font-medium transition-colors relative whitespace-nowrap ${activeTab === 'pipeline' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> My Pipeline
            </div>
            {activeTab === 'pipeline' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400" />
            )}
          </button>
        </div>

        {activeTab === 'local' ? (
          <LocalBusinesses user={user} capital={parseFloat(capital)} preferences={preferences} />
        ) : activeTab === 'ideas' ? (
          <BusinessIdeas capital={parseFloat(capital)} preferences={preferences} />
        ) : (
          <Pipeline user={user} capital={parseFloat(capital)} />
        )}
      </main>
    </div>
  );
}
