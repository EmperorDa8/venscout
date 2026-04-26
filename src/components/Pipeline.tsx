import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { Briefcase, FileText, CheckCircle, Clock, ChevronRight, PenTool } from 'lucide-react';
import { generateInvestmentContract } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';

export default function Pipeline({ user, capital }: { user: any, capital: number }) {
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState<any | null>(null);
  const [generatingContract, setGeneratingContract] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'saved_businesses'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBusinesses(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'saved_businesses', id), { status: newStatus });
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const handleGenerateContract = async (business: any) => {
    setGeneratingContract(true);
    setSelectedContract(business);
    try {
      let lat = 0, lng = 0;
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((res, rej) => navigator.geolocation.getCurrentPosition(res, rej));
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }
      const contractText = await generateInvestmentContract(business.name, capital, lat, lng, user.displayName || user.email);
      await updateDoc(doc(db, 'saved_businesses', business.id), { 
        contractText,
        contractStatus: 'draft'
      });
    } catch (e) {
      console.error("Failed to generate contract", e);
    } finally {
      setGeneratingContract(false);
    }
  };

  const handleSaveContract = async (id: string, text: string) => {
    try {
      await updateDoc(doc(db, 'saved_businesses', id), { contractText: text });
    } catch (e) {
      console.error("Failed to save contract", e);
    }
  };

  const handleSignContract = async (id: string) => {
    try {
      await updateDoc(doc(db, 'saved_businesses', id), { 
        contractStatus: 'signed',
        contractSignedAt: new Date().toISOString()
      });
      setSelectedContract(null);
    } catch (e) {
      console.error("Failed to sign contract", e);
    }
  };

  if (loading) {
    return <div className="text-zinc-500 text-center py-12">Loading pipeline...</div>;
  }

  if (businesses.length === 0) {
    return (
      <div className="text-center py-16 bg-zinc-900/30 rounded-xl border border-zinc-800 border-dashed">
        <Briefcase className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-zinc-300">Your pipeline is empty</h3>
        <p className="text-zinc-500 mt-2">Save businesses from the Local Businesses tab to start tracking them here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-zinc-100 mb-6">Investment Pipeline</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {businesses.map((business) => (
          <Card key={business.id} className="bg-zinc-900/50 border-zinc-800 flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-zinc-200">{business.name}</CardTitle>
              <div className="text-sm text-zinc-500 truncate">{business.address}</div>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col justify-between space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2 block">Status</label>
                <select 
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md p-2 text-sm text-zinc-300 focus:border-emerald-500 focus:outline-none"
                  value={business.status}
                  onChange={(e) => handleStatusChange(business.id, e.target.value)}
                >
                  <option value="contacted">Contacted</option>
                  <option value="negotiating">Negotiating</option>
                  <option value="invested">Invested</option>
                  <option value="passed">Passed</option>
                </select>
              </div>

              {business.status === 'negotiating' && !business.contractText && (
                <Button 
                  onClick={() => handleGenerateContract(business)} 
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white"
                  disabled={generatingContract}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Contract
                </Button>
              )}

              {business.contractText && (
                <Button 
                  variant="outline"
                  onClick={() => setSelectedContract(business)} 
                  className={`w-full ${business.contractStatus === 'signed' ? 'border-emerald-500/50 text-emerald-400' : 'border-zinc-700 text-zinc-300'}`}
                >
                  {business.contractStatus === 'signed' ? (
                    <><CheckCircle className="w-4 h-4 mr-2" /> View Signed Contract</>
                  ) : (
                    <><PenTool className="w-4 h-4 mr-2" /> Review Draft Contract</>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <AnimatePresence>
        {selectedContract && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-semibold text-lg">
                    {selectedContract.contractStatus === 'signed' ? 'Signed Contract' : 'Draft Contract'} - {selectedContract.name}
                  </h3>
                </div>
                <button onClick={() => setSelectedContract(null)} className="p-1 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
                  <ChevronRight className="w-5 h-5 rotate-45" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto flex-grow bg-zinc-950">
                {generatingContract && selectedContract.id === selectedContract.id && !selectedContract.contractText ? (
                  <div className="h-64 flex flex-col items-center justify-center text-zinc-500 space-y-4">
                    <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <p>AI is drafting a legally sound contract based on your jurisdiction...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedContract.contractStatus === 'signed' && (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 flex items-start gap-3 text-emerald-400">
                        <CheckCircle className="w-5 h-5 mt-0.5" />
                        <div>
                          <p className="font-medium">Contract Signed & Executed</p>
                          <p className="text-sm opacity-80">Signed on {new Date(selectedContract.contractSignedAt).toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                    
                    <textarea 
                      className={`w-full h-[50vh] p-6 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm focus:outline-none resize-none leading-relaxed font-mono ${selectedContract.contractStatus === 'signed' ? 'opacity-70 cursor-not-allowed' : 'focus:border-emerald-500/50'}`}
                      value={selectedContract.contractText || ''}
                      onChange={(e) => {
                        const newText = e.target.value;
                        setSelectedContract({...selectedContract, contractText: newText});
                        handleSaveContract(selectedContract.id, newText);
                      }}
                      disabled={selectedContract.contractStatus === 'signed'}
                      placeholder="Contract text will appear here..."
                    />
                    
                    {selectedContract.contractStatus !== 'signed' && (
                      <p className="text-xs text-zinc-500">
                        You can edit this contract to relax prerequisites or adjust terms before signing.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-zinc-800 bg-zinc-950/50 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setSelectedContract(null)}>Close</Button>
                {selectedContract.contractStatus !== 'signed' && selectedContract.contractText && (
                  <Button 
                    onClick={() => handleSignContract(selectedContract.id)} 
                    className="bg-emerald-600 hover:bg-emerald-500 text-white min-w-[120px]"
                  >
                    <PenTool className="w-4 h-4 mr-2" /> Sign & Execute
                  </Button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
