import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, FileText, AlertTriangle } from 'lucide-react';

export default function ApprovalModal({ isOpen, onClose, task, onApprove }) {
  if (!task) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-50"
          >
            <div className="glass-panel p-8 rounded-2xl">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-1">Purchase Order Approval</h2>
                  <p className="text-slate-400">Review AI negotiation for {task.item?.name}</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors">
                  <XCircle size={24} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="bg-slate-800/50 border border-slate-700 p-5 rounded-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <FileText className="text-indigo-400" size={20} />
                    <h3 className="font-semibold text-slate-200">Extracted Quote</h3>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Vendor:</span>
                      <span className="text-white font-medium">{task.best_vendor_name || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Price/Unit:</span>
                      <span className="text-emerald-400 font-bold">${task.best_price?.toFixed(2) || '0.00'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Delivery:</span>
                      <span className="text-white">{task.delivery_time || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/50 border border-indigo-900/50 p-5 rounded-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <AlertTriangle className="text-amber-400" size={20} />
                    <h3 className="font-semibold text-slate-200">AI Context</h3>
                  </div>
                  <div className="space-y-3 text-sm">
                     <div className="flex justify-between">
                      <span className="text-slate-400">Target Price:</span>
                      <span className="text-white">${task.item?.historical_price?.toFixed(2)}</span>
                    </div>
                     <div className="flex justify-between">
                      <span className="text-slate-400">Savings:</span>
                      <span className="text-emerald-400 font-bold">
                        ${((task.item?.historical_price - task.best_price) || 0).toFixed(2)} per unit
                      </span>
                    </div>
                    <p className="text-slate-300 mt-4 text-xs italic bg-slate-900/50 p-3 rounded border border-slate-700">
                      "Vendor agreed to match historical pricing after initial pushback email. Ready for execution."
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4">
                <button onClick={onClose} className="btn-secondary">
                  Reject & Re-negotiate
                </button>
                <button 
                  onClick={() => onApprove(task.id)}
                  className="btn-primary flex items-center gap-2"
                >
                  <CheckCircle size={18} />
                  Approve Purchase Order
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
