import React, { useState, useEffect } from 'react';
import { generateBusinessIdeas, BusinessIdea } from '../services/geminiService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { Lightbulb, TrendingUp, DollarSign, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function BusinessIdeas({ capital, preferences }: { capital: number, preferences: string }) {
  const [loading, setLoading] = useState(false);
  const [ideas, setIdeas] = useState<BusinessIdea[]>([]);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const prefs = preferences.split(',').map(p => p.trim()).filter(p => p);
      const results = await generateBusinessIdeas(capital, prefs);
      setIdeas(results);
    } catch (err) {
      console.error(err);
      setError('Failed to generate ideas. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Mock data for ROI chart
  const generateChartData = (startupCost: number) => {
    return Array.from({ length: 5 }, (_, i) => ({
      year: `Year ${i + 1}`,
      value: startupCost * (1 + (i * 0.2)) + (Math.random() * startupCost * 0.1)
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">AI Business Ideas</h2>
          <p className="text-zinc-400">Custom business concepts tailored to your capital.</p>
        </div>
        <Button onClick={handleGenerate} disabled={loading}>
          {loading ? 'Brainstorming...' : 'Generate Ideas'}
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ideas.map((idea, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="h-full flex flex-col border-zinc-800 bg-zinc-900/40">
              <CardHeader>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-medium uppercase tracking-wider">
                    {idea.type}
                  </span>
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                </div>
                <CardTitle className="text-xl">{idea.name}</CardTitle>
                <CardDescription className="text-zinc-300 mt-2 leading-relaxed">
                  {idea.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-950/50 border border-zinc-800/50">
                    <div className="text-sm text-zinc-500 mb-1 flex items-center gap-1">
                      <DollarSign className="w-4 h-4" /> Est. Cost
                    </div>
                    <div className="text-lg font-mono font-medium text-zinc-100">
                      ${idea.estimatedStartupCost.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-emerald-950/20 border border-emerald-500/20">
                    <div className="text-sm text-emerald-500/70 mb-1 flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" /> Potential ROI
                    </div>
                    <div className="text-lg font-medium text-emerald-400">
                      {idea.potentialROI}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    <Activity className="w-4 h-4" /> Projected Value Growth (5 Yrs)
                  </div>
                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={generateChartData(idea.estimatedStartupCost)}>
                        <defs>
                          <linearGradient id={`colorValue${idx}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis dataKey="year" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val / 1000}k`} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                          itemStyle={{ color: '#10b981' }}
                          formatter={(value: number) => [`$${Math.round(value).toLocaleString()}`, 'Value']}
                        />
                        <Area type="monotone" dataKey="value" stroke="#10b981" fillOpacity={1} fill={`url(#colorValue${idx})`} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
