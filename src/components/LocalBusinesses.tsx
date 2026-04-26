import React, { useState, useEffect, useRef } from 'react';
import { searchLocalBusinesses, analyzeBusinessRisk, RiskAnalysis, fetchBusinessDetails, BusinessDetails } from '../services/geminiService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { MapPin, Star, Navigation, Mail, ShieldAlert, ShieldCheck, Shield, Loader2, Image as ImageIcon, Globe, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import OutreachModal from './OutreachModal';
import Markdown from 'react-markdown';

export default function LocalBusinesses({ user, capital, preferences }: { user: any, capital: number, preferences: string }) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<any | null>(null);
  const [riskAnalyses, setRiskAnalyses] = useState<Record<string, RiskAnalysis>>({});
  const [analyzingRisk, setAnalyzingRisk] = useState<Record<string, boolean>>({});
  const [businessDetails, setBusinessDetails] = useState<Record<string, BusinessDetails>>({});
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});
  // Tracks in-flight detail fetches — a ref so it's always current inside the effect
  const fetchingRef = useRef<Set<string>>(new Set());

  const handleSearch = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);
    setSummary('');

    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const query = preferences ? `businesses related to ${preferences}` : 'small businesses';
        const res = await searchLocalBusinesses(query, latitude, longitude);
        setSummary(res.text);
        setResults(res.places || []);
      } catch (err) {
        console.error(err);
        setError('Failed to search local businesses. Please try again.');
      } finally {
        setLoading(false);
      }
    }, () => {
      setError('Unable to retrieve your location. Please allow location access.');
      setLoading(false);
    });
  };

  // Automatically fetch details (images/website) for the results sequentially
  useEffect(() => {
    let isMounted = true;

    const fetchAllDetails = async () => {
      if (results.length === 0) return;

      for (const place of results) {
        if (!isMounted) break;

        // Use a ref so the guard is always current — avoids stale closure
        if (!businessDetails[place.name] && !fetchingRef.current.has(place.name)) {
          fetchingRef.current.add(place.name);
          try {
            const details = await fetchBusinessDetails(place.name, place.address);
            if (isMounted) {
              setBusinessDetails(prev => ({ ...prev, [place.name]: details }));
              setImageIndexes(prev => ({ ...prev, [place.name]: 0 }));
            }
          } catch (err) {
            console.error("Failed to fetch details for", place.name, err);
          } finally {
            fetchingRef.current.delete(place.name);
          }
          // Small delay to avoid hitting rate limits
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
      }
    };

    fetchAllDetails();

    return () => {
      isMounted = false;
    };
  }, [results]);

  const handleAnalyzeRisk = async (place: any) => {
    setAnalyzingRisk(prev => ({ ...prev, [place.name]: true }));
    try {
      const analysis = await analyzeBusinessRisk(place.name, place.address);
      setRiskAnalyses(prev => ({ ...prev, [place.name]: analysis }));
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzingRisk(prev => ({ ...prev, [place.name]: false }));
    }
  };

  const nextImage = (placeName: string, maxImages: number) => {
    setImageIndexes(prev => ({
      ...prev,
      [placeName]: (prev[placeName] + 1) % maxImages
    }));
  };

  const prevImage = (placeName: string, maxImages: number) => {
    setImageIndexes(prev => ({
      ...prev,
      [placeName]: (prev[placeName] - 1 + maxImages) % maxImages
    }));
  };

  const renderGallery = (place: any) => {
    const details = businessDetails[place.name];
    const isLoading = fetchingRef.current.has(place.name);

    if (isLoading) {
      return (
        <div className="w-full h-48 rounded-md bg-zinc-800/50 flex flex-col items-center justify-center text-zinc-500 border border-zinc-700/50">
          <Loader2 className="w-6 h-6 animate-spin mb-2" />
          <span className="text-xs">Finding gallery images...</span>
        </div>
      );
    }

    let images: string[] = [];
    if (details?.images && details.images.length > 0) {
      images = details.images;
    } else if (details?.website) {
      // Fallback to website screenshot if no images found but website exists
      images = [`https://image.thum.io/get/width/600/crop/600/${details.website}`];
    }

    if (images.length === 0) {
      return (
        <div className="w-full h-48 rounded-md overflow-hidden bg-zinc-800 relative border border-zinc-700/50">
          <img
            src={`https://picsum.photos/seed/${encodeURIComponent(place.name)}/600/400`}
            alt={place.name}
            className="w-full h-full object-cover opacity-60"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="bg-zinc-900/80 px-3 py-1 rounded-full text-xs text-zinc-400 flex items-center gap-1 backdrop-blur-sm">
              <ImageIcon className="w-3 h-3" /> Placeholder
            </span>
          </div>
        </div>
      );
    }

    const currentIndex = imageIndexes[place.name] || 0;

    return (
      <div className="w-full h-48 rounded-md overflow-hidden bg-zinc-900 relative group border border-zinc-700/50">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentIndex}
            src={images[currentIndex]}
            alt={`${place.name} gallery image ${currentIndex + 1}`}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onError={(e) => {
              // Fallback if image fails to load
              (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${encodeURIComponent(place.name + currentIndex)}/600/400`;
            }}
          />
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              onClick={() => prevImage(place.name, images.length)}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 backdrop-blur-sm"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => nextImage(place.name, images.length)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 backdrop-blur-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-y-1/2 flex gap-1">
              {images.map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === currentIndex ? 'bg-white' : 'bg-white/40'}`} />
              ))}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Local Opportunities</h2>
          <p className="text-zinc-400">Discover businesses near you that match your interests.</p>
        </div>
        <Button onClick={handleSearch} disabled={loading}>
          {loading ? 'Scanning Area...' : 'Scan Nearby Businesses'}
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg">
          {error}
        </div>
      )}

      {summary && (
        <Card className="bg-emerald-950/20 border-emerald-500/20">
          <CardContent className="p-6">
            <h3 className="font-semibold text-emerald-400 mb-4 flex items-center gap-2">
              <Navigation className="w-4 h-4" /> AI Area Analysis
            </h3>
            <div className="text-sm text-zinc-300 leading-relaxed markdown-body">
              <Markdown>{summary}</Markdown>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.map((place, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="h-full flex flex-col hover:border-emerald-500/50 transition-colors group">
              <CardHeader>
                <CardTitle className="text-xl group-hover:text-emerald-400 transition-colors">{place.name}</CardTitle>
                <CardDescription className="flex items-center gap-1 mt-1">
                  <MapPin className="w-3 h-3" /> {place.address || 'Address not available'}
                </CardDescription>
                {businessDetails[place.name]?.website && (
                  <a
                    href={businessDetails[place.name].website.startsWith('http') ? businessDetails[place.name].website : `https://${businessDetails[place.name].website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 mt-2 w-fit"
                  >
                    <Globe className="w-3 h-3" /> Visit Website
                  </a>
                )}
              </CardHeader>
              <CardContent className="flex-grow space-y-4">
                {place.rating && (
                  <div className="flex items-center gap-1 text-yellow-500">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="font-medium">{place.rating}</span>
                  </div>
                )}

                {renderGallery(place)}

                <div className="mt-4 border-t border-zinc-800/50 pt-4">
                  {riskAnalyses[place.name] ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-zinc-400">Risk Score</span>
                        <div className={`flex items-center gap-1 text-sm font-bold ${riskAnalyses[place.name].level === 'Low' ? 'text-emerald-400' :
                            riskAnalyses[place.name].level === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                          {riskAnalyses[place.name].level === 'Low' ? <ShieldCheck className="w-4 h-4" /> :
                            riskAnalyses[place.name].level === 'Medium' ? <Shield className="w-4 h-4" /> :
                              <ShieldAlert className="w-4 h-4" />}
                          {riskAnalyses[place.name].score}/100 ({riskAnalyses[place.name].level})
                        </div>
                      </div>
                      <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3 hover:line-clamp-none transition-all">
                        {riskAnalyses[place.name].reasoning}
                      </p>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => handleAnalyzeRisk(place)}
                      disabled={analyzingRisk[place.name]}
                    >
                      {analyzingRisk[place.name] ? (
                        <><Loader2 className="w-3 h-3 mr-2 animate-spin" /> Analyzing SEO & Reviews...</>
                      ) : (
                        <><Shield className="w-3 h-3 mr-2" /> Analyze Risk Score</>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
              <div className="p-6 pt-0 mt-auto">
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={() => setSelectedBusiness(place)}
                >
                  <Mail className="w-4 h-4 mr-2" /> Draft Outreach
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {selectedBusiness && (
        <OutreachModal
          user={user}
          business={selectedBusiness}
          capital={capital}
          onClose={() => setSelectedBusiness(null)}
        />
      )}
    </div>
  );
}
