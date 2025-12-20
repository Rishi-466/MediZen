
import React from 'react';
import { CityHealthSnapshot } from '../types';
import { Activity, Star, Microscope } from 'lucide-react';

interface CityHealthReportProps {
  snapshot: CityHealthSnapshot;
}

export const CityHealthReport: React.FC<CityHealthReportProps> = ({ snapshot }) => {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-800">{snapshot.cityName}</h3>
          <p className="text-slate-500 font-medium">{snapshot.country}</p>
        </div>
        <div className="flex flex-col items-center">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold border-4 ${snapshot.healthScore > 75 ? 'border-green-100 bg-green-50 text-green-600' : snapshot.healthScore > 50 ? 'border-yellow-100 bg-yellow-50 text-yellow-600' : 'border-red-100 bg-red-50 text-red-600'}`}>
            {snapshot.healthScore}
          </div>
          <span className="text-[10px] uppercase font-bold text-slate-400 mt-1">Score</span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
           <h4 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
              <Activity size={14} /> Prevalent Conditions
           </h4>
           <div className="space-y-2">
              {snapshot.topDiseases.map((d, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-lg shadow-sm">
                   <div className="w-1.5 h-1.5 rounded-full bg-rose-400"></div>
                   <span className="text-slate-700 text-sm font-medium">{d}</span>
                </div>
              ))}
           </div>
        </div>

        <div>
           <h4 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
              <Microscope size={14} /> Medical Advancements
           </h4>
           <ul className="space-y-2">
              {snapshot.medicalAdvancements.map((ma, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600">
                   <Star size={16} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                   {ma}
                </li>
              ))}
           </ul>
        </div>
      </div>
    </div>
  );
};
