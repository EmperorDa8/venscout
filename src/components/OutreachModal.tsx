import React, { useState, useEffect } from 'react';
import { draftOutreachEmail } from '../services/geminiService';
import { Button } from './ui/Button';
import { X, Copy, Check, Sparkles, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

export default function OutreachModal({ user, business, capital, onClose }: { user: any, business: any, capital: number, onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const generate = async () => {
      try {
        const context = `Address: ${business.address}. Rating: ${business.rating || 'N/A'}.`;
        const draft = await draftOutreachEmail(business.name, capital, context);
        setEmail(draft);
      } catch (e) {
        console.error(e);
        setEmail("Failed to generate draft. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    generate();
  }, [business, capital]);

  const handleSaveToPipeline = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const businessId = business.name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now();
      await setDoc(doc(db, 'saved_businesses', businessId), {
        uid: user.uid,
        businessId: businessId,
        name: business.name,
        address: business.address || '',
        status: 'contacted',
        createdAt: new Date().toISOString()
      });
      setSaved(true);
    } catch (e) {
      console.error("Error saving to pipeline", e);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <h3 className="font-semibold text-lg">AI Outreach Draft</h3>
            </div>
            <button onClick={onClose} className="p-1 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-grow">
            <div className="mb-4 text-sm text-zinc-400">
              Drafting email to the owner of <strong className="text-zinc-200">{business.name}</strong>
            </div>

            {loading ? (
              <div className="h-64 flex flex-col items-center justify-center text-zinc-500 space-y-4">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <p>Gemini is crafting a personalized message...</p>
              </div>
            ) : (
              <div className="relative">
                <textarea
                  className="w-full h-64 p-4 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50 resize-none leading-relaxed"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="p-4 border-t border-zinc-800 bg-zinc-950/50 flex justify-between items-center gap-3">
            <Button variant="outline" onClick={handleSaveToPipeline} disabled={loading || saving || saved} className="text-zinc-300">
              {saved ? <><Check className="w-4 h-4 mr-2 text-emerald-400" /> Saved to Pipeline</> : <><Save className="w-4 h-4 mr-2" /> Save to Pipeline</>}
            </Button>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button onClick={handleCopy} disabled={loading || !email} className="min-w-[120px]">
                {copied ? <><Check className="w-4 h-4 mr-2" /> Copied</> : <><Copy className="w-4 h-4 mr-2" /> Copy to Clipboard</>}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
