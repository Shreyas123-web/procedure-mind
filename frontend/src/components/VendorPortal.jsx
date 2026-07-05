import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

export default function VendorPortal() {
  const [tasks, setTasks] = useState([]);
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [successTaskId, setSuccessTaskId] = useState(null);

  const fetchTasks = async () => {
    try {
      const res = await axios.get(`${API_URL}/tasks`);
      // Only show tasks that are awaiting quotes from vendors
      setTasks(res.data.filter(t => t.status === 'pending_quotes'));
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 2000);
    return () => clearInterval(interval);
  }, []);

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
      
      // Dramatic effect
      setTimeout(() => {
          setUploadingTaskId(null);
          setSuccessTaskId(taskId);
          setTimeout(() => {
            fetchTasks();
            setSuccessTaskId(null);
          }, 2000);
      }, 1500);
      
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadingTaskId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h2 className="text-3xl font-light tracking-tight text-white mb-2">Vendor Portal</h2>
        <p className="text-slate-400">Submit your PDF quotes for open procurement requests.</p>
      </header>

      {tasks.length === 0 ? (
        <div className="glass-panel p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-white mb-2">No Open Requests</h3>
          <p className="text-slate-400 max-w-md">There are currently no items awaiting vendor quotes. Check back later when ProcureMind needs supplies.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map(task => (
            <div key={task.id} className="glass-panel p-6 flex flex-col relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all duration-500 -mr-10 -mt-10"></div>
              
              <div className="flex justify-between items-start mb-4">
                <div className="badge bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Request #{task.id}</div>
                <span className="text-xs text-slate-400">Due ASAP</span>
              </div>
              
              <h3 className="text-xl font-semibold text-white mb-1">{task.item.name}</h3>
              <p className="text-sm text-slate-400 mb-6 flex-grow">Please submit your best price for this item.</p>
              
              {successTaskId === task.id ? (
                <div className="w-full py-3 px-4 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Quote Submitted
                </div>
              ) : uploadingTaskId === task.id ? (
                <div className="w-full py-3 px-4 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center gap-3">
                  <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-indigo-400 font-medium">Processing PDF...</span>
                </div>
              ) : (
                <div className="w-full relative">
                  <input 
                    type="file" 
                    id={`vendor-upload-${task.id}`} 
                    className="hidden" 
                    accept=".pdf"
                    onChange={(e) => handleFileUpload(e, task.id)} 
                  />
                  <label 
                    htmlFor={`vendor-upload-${task.id}`}
                    className="w-full py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer flex items-center justify-center gap-2 transition-colors border border-indigo-500 shadow-lg shadow-indigo-500/20"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload PDF Quote
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
