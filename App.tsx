
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Droplet,
  ShieldCheck,
  Activity,
  Users,
  Settings,
  Search,
  AlertTriangle,
  Zap,
  Lock,
  MessageSquare,
  Globe,
  LogOut,
  MapPin,
  Bell,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  ShieldAlert,
  ChevronDown,
  FileWarning,
  User as UserIcon,
  Building,
  UserCircle,
  RefreshCw,
  Navigation,
  Save,
  Edit2,
  Camera,
  Cpu,
  Link as LinkIcon,
  Database,
  History,
  Info
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';
import { StakeholderType, WaterSensorData, TrustNode, AnalysisResult, Alert, User, SecurityEvent } from './types';
import { analyzeWaterTrustData, getAIPredictions } from './services/geminiService';

// --- MOCK DATA GENERATORS ---
const generateMockData = (points: number): WaterSensorData[] => {
  return Array.from({ length: points }).map((_, i) => ({
    timestamp: new Date(Date.now() - (points - i) * 3600000).toISOString(),
    flowRate: 450 + Math.random() * 100,
    purity: 92 + Math.random() * 6,
    reservoirLevel: 65 + Math.random() * 15,
    ph: 7.2 + (Math.random() - 0.5) * 0.4
  }));
};

const initialNodes: TrustNode[] = [
  { id: 'node-1', name: 'Central Valley Utility', type: StakeholderType.UTILITY, sharedDataPoints: 450, reputationScore: 98, lastUpdated: '2m ago', location: 'San Francisco, CA', status: 'active' },
  { id: 'node-2', name: 'Metro Industrial Hub', type: StakeholderType.INDUSTRY, sharedDataPoints: 120, reputationScore: 85, lastUpdated: '15m ago', location: 'Oakland, CA', status: 'syncing' },
  { id: 'node-3', name: 'State Water Agency', type: StakeholderType.GOVERNMENT, sharedDataPoints: 890, reputationScore: 99, lastUpdated: '1m ago', location: 'Sacramento, CA', status: 'active' },
  { id: 'node-4', name: 'GreenEco Monitoring', type: StakeholderType.ENVIRONMENTAL, sharedDataPoints: 55, reputationScore: 94, lastUpdated: '1h ago', location: 'Berkeley, CA', status: 'offline' },
];

const mockTrustLogs = [
  { id: 1, action: 'Block Validated', node: 'node-1', details: 'Consensus reached on Segment-4 purity data.', time: '10s ago' },
  { id: 2, action: 'Reputation Upgraded', node: 'node-3', details: 'Node maintained 100% uptime for 30 days.', time: '2m ago' },
  { id: 3, action: 'Cross-Verification', node: 'node-2', details: 'Flow data verified against satellite telemetry.', time: '5m ago' },
  { id: 4, action: 'Syncing Cluster', node: 'node-4', details: 'Initial bootstrap for Northern Basin cluster.', time: '1h ago' },
];

const mockSecurityEvents: SecurityEvent[] = [
  { id: 'ev-1', timestamp: new Date(Date.now() - 3600000).toISOString(), event: 'Unauthorized Access Attempt', severity: 'high', description: 'Failed login attempt from unrecognized node ID: HX-9900.' },
  { id: 'ev-2', timestamp: new Date(Date.now() - 7200000).toISOString(), event: 'Consensus Divergence', severity: 'medium', description: 'Small drift in purity data validation across Segment B.' },
  { id: 'ev-3', timestamp: new Date(Date.now() - 86400000).toISOString(), event: 'Reputation Shield Triggered', severity: 'low', description: 'Node 2 was temporarily throttled due to high latency.' },
];

