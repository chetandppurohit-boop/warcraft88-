import React, { useState, useEffect, useRef } from 'react';
import { Search, Info, MessageSquare, BookOpen, Globe, ChevronRight, Loader2, Send, X, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { geminiService } from './services/gemini';
import { MedicalCode, CodeAnalysis, ChatMessage } from './types';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<MedicalCode[]>([]);
  const [selectedCode, setSelectedCode] = useState<MedicalCode | null>(null);
  const [analysis, setAnalysis] = useState<CodeAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSearch = async (e?: React.FormEvent, overrideQuery?: string) => {
    e?.preventDefault();
    const query = overrideQuery || searchQuery;
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const results = await geminiService.searchCodes(query);
      setSearchResults(results);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectCode = async (code: MedicalCode) => {
    setSelectedCode(code);
    setAnalysis(null);
    setIsAnalyzing(true);
    try {
      const result = await geminiService.analyzeCode(code.code, code.system);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatting) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsChatting(true);

    try {
      const stream = await geminiService.chat(userMsg, []);
      let fullContent = '';
      setChatMessages(prev => [...prev, { role: 'model', content: '' }]);

      for await (const chunk of stream) {
        fullContent += chunk.text || '';
        setChatMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = fullContent;
          return newMessages;
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsChatting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <BookOpen size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">MediCode AI</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Global Medical Standard</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#" className="hover:text-indigo-600 transition-colors">ICD-11</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">SNOMED CT</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">CPT</a>
            <div className="h-4 w-px bg-slate-200" />
            <div className="flex items-center gap-1 text-slate-400">
              <Globe size={14} />
              <span>Global Registry</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Search & Results */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Search Codes</h2>
            <form onSubmit={handleSearch} className="relative mb-6">
              <input
                type="text"
                placeholder="e.g. Type 2 Diabetes, ICD-10 J45..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <button 
                type="submit"
                disabled={isSearching}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {isSearching ? <Loader2 className="animate-spin" size={18} /> : <ChevronRight size={18} />}
              </button>
            </form>

            <div className="space-y-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Common Searches</p>
              <div className="flex flex-wrap gap-2">
                {['Hypertension', 'Type 2 Diabetes', 'Asthma', 'COVID-19', 'Chest Pain'].map(term => (
                  <button
                    key={term}
                    onClick={() => { setSearchQuery(term); handleSearch(undefined, term); }}
                    className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 rounded-lg transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[400px]">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-600">Search Results</h2>
              <span className="text-xs text-slate-400 font-mono">{searchResults.length} found</span>
            </div>
            <div className="flex-1 overflow-y-auto max-h-[600px] divide-y divide-slate-100">
              {searchResults.length > 0 ? (
                searchResults.map((res, idx) => (
                  <button
                    key={`${res.code}-${idx}`}
                    onClick={() => handleSelectCode(res)}
                    className={cn(
                      "w-full text-left p-4 hover:bg-indigo-50/50 transition-colors group flex items-start justify-between gap-3",
                      selectedCode?.code === res.code && "bg-indigo-50 border-l-4 border-indigo-600"
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                          {res.code}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">
                          {res.system}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 line-clamp-2 leading-snug">
                        {res.description}
                      </p>
                    </div>
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-400 transition-colors mt-1" />
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center text-slate-400">
                  <Search size={48} className="mb-4 opacity-20" />
                  <p className="text-sm">Search for a medical condition or code to see results here.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Analysis & Chat */}
        <div className="lg:col-span-8 space-y-6">
          {/* Code Analysis View */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                  <Info size={20} />
                </div>
                <h2 className="text-lg font-bold text-slate-800">Code Analysis</h2>
              </div>
              {selectedCode && (
                <button 
                  onClick={() => copyToClipboard(selectedCode.code)}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  {copied === selectedCode.code ? <Check size={14} /> : <Copy size={14} />}
                  {copied === selectedCode.code ? 'Copied' : 'Copy Code'}
                </button>
              )}
            </div>

            <div className="p-8">
              {isAnalyzing ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <Loader2 className="animate-spin text-indigo-600" size={32} />
                  <p className="text-slate-500 text-sm animate-pulse">AI is analyzing clinical data...</p>
                </div>
              ) : selectedCode ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2">
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">{selectedCode.description}</h3>
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 bg-indigo-600 text-white text-sm font-bold rounded-full">
                          {selectedCode.code}
                        </span>
                        <span className="text-sm font-medium text-slate-500">
                          System: <span className="text-slate-900">{selectedCode.system}</span>
                        </span>
                        {selectedCode.country && (
                          <span className="text-sm font-medium text-slate-500">
                            Region: <span className="text-slate-900">{selectedCode.country}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {analysis && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Clinical Explanation</h4>
                          <div className="prose prose-sm text-slate-600 max-w-none">
                            <Markdown>{analysis.explanation}</Markdown>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Clinical Significance</h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {analysis.clinicalSignificance}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-6">
                        {analysis.billingNotes && (
                          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                            <h4 className="text-xs font-bold text-amber-700 uppercase tracking-widest mb-2">Billing & Documentation</h4>
                            <p className="text-sm text-amber-800 leading-relaxed">
                              {analysis.billingNotes}
                            </p>
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Related Codes</h4>
                          <div className="space-y-2">
                            {analysis.relatedCodes.map((rel, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:border-indigo-200 transition-colors cursor-pointer group">
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-indigo-600 font-mono block mb-0.5">{rel.code}</span>
                                  <p className="text-xs text-slate-600 truncate">{rel.description}</p>
                                </div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase ml-2">{rel.system}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                  <Info size={48} className="mb-4 opacity-20" />
                  <p className="text-sm max-w-xs">Select a code from the search results to view AI-powered clinical analysis and mapping.</p>
                </div>
              )}
            </div>
          </section>

          {/* Assistant Chat */}
          <section className="bg-slate-900 rounded-2xl shadow-xl overflow-hidden flex flex-col h-[500px]">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white">
                  <MessageSquare size={18} />
                </div>
                <h2 className="text-sm font-bold text-white">MediCode Assistant</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-bold text-white/40 uppercase">AI Online</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
              {chatMessages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                  <MessageSquare size={40} className="text-white" />
                  <p className="text-sm text-white max-w-[200px]">Ask me anything about medical coding standards or mapping.</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={cn(
                  "flex flex-col max-w-[85%]",
                  msg.role === 'user' ? "ml-auto items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                    msg.role === 'user' 
                      ? "bg-indigo-600 text-white rounded-tr-none" 
                      : "bg-white/10 text-slate-200 rounded-tl-none"
                  )}>
                    <div className="prose prose-invert prose-sm max-w-none">
                      <Markdown>
                        {msg.content}
                      </Markdown>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white/5 border-t border-white/10">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ask about cross-mapping, guidelines..."
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={isChatting}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isChatting}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {isChatting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-6 text-center text-slate-400 text-xs mt-12 border-t border-slate-200">
        <p>© 2024 MediCode AI • Clinical Decision Support Tool • Powered by Gemini 3.1 Pro</p>
        <p className="mt-2">Disclaimer: This tool is for informational purposes only and does not constitute medical advice or professional billing services.</p>
      </footer>
    </div>
  );
}
