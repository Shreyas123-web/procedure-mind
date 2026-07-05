import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, TrendingDown, Clock, ShieldCheck, Activity } from 'lucide-react';
import ApprovalModal from './ApprovalModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function Dashboard() {
  const [inventory, setInventory] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [serverLogs, setServerLogs] = useState([]);

  const fetchData = async () => {
    try {
      const [invRes, tasksRes] = await Promise.all([
        axios.get(`${API_URL}/inventory`),
        axios.get(`${API_URL}/tasks`)
      ]);
      setInventory(invRes.data);
      setTasks(tasksRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const fetchLogs = async () => {
    try {
      const logsRes = await axios.get(`${API_URL}/logs`);
      setServerLogs(logsRes.data);
    } catch (error) {
      // Ignore poll errors to prevent console spam
    }
  };

  useEffect(() => {
    fetchData();
    fetchLogs();
    const interval = setInterval(() => {
      fetchData();
      fetchLogs();
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const triggerProcurement = async (itemId) => {
    try {
      await axios.post(`${API_URL}/trigger-procurement?item_id=${itemId}`);
      fetchData();
    } catch (error) {
      console.error("Failed to trigger procurement:", error);
    }
  };

  const handleFileUpload = async (event, taskId) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadingTaskId(taskId);
    const formData = new FormData();
    formData.append("file", file);

    try {
      await axios.post(`${API_URL}/upload-quote/${taskId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      // Slight delay for dramatic effect during demo
      setTimeout(() => {
          fetchData();
          setUploadingTaskId(null);
      }, 1500);
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadingTaskId(null);
    }
  };

  const handleApprove = (taskId) => {
    // In a real app, call a POST /approve endpoint
    setIsModalOpen(false);
    alert(`Purchase Order for task ${taskId} sent to vendor!`);
  };

  const openApproval = (task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard icon={Activity} label="Active Procurements" value={tasks.filter(t => t.status !== 'completed').length} color="text-emerald-400" />
        <StatCard icon={TrendingDown} label="AI Negotiated Savings" value="$2,450" color="text-indigo-400" />
        <StatCard icon={Package} label="Critical Stock Items" value={inventory.filter(i => i.current_stock < i.threshold).length} color="text-rose-400" />
        <StatCard icon={ShieldCheck} label="System Status" value="Secure" color="text-emerald-400" />
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Inventory Monitor (Phase 1) */}
        <div className="lg:col-span-1 glass-panel p-6 rounded-2xl">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Package size={20} className="text-indigo-400"/> Live Inventory
          </h2>
          <div className="space-y-4">
            {inventory.map(item => (
              <div key={item.id} className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-slate-200">{item.name}</h3>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${item.current_stock < item.threshold ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
                    {item.current_stock} / {item.threshold}
                  </span>
                </div>
                {item.current_stock < item.threshold && (
                  <button 
                    onClick={() => triggerProcurement(item.id)}
                    className="mt-3 w-full text-xs font-medium bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 py-1.5 rounded transition-colors border border-indigo-500/30"
                  >
                    Simulate AI Trigger (Phase 1)
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Active Negotiations (Phase 3 & 4) */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
           <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Clock size={20} className="text-indigo-400"/> AI Procurement Tasks
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-sm">
                  <th className="pb-3 font-medium">Item</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Best Quote</th>
                  <th className="pb-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {tasks.length === 0 ? (
                  <tr><td colSpan="4" className="text-center py-8 text-slate-500">No active tasks. Trigger an item on the left to start.</td></tr>
                ) : (
                  tasks.map(task => (
                    <tr key={task.id} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 font-medium text-slate-200">{task.item.name}</td>
                      <td className="py-4">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="py-4">
                        {task.best_price ? <span className="text-emerald-400 font-bold">${task.best_price.toFixed(2)}</span> : <span className="text-slate-500">Pending</span>}
                      </td>
                      <td className="py-4">
                        {task.status === 'ready_for_approval' ? (
                          <button 
                            onClick={() => openApproval(task)}
                            className="btn-primary text-xs py-1.5 px-3"
                          >
                            Review
                          </button>
                        ) : task.status === 'pending_quotes' ? (
                          <div className="flex items-center gap-2 text-slate-500 text-xs italic">
                            <div className="w-3 h-3 rounded-full border-2 border-slate-500 border-t-transparent animate-spin"></div>
                            Awaiting Vendor...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-indigo-400 text-xs italic">
                            <div className="w-3 h-3 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin"></div>
                            AI Negotiating...
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      {/* Live Server Log Terminal */}
      <div className="mt-8 rounded-xl border border-slate-700/50 bg-black overflow-hidden shadow-2xl">
        <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-xs font-mono text-slate-400 font-semibold uppercase tracking-wider">FastAPI Backend Terminal</span>
          </div>
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-600"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-slate-600"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          </div>
        </div>
        <div className="p-4 h-48 overflow-y-auto font-mono text-xs flex flex-col-reverse bg-black/90">
          {serverLogs.length === 0 ? (
            <div className="text-slate-600 italic">Waiting for backend connection...</div>
          ) : (
            serverLogs.map((log, i) => (
              <div key={i} className="mb-1 leading-relaxed border-b border-slate-900/50 pb-1">
                <span className="text-slate-500">[{log.time}]</span>{' '}
                <span className={`font-semibold ${
                  log.module === 'SYSTEM' ? 'text-blue-400' :
                  log.module === 'DATABASE' ? 'text-purple-400' :
                  log.module === 'AI_ENGINE' ? 'text-rose-400' :
                  log.module === 'AI_LOGIC' ? 'text-amber-400' :
                  log.module === 'AI_NEGOTIATOR' ? 'text-emerald-400' :
                  'text-slate-300'
                }`}>[{log.module}]</span>{' '}
                <span className="text-emerald-300/90">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Phase 5: Human in the loop modal */}
      <ApprovalModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        task={selectedTask}
        onApprove={handleApprove}
      />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="glass-panel p-5 rounded-2xl flex items-center gap-4">
      <div className={`p-3 rounded-xl bg-slate-800 border border-slate-700 ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-sm text-slate-400 font-medium">{label}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending_quotes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    negotiating: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse',
    ready_for_approval: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-bold'
  };
  
  const labels = {
    pending_quotes: 'Awaiting Vendors',
    negotiating: 'AI Negotiating',
    ready_for_approval: 'Needs Approval'
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs border ${styles[status] || 'bg-slate-800 text-slate-300'}`}>
      {labels[status] || status}
    </span>
  );
}