const App: React.FC = () => {
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [user, setUser] = useState<User | null>(null);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');

  // Profile Edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editOrg, setEditOrg] = useState('');
  const [editProfilePic, setEditProfilePic] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // App State
  const [view, setView] = useState<'dashboard' | 'network' | 'ai' | 'security' | 'profile'>('dashboard');
  const [data, setData] = useState<WaterSensorData[]>(generateMockData(24));
  const [aiAnalysis, setAiAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [userInput, setUserInput] = useState("");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [location, setLocation] = useState<{ lat: number; lng: number, accuracy?: number } | null>(null);
  const [locationName, setLocationName] = useState("Acquiring location...");
  const [nodeFilter, setNodeFilter] = useState<string>('All');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // --- ACTIONS ---
  const requestLocation = useCallback(() => {
    if ("geolocation" in navigator) {
      setLocationName("Updating location...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy
          });
          setLocationName(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        },
        (error) => {
          console.error("Location access denied", error);
          setLocationName("Location Access Denied");
        },
        { enableHighAccuracy: true }
      );
    } else {
      setLocationName("Geolocation Not Supported");
    }
  }, []);

  // --- EFFECTS ---

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => {
      setData(prev => {
        const last = prev[prev.length - 1];
        const anomalyTrigger = Math.random() > 0.95;

        if (anomalyTrigger) {
          const newAlert: Alert = {
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toISOString(),
            type: 'critical',
            message: `Sudden Purity Drop detected at Monitoring Node ${Math.floor(Math.random() * 100)}`,
            source: 'Edge Sensor 04'
          };
          setAlerts(prevA => [newAlert, ...prevA].slice(0, 5));
        }

        const next: WaterSensorData = {
          timestamp: new Date().toISOString(),
          flowRate: last.flowRate + (Math.random() - 0.5) * 10,
          purity: Math.min(100, Math.max(0, last.purity + (Math.random() - 0.5) * 1)),
          reservoirLevel: Math.max(0, Math.min(100, last.reservoirLevel + (Math.random() - 0.5) * 0.2)),
          ph: last.ph + (Math.random() - 0.5) * 0.05
        };
        return [...prev.slice(1), next];
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    const detectedRole: 'Admin' | 'Operator' = email.toLowerCase().includes('operator') ? 'Operator' : 'Admin';

    const newUser: User = {
      id: '1',
      email: email,
      name: name || (detectedRole === 'Admin' ? 'Sarah Connor' : 'Kyle Reese'),
      organization: org || 'Central Water Authority',
      role: detectedRole
    };
    setUser(newUser);
    setEditName(newUser.name);
    setEditOrg(newUser.organization);
    setEditProfilePic(newUser.profilePic);
    setIsLoggedIn(true);
  };

  const handleSaveProfile = () => {
    if (user) {
      setUser({
        ...user,
        name: editName,
        organization: editOrg,
        profilePic: editProfilePic
      });
      setIsEditingProfile(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditProfilePic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAIQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    setIsAnalyzing(true);
    try {
      const res = await analyzeWaterTrustData(data, initialNodes, userInput, location || undefined);
      setAiAnalysis(res);

      if (res.criticality === 'high') {
        setAlerts(prev => [{
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          type: 'critical',
          message: `AI Flagged Critical Risk: ${res.anomalies[0] || 'Unusual data pattern detected'}`,
          source: 'Gemini Insight Engine'
        }, ...prev]);
      }
      setUserInput("");
    } catch (error) {
      console.error("AI Analysis failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredNodes = useMemo(() => {
    if (nodeFilter === 'All') return initialNodes;
    return initialNodes.filter(node => node.type === nodeFilter);
  }, [nodeFilter]);

  const selectedNode = useMemo(() => {
    return initialNodes.find(n => n.id === selectedNodeId) || initialNodes[0];
  }, [selectedNodeId]);

  const avatarUrl = user?.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name}`;
  // Fix: Defined editAvatarUrl to resolve "Cannot find name 'editAvatarUrl'" error
  const editAvatarUrl = editProfilePic || avatarUrl;

  // --- AUTH VIEW ---
  if (!isLoggedIn) {
    return (
      <div className="flex min-h-screen bg-slate-900 flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Abstract Background */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse delay-700"></div>
        </div>

        <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-[32px] p-8 shadow-2xl z-10 animate-in fade-in zoom-in duration-500">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-500/30 mb-4">
              <Droplet className="text-white w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight mb-2">H2O Trust</h1>
            <p className="text-slate-400 text-sm font-medium">Decentralized Water Monitoring</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            {authMode === 'signup' && (
              <div className="space-y-4 animate-in slide-in-from-top-4 duration-300">
                <div className="space-y-2">
                  <label className="text-xs font-black text-blue-300 uppercase tracking-widest pl-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="absolute left-4 top-3.5 text-slate-400" size={18} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sarah Connor"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-800/50 border border-slate-700 text-white pl-12 pr-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition placeholder:text-slate-600 font-bold"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-blue-300 uppercase tracking-widest pl-1">Organization</label>
                  <div className="relative">
                    <Building className="absolute left-4 top-3.5 text-slate-400" size={18} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Central Utility"
                      value={org}
                      onChange={(e) => setOrg(e.target.value)}
                      className="w-full bg-slate-800/50 border border-slate-700 text-white pl-12 pr-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition placeholder:text-slate-600 font-bold"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-black text-blue-300 uppercase tracking-widest pl-1">Email Address</label>
              <div className="relative">
                <Search className="absolute left-4 top-3.5 text-slate-400" size={18} /> {/* Using Search as generic icon or Mail if available, Search was imported, Mail was not. Let's stick to imported icons or generic div */}
                {/* Actually let's just use generic icon if Mail not imported. Checking imports... MessageSquare is imported. Let's use that or UserIcon again. */}
                <div className="absolute left-4 top-3.5 text-slate-400"><UserIcon size={18} /></div>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-800/50 border border-slate-700 text-white pl-12 pr-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition placeholder:text-slate-600 font-bold"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-blue-300 uppercase tracking-widest pl-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-slate-400" size={18} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-800/50 border border-slate-700 text-white pl-12 pr-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition placeholder:text-slate-600 font-bold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 mt-4"
            >
              <span>{authMode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ChevronDown className="rotate-[-90deg]" size={20} />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <p className="text-slate-400 text-sm font-medium">
              {authMode === 'login' ? "Don't have an account?" : "Already have an account?"}
              <button
                onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                className="ml-2 text-blue-400 hover:text-blue-300 font-black transition-colors"
                type="button"
              >
                {authMode === 'login' ? 'Sign Up' : 'Log In'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- MAIN APP VIEW ---
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <aside className="w-64 bg-slate-900 text-white flex flex-col z-20">
        <div className="p-8 flex items-center space-x-3 cursor-pointer" onClick={() => setView('dashboard')}>
          <div className="bg-blue-500 p-2 rounded-lg shadow-lg shadow-blue-500/20">
            <Droplet className="text-white w-6 h-6" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">H2O Trust</h1>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          <NavBtn active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<Activity size={20} />} label="Dashboard" />
          <NavBtn active={view === 'network'} onClick={() => setView('network')} icon={<Globe size={20} />} label="Trusted Network" />
          <NavBtn active={view === 'ai'} onClick={() => setView('ai')} icon={<Zap size={20} />} label="AI Predictor" />
          {user?.role === 'Admin' && (
            <NavBtn active={view === 'security'} onClick={() => setView('security')} icon={<ShieldCheck size={20} />} label="Governance" />
          )}
          <NavBtn active={view === 'profile'} onClick={() => setView('profile')} icon={<UserCircle size={20} />} label="Profile" />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="mb-4 px-4">
            <div className="flex items-center space-x-2 text-[10px] font-black text-slate-500 uppercase mb-2">
              <ShieldCheck size={10} />
              <span>Identity Verified</span>
            </div>
            <div className="text-xs bg-slate-800/50 p-2 rounded-lg border border-slate-700/50">
              <p className="font-bold text-blue-400">{user?.role}</p>
              <p className="text-slate-500 truncate">{user?.organization}</p>
            </div>
          </div>
          <button
            onClick={() => setIsLoggedIn(false)}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition"
          >
            <LogOut size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div>
            <div className="flex items-center space-x-3 text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">
              <MapPin size={12} className="text-blue-500" />
              <span>Location: {locationName}</span>
            </div>
            <h2 className="text-2xl font-black text-slate-800 capitalize tracking-tight">{view === 'network' ? 'Trust Ecosystem' : view}</h2>
          </div>

          <div className="flex items-center space-x-6">
            <div className="relative group cursor-pointer" onClick={() => setView('dashboard')}>
              <Bell size={20} className="text-slate-400 group-hover:text-blue-500 transition" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold border-2 border-white animate-bounce">
                  {alerts.length}
                </span>
              )}
            </div>

            <div className="flex items-center space-x-3 border-l border-slate-200 pl-6 cursor-pointer group" onClick={() => setView('profile')}>
              <div className="text-right">
                <p className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition">{user?.name}</p>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{user?.organization}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-[2px]">
                <img src={avatarUrl} className="w-full h-full bg-white rounded-[10px] object-cover" alt="user" />
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
          {view === 'dashboard' && (
            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-12 lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-lg font-black text-slate-800">System Dynamics</h3>
                    <p className="text-sm text-slate-500">Real-time telemetry from edge-connected sensors</p>
                  </div>
                  <div className="flex space-x-2">
                    <Badge color="blue" label="Live Stream" pulse />
                    <Badge color="slate" label="Validated" />
                  </div>
                </div>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                      <defs>
                        <linearGradient id="purityGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="timestamp" tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} fontSize={10} axisLine={false} tickLine={false} />
                      <YAxis fontSize={10} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                      <Area type="monotone" dataKey="purity" stroke="#3b82f6" strokeWidth={3} fill="url(#purityGradient)" />
                      <Area type="monotone" dataKey="reservoirLevel" stroke="#10b981" strokeWidth={2} fill="transparent" strokeDasharray="5 5" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="col-span-12 lg:col-span-4 space-y-6">
                <StatusCard title="Flow Capacity" value={`${data[data.length - 1].flowRate.toFixed(1)} L/s`} color="blue" />
                <StatusCard title="Water Purity" value={`${data[data.length - 1].purity.toFixed(2)}%`} color="emerald" />
                <StatusCard title="Network Trust" value="High (0.98)" color="indigo" />
                <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl">
                  <h4 className="font-bold flex items-center space-x-2 mb-4">
                    <Zap size={16} className="text-yellow-400" />
                    <span>Edge Predictor</span>
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4"> Decentralized consensus is active. 12 adjacent nodes currently validating your local stream data. </p>
                  <button onClick={() => setView('ai')} className="w-full py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-xs font-bold transition"> Run Deep Analysis </button>
                </div>
              </div>
            </div>
          )}

          {view === 'network' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <NetworkStat label="Nodes Online" value="12" sub="8 Active Clusters" icon={<Globe className="text-blue-500" size={16} />} />
                <NetworkStat label="Consensus Speed" value="1.2ms" sub="Proof-of-Trust" icon={<Zap className="text-yellow-500" size={16} />} />
                <NetworkStat label="Data Shared" value="1.2 PB" sub="Federated Storage" icon={<Database className="text-indigo-500" size={16} />} />
                <NetworkStat label="Reputation" value="Global 94%" sub="Consensus Validated" icon={<ShieldCheck className="text-emerald-500" size={16} />} />
              </div>

              <div className="grid grid-cols-12 gap-8">
                {/* Node Explorer */}
                <div className="col-span-12 xl:col-span-8 space-y-8">
                  <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-black text-slate-800 tracking-tight">Trust Network Topology</h3>
                        <p className="text-sm text-slate-500">Registry of stakeholders providing validated data streams.</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <select
                          value={nodeFilter}
                          onChange={(e) => setNodeFilter(e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-600 outline-none"
                        >
                          <option value="All">All Types</option>
                          <option value={StakeholderType.UTILITY}>Utilities</option>
                          <option value={StakeholderType.INDUSTRY}>Industry</option>
                          <option value={StakeholderType.GOVERNMENT}>Government</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50/80 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                          <tr>
                            <th className="px-8 py-5">Node Identity</th>
                            <th className="px-8 py-5">Stakeholder Class</th>
                            <th className="px-8 py-5">Reputation</th>
                            <th className="px-8 py-5">Status</th>
                            <th className="px-8 py-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {filteredNodes.map(node => (
                            <tr
                              key={node.id}
                              onClick={() => setSelectedNodeId(node.id)}
                              className={`group cursor-pointer transition ${selectedNodeId === node.id ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                            >
                              <td className="px-8 py-5">
                                <div className="flex items-center space-x-3">
                                  <div className={`p-2 rounded-lg ${node.status === 'active' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'}`}>
                                    <Cpu size={18} />
                                  </div>
                                  <div>
                                    <p className="font-black text-slate-800">{node.name}</p>
                                    <p className="text-[10px] text-slate-400 font-mono">{node.id}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-8 py-5">
                                <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded text-[10px] font-black uppercase">
                                  {node.type}
                                </span>
                              </td>
                              <td className="px-8 py-5">
                                <div className="flex items-center space-x-2">
                                  <div className="flex-1 w-20 h-1.5 bg-slate-100 rounded-full">
                                    <div
                                      className={`h-full rounded-full ${node.reputationScore > 90 ? 'bg-emerald-500' : 'bg-blue-500'}`}
                                      style={{ width: `${node.reputationScore}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-xs font-black text-slate-600">{node.reputationScore}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5">
                                <StatusBadge status={node.status} />
                              </td>
                              <td className="px-8 py-5 text-right">
                                <button className="text-slate-300 group-hover:text-blue-600 transition">
                                  <ExternalLink size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Network Infrastructure Section */}
                  <div className="bg-slate-900 rounded-[32px] p-8 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-12 text-blue-500/10 pointer-events-none">
                      <ShieldCheck size={200} />
                    </div>
                    <div className="relative z-10 max-w-xl">
                      <div className="flex items-center space-x-2 text-blue-400 mb-6">
                        <LinkIcon size={20} />
                        <h3 className="font-black text-sm uppercase tracking-widest">Protocol Architecture</h3>
                      </div>
                      <h4 className="text-3xl font-black mb-4 tracking-tighter">Decentralized Trust Verification</h4>
                      <p className="text-slate-400 text-sm leading-relaxed mb-8">
                        Our framework ensures data integrity without a central authority. Each node contributes
                        encrypted telemetry. Consensus is reached through "Proof-of-Trust", where nodes with
                        higher reputation weight the validation of incoming data streams.
                      </p>
                      <div className="grid grid-cols-2 gap-8">
                        <div>
                          <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Current Epoch</p>
                          <p className="text-xl font-mono font-black">#48,902,120</p>
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Active Consensus</p>
                          <p className="text-xl font-mono font-black">98.4% Health</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Network Side Panel */}
                <div className="col-span-12 xl:col-span-4 space-y-8">
                  {/* Selected Node Details */}
                  <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h4 className="font-black text-sm text-slate-400 uppercase tracking-widest">Selected Node</h4>
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Info size={16} /></div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-14 h-14 rounded-2xl bg-slate-900 flex items-center justify-center text-white">
                          <Building size={24} />
                        </div>
                        <div>
                          <h5 className="font-black text-lg text-slate-800">{selectedNode.name}</h5>
                          <p className="text-xs text-slate-500">{selectedNode.location}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <div className="bg-slate-50 p-4 rounded-2xl">
                          <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Data Points</p>
                          <p className="text-lg font-black text-slate-800">{selectedNode.sharedDataPoints}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-2xl">
                          <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Uptime</p>
                          <p className="text-lg font-black text-emerald-600">99.9%</p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100">
                        <p className="text-xs font-black text-slate-400 uppercase mb-4">Verification Logs</p>
                        <div className="space-y-4">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="flex items-start space-x-3">
                              <div className="mt-1 w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                              <p className="text-[11px] text-slate-600 leading-tight">
                                <span className="font-bold text-slate-800">Validation: </span>
                                Stream S-{i} verified by {3 + i} nodes.
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Network Activity */}
                  <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h4 className="font-black text-sm text-slate-400 uppercase tracking-widest">Global Activity</h4>
                      <History size={16} className="text-slate-300" />
                    </div>

                    <div className="space-y-6">
                      {mockTrustLogs.map(log => (
                        <div key={log.id} className="relative pl-6 pb-6 border-l border-slate-100 last:pb-0">
                          <div className="absolute left-[-5px] top-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-blue-500"></div>
                          <p className="text-[10px] font-black text-blue-500 uppercase mb-1">{log.action}</p>
                          <p className="text-xs font-bold text-slate-800 mb-1">{log.details}</p>
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span className="font-mono">{log.node}</span>
                            <span>{log.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button className="w-full mt-8 py-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-xs font-black text-slate-500 transition">
                      VIEW FULL AUDIT TRAIL
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'ai' && (
            <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
              <div className="bg-white rounded-[40px] shadow-2xl shadow-blue-900/10 border border-slate-200 overflow-hidden">
                <div className="p-12 bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900 text-white">
                  <div className="bg-blue-400/20 w-16 h-16 rounded-3xl flex items-center justify-center mb-6 backdrop-blur-md">
                    <MessageSquare size={32} />
                  </div>
                  <h2 className="text-4xl font-black tracking-tighter mb-4">Gemini Trust Intelligence</h2>
                  <p className="text-blue-100 text-lg max-w-2xl font-medium leading-relaxed"> Collaborative cross-node analysis powered by advanced generative reasoning. </p>
                </div>

                <div className="p-12 space-y-12">
                  <form onSubmit={handleAIQuery} className="relative">
                    <input
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="e.g. 'Audit the flow rate anomalies in San Francisco...'"
                      className="w-full px-8 py-6 bg-slate-100 border-none rounded-[30px] text-lg font-medium focus:ring-4 focus:ring-blue-500/10 outline-none transition placeholder:text-slate-400"
                    />
                    <button
                      disabled={isAnalyzing}
                      className="absolute right-3 top-3 bottom-3 px-8 bg-blue-600 text-white rounded-[24px] font-black hover:bg-blue-500 transition shadow-xl shadow-blue-500/30 disabled:opacity-50 flex items-center space-x-2"
                    >
                      {isAnalyzing ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div> : <><Zap size={20} /><span>ANALYZE</span></>}
                    </button>
                  </form>

                  {aiAnalysis && (
                    <div className="space-y-12 animate-in fade-in zoom-in duration-500">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        <div className="space-y-8">
                          <div>
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Executive Summary</h4>
                            <div className="bg-blue-50/50 p-8 rounded-[30px] border border-blue-100">
                              <p className="text-slate-800 text-lg leading-relaxed font-medium">{aiAnalysis.summary}</p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-8">
                          <div>
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Anomalies Detected</h4>
                            <div className="space-y-3">
                              {aiAnalysis.anomalies.map((a, i) => (
                                <div key={i} className="flex items-center space-x-4 p-5 bg-white border border-slate-200 rounded-2xl shadow-sm transition hover:border-red-200">
                                  <div className="bg-red-50 p-2 rounded-xl text-red-500"><AlertTriangle size={20} /></div>
                                  <span className="text-slate-700 font-bold">{a}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'security' && user?.role === 'Admin' && (
            <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-500 pb-12">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-8 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-slate-800">Governance Controls</h3>
                    <p className="text-sm text-slate-500">Manage node participation and privacy rules.</p>
                  </div>
                  <Badge color="blue" label="Secure Node Alpha" />
                </div>
                <div className="p-10 space-y-12">
                  <div className="space-y-3">
                    {mockSecurityEvents.map(event => (
                      <div key={event.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                        <p className="text-sm font-black text-slate-800">{event.event}</p>
                        <p className="text-xs text-slate-500">{event.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'profile' && (
            <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
              <div className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
                <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
                  <div className="absolute -bottom-16 left-12 w-32 h-32 rounded-3xl border-4 border-white shadow-xl bg-white p-1 overflow-hidden relative group">
                    <img src={isEditingProfile ? editAvatarUrl : avatarUrl} className="w-full h-full rounded-2xl object-cover" alt="avatar" />
                    {isEditingProfile && (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-2xl"
                      >
                        <Camera size={24} className="mb-1" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Change Pic</span>
                        <input
                          type="file"
                          ref={fileInputRef}
                          className="hidden"
                          accept="image/*"
                          onChange={handleImageUpload}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-20 px-12 pb-12">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1 max-w-lg">
                      {isEditingProfile ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="text-3xl font-black text-slate-800 bg-slate-100 rounded-xl px-4 py-1 outline-none focus:ring-2 focus:ring-blue-500 w-full"
                            placeholder="Full Name"
                          />
                          <p className="text-slate-500 font-medium">{user?.email}</p>
                        </div>
                      ) : (
                        <div>
                          <h3 className="text-3xl font-black text-slate-800">{user?.name}</h3>
                          <p className="text-slate-500 font-medium">{user?.email}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex space-x-3">
                      {isEditingProfile ? (
                        <>
                          <button
                            onClick={() => {
                              setIsEditingProfile(false);
                              setEditName(user?.name || '');
                              setEditOrg(user?.organization || '');
                              setEditProfilePic(user?.profilePic);
                            }}
                            className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveProfile}
                            className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-500 transition shadow-lg shadow-blue-500/20 flex items-center space-x-2"
                          >
                            <Save size={16} />
                            <span>Save Changes</span>
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setIsEditingProfile(true)}
                          className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition flex items-center space-x-2"
                        >
                          <Edit2 size={16} />
                          <span>Edit Profile</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mt-12">
                    <section className="space-y-6">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b pb-2">Node Information</h4>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center space-x-3 text-slate-600"><Building size={18} /> <span className="text-sm font-bold">Organization</span></div>
                          {isEditingProfile ? (
                            <input
                              type="text"
                              value={editOrg}
                              onChange={(e) => setEditOrg(e.target.value)}
                              className="text-sm font-black text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-1 outline-none"
                            />
                          ) : (
                            <span className="text-sm font-black text-slate-800">{user?.organization}</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center space-x-3 text-slate-600"><ShieldCheck size={18} /> <span className="text-sm font-bold">Role</span></div>
                          <span className="text-sm font-black text-blue-600">{user?.role}</span>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Active Geolocation Access</h4>
                        <button
                          onClick={requestLocation}
                          className="flex items-center space-x-1 text-[10px] font-black text-blue-600 uppercase hover:underline"
                        >
                          <RefreshCw size={12} />
                          <span>Refresh Coordinates</span>
                        </button>
                      </div>
                      <div className="bg-slate-900 rounded-[30px] p-8 text-white relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-8 text-white/5 pointer-events-none group-hover:text-blue-500/10 transition-colors">
                          <Navigation size={120} />
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center space-x-2 text-blue-400 mb-4">
                            <MapPin size={20} />
                            <span className="text-sm font-black uppercase tracking-widest">Verified Node GPS</span>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">LAT</p>
                              <p className="text-xl font-mono font-black">{location?.lat?.toFixed(6) || '---'}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">LNG</p>
                              <p className="text-xl font-mono font-black">{location?.lng?.toFixed(6) || '---'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

// --- HELPER COMPONENTS ---

const NavBtn: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
    <div className={`${active ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`}>{icon}</div>
    <span className="font-bold text-sm tracking-tight">{label}</span>
  </button>
);

const StatusCard: React.FC<{ title: string, value: string, color: string }> = ({ title, value, color }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition group">
    <div className="flex items-center justify-between mb-2">
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{title}</p>
      <div className={`w-2 h-2 rounded-full bg-${color}-500 group-hover:animate-pulse`}></div>
    </div>
    <p className="text-2xl font-black text-slate-800">{value}</p>
  </div>
);

const NetworkStat: React.FC<{ label: string, value: string, sub: string, icon: React.ReactNode }> = ({ label, value, sub, icon }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start space-x-4">
    <div className="bg-slate-50 p-3 rounded-xl">{icon}</div>
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-2xl font-black text-slate-800 mb-0.5">{value}</p>
      <p className="text-[10px] font-bold text-slate-500 uppercase">{sub}</p>
    </div>
  </div>
);

const StatusBadge: React.FC<{ status: 'active' | 'syncing' | 'offline' }> = ({ status }) => {
  const configs = {
    active: { label: 'Online', bg: 'bg-emerald-50', text: 'text-emerald-600', dot: 'bg-emerald-500' },
    syncing: { label: 'Syncing', bg: 'bg-blue-50', text: 'text-blue-600', dot: 'bg-blue-500' },
    offline: { label: 'Offline', bg: 'bg-slate-100', text: 'text-slate-500', dot: 'bg-slate-400' }
  };
  const c = configs[status];
  return (
    <span className={`flex items-center w-fit px-3 py-1 rounded-full ${c.bg} ${c.text} text-[10px] font-black uppercase tracking-widest`}>
      <div className={`w-1.5 h-1.5 rounded-full ${c.dot} mr-2 ${status === 'syncing' ? 'animate-pulse' : ''}`}></div>
      {c.label}
    </span>
  );
};

const Badge: React.FC<{ color: string, label: string, pulse?: boolean }> = ({ color, label, pulse }) => (
  <span className={`flex items-center px-3 py-1 rounded-full bg-${color}-50 text-${color}-600 text-[10px] font-black uppercase tracking-widest`}>
    {pulse && <div className={`w-1.5 h-1.5 rounded-full bg-${color}-500 mr-2 animate-pulse`}></div>}
    {label}
  </span>
);

export default App;
