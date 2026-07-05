import React from 'react';
import Dashboard from './components/Dashboard';
import { Hexagon, LogOut, Settings, Bell, Search } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 border-r border-slate-800/60 bg-slate-900/50 flex flex-col justify-between py-6 backdrop-blur-xl">
        <div className="flex-1">
          <div className="flex justify-center lg:justify-start lg:px-6 items-center gap-3 mb-12">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-[0_0_15px_rgba(79,70,229,0.5)]">
              <Hexagon className="text-white" size={24} />
            </div>
            <span className="text-xl font-bold text-white hidden lg:block tracking-tight">ProcureMind <span className="text-indigo-400 text-xs align-top">AI</span></span>
          </div>
          
          <nav className="flex flex-col gap-2 px-3 lg:px-4">
            <NavItem icon={Hexagon} label="Dashboard" active />
            <NavItem icon={Search} label="Suppliers" />
            <NavItem icon={Settings} label="AI Constraints" />
          </nav>
        </div>
        
        <div className="px-3 lg:px-4">
          <NavItem icon={LogOut} label="Sign Out" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-20 border-b border-slate-800 bg-slate-900/30 backdrop-blur flex items-center justify-between px-8 z-10 relative">
          <div>
            <h1 className="text-2xl font-bold text-white">Procurement Hub</h1>
            <p className="text-sm text-slate-400">Autonomous Supply Chain Intelligence</p>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 relative rounded-full hover:bg-slate-800 transition-colors text-slate-400">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse"></span>
            </button>
            <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center border-2 border-slate-700 shadow-lg">
              <span className="font-bold text-sm text-white">PM</span>
            </div>
          </div>
        </header>
        
        {/* Scrollable Dashboard */}
        <div className="flex-1 overflow-y-auto relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/10 via-slate-950 to-slate-950">
           {/* Abstract Background Elements */}
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-500/5 rounded-full blur-[100px] pointer-events-none"></div>
           
           <Dashboard />
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon: Icon, label, active }) {
  return (
    <button className={`flex items-center justify-center lg:justify-start gap-3 p-3 rounded-xl transition-all duration-200 group ${active ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'}`}>
      <Icon size={22} className={active ? 'text-indigo-400' : 'group-hover:text-slate-200 transition-colors'}/>
      <span className="font-medium hidden lg:block">{label}</span>
    </button>
  );
}

export default App;
