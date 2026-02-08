import React, { useState, useRef } from 'react';
import { Share2, Download, FileText, Calendar } from 'lucide-react';
import { AttendanceRecord } from '../types';
import { format, parseISO } from 'date-fns';
import { generatePDF, shareReport } from '../utils/reportUtils';

interface HistoryProps {
  allRecords: AttendanceRecord[];
}

export const History: React.FC<HistoryProps> = ({ allRecords }) => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const dateInputRef = useRef<HTMLInputElement>(null);

  const filteredRecords = allRecords.filter(r => r.date === selectedDate);

  const displayDate = selectedDate ? format(parseISO(selectedDate), 'd MMMM yyyy') : 'Select Date';

  const handleContainerClick = () => {
    if (dateInputRef.current) {
      // Check if showPicker is supported to avoid Uncaught TypeError
      if ('showPicker' in dateInputRef.current) {
        // @ts-ignore
        dateInputRef.current.showPicker();
      } else {
        dateInputRef.current.focus();
      }
    }
  };

  return (
    <div className="p-4 pb-4 max-w-lg mx-auto w-full">
       <h2 className="text-2xl font-bold text-gray-900 mb-6">History</h2>

       {/* Control Card */}
       <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm mb-6">
         <div className="flex items-center gap-3 mb-4 text-brand-600">
           <FileText size={20} />
           <h3 className="font-bold text-gray-900 text-lg">Past Attendance Report</h3>
         </div>
         <p className="text-gray-500 text-sm mb-6 leading-relaxed">
           Select a date to view, download, or share the daily report.
         </p>
         
         {/* Date Picker - Styled for better visibility */}
         <div className="relative mb-6 cursor-pointer group" onClick={handleContainerClick}>
           <input 
            ref={dateInputRef}
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full p-4 pl-4 pr-12 bg-white border border-gray-200 rounded-2xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent cursor-pointer shadow-sm transition-all hover:border-brand-200"
           />
           <div className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-500 bg-brand-50 p-2 rounded-lg pointer-events-none group-hover:bg-brand-100 transition-colors">
             <Calendar size={18} />
           </div>
         </div>

         {/* Actions */}
         <div className="grid grid-cols-2 gap-4">
           <button 
            onClick={() => shareReport(displayDate, filteredRecords)}
            className="flex flex-col items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 py-4 rounded-2xl hover:bg-gray-50 active:bg-gray-100 transition-all font-semibold text-sm shadow-sm"
           >
             <Share2 size={20} className="text-gray-500" />
             Share Report
           </button>
           <button 
            onClick={() => generatePDF(displayDate, filteredRecords)}
            className="flex flex-col items-center justify-center gap-2 bg-brand-600 text-white py-4 rounded-2xl hover:bg-brand-700 active:scale-95 transition-all font-semibold text-sm shadow-lg shadow-brand-100"
           >
             <Download size={20} />
             Download
           </button>
         </div>
       </div>

       {/* Report Preview */}
       <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
         <div className="bg-brand-600 p-6 text-center text-white relative overflow-hidden">
           {/* Decorative bg element */}
           <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-2 -translate-y-2">
             <FileText size={100} />
           </div>
           <h3 className="font-bold tracking-wider uppercase mb-1 text-sm opacity-90">Jalpan Sewa Report</h3>
           <p className="text-2xl font-bold">{displayDate}</p>
         </div>
         
         <div className="p-4">
           {filteredRecords.length === 0 ? (
             <div className="text-center py-10 flex flex-col items-center justify-center text-gray-400">
               <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                 <Calendar size={24} className="opacity-30" />
               </div>
               <p className="text-sm">No records found for this date.</p>
             </div>
           ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="text-xs text-gray-400 font-bold uppercase tracking-wider border-b border-gray-100">
                    <th className="pb-3 pl-2">Sewadar</th>
                    <th className="pb-3">Counter</th>
                    <th className="pb-3">In</th>
                    <th className="pb-3 pr-2 text-right">Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredRecords.map((r, i) => (
                    <tr key={r.id} className="group hover:bg-gray-50 transition-colors">
                      <td className="py-4 pl-2 font-semibold text-gray-900 group-hover:text-brand-700">{r.sewadarName}</td>
                      <td className="py-4 text-gray-500">{r.counter}</td>
                      <td className="py-4 text-brand-600 font-medium">{r.startTime}</td>
                      <td className="py-4 pr-2 text-right text-gray-400">
                        {r.endTime ? (
                          <span className="text-gray-600">{r.endTime}</span>
                        ) : (
                          <span className="text-green-500 font-medium text-xs bg-green-50 px-2 py-1 rounded-full">Active</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
           )}
         </div>
       </div>
    </div>
  );
};