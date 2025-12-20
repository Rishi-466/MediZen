
import React, { useEffect } from 'react';
import { LocationAnalysisResult, MapPoint, Facility } from '../types';
import { AlertTriangle, Pill, Building2, Factory, Plane, Droplet, ShieldCheck, PieChart as PieIcon } from 'lucide-react';

interface LocationReportProps {
  result: LocationAnalysisResult;
  imageUrl: string | null;
  coords: { lat: number; lng: number };
  onFacilitiesFound: (facilities: Omit<Facility, 'distance'>[]) => void;
}

// Simple SVG Donut Chart Component
const DonutChart = ({ data }: { data: { name: string; percentage: number; color: string }[] }) => {
    let cumulativePercent = 0;
    
    function getCoordinatesForPercent(percent: number) {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
    }
  
    return (
      <div className="flex items-center gap-6">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="-1 -1 2 2" className="transform -rotate-90 w-full h-full">
            {data.map((slice, i) => {
              const start = getCoordinatesForPercent(cumulativePercent);
              cumulativePercent += slice.percentage / 100;
              const end = getCoordinatesForPercent(cumulativePercent);
              const largeArcFlag = slice.percentage / 100 > 0.5 ? 1 : 0;
              
              const pathData = [
                `M ${start[0]} ${start[1]}`,
                `A 1 1 0 ${largeArcFlag} 1 ${end[0]} ${end[1]}`,
                `L 0 0`,
              ].join(' ');
  
              return (
                <path key={i} d={pathData} fill={slice.color} stroke="white" strokeWidth="0.05" />
              );
            })}
            {/* Inner Circle for Donut Effect */}
            <circle cx="0" cy="0" r="0.6" fill="white" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
             <PieIcon size={24} className="text-slate-300" />
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex flex-col gap-2 w-full">
            {data.map((slice, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: slice.color }}></span>
                        <span className="text-slate-600 font-medium">{slice.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{slice.percentage}%</span>
                </div>
            ))}
        </div>
      </div>
    );
  };

export const LocationReport: React.FC<LocationReportProps> = ({ result, coords, onFacilitiesFound }) => {
  
  // Effect to notify parent of facilities to plot on map
  useEffect(() => {
    // Defensively check for numeric coords and defined result
    if (result?.localFacilities && result.localFacilities.length > 0 && coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
      // Generate pseudo-coordinates around the center point for visualization
      // as the API does not provide exact coordinates for generic facilities.
      const facilitiesWithCoords = result.localFacilities.map((facility, index) => {
        const angle = (index / result.localFacilities.length) * 2 * Math.PI;
        // Offset by roughly 0.02 degrees (approx 2-3km)
        const radius = 0.02; 
        
        return {
          ...facility,
          lat: coords.lat + Math.sin(angle) * radius,
          lng: coords.lng + Math.cos(angle) * radius
        };
      });
      
      onFacilitiesFound(facilitiesWithCoords);
    }
  }, [result, coords, onFacilitiesFound]);

  if (!result) return <div className="p-8 text-center text-slate-400">Registry not found.</div>;

  return (
    <div className="p-6 space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-1 pb-4 border-b border-slate-100">
        <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none">{result.locationName || 'Analyzed Location'}</h3>
        <p className="text-xs text-slate-400 font-mono font-medium flex items-center gap-2">
           <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-500">LAT {(coords?.lat || 0).toFixed(2)}</span>
           <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-500">LNG {(coords?.lng || 0).toFixed(2)}</span>
        </p>
      </div>

      <div className="text-sm text-slate-600 leading-relaxed font-medium">
        {result.description}
      </div>

      {/* Disease Distribution Chart */}
      {result.disease_distribution && result.disease_distribution.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
             <h4 className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                 <AlertTriangle size={14} className="text-slate-400" /> Disease Prevalence Estimate
             </h4>
             <DonutChart data={result.disease_distribution} />
          </div>
      )}

      {/* Manufacturing Hub Analysis */}
      {result.manufacturing && (
        <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-xl">
            <div className="flex items-center gap-2 mb-4">
                <Factory size={18} className="text-teal-400" />
                <h4 className="text-sm font-bold text-teal-50 uppercase tracking-wider">Pharma Manufacturing</h4>
            </div>
            <p className="text-xs text-slate-300 mb-4 border-b border-slate-700 pb-3">{result.manufacturing.overview}</p>
            
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-green-400 mb-2">
                        <ShieldCheck size={12} /> PRODUCED LOCALLY
                    </div>
                    <ul className="space-y-1">
                        {result.manufacturing.local_production?.length > 0 ? (
                            result.manufacturing.local_production.map((item, i) => (
                              <li key={i} className="text-xs text-slate-400">• {item}</li>
                            ))
                        ) : (
                            <li className="text-xs text-slate-500 italic">Minimal local production</li>
                        )}
                    </ul>
                </div>
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400 mb-2">
                        <Plane size={12} /> MAJOR IMPORTS
                    </div>
                     <ul className="space-y-1">
                        {result.manufacturing.major_imports?.map((item, i) => (
                            <li key={i} className="text-xs text-slate-400">• {item}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
      )}

      {/* Access Statistics Bar Charts */}
      {result.access_stats && result.access_stats.length > 0 && (
          <div className="space-y-4">
             <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Regional Infrastructure</h4>
             {result.access_stats.map((stat, i) => (
                 <div key={i} className="space-y-1">
                     <div className="flex justify-between text-xs font-semibold text-slate-700">
                         <span>{stat.label}</span>
                         <span>{stat.percentage}%</span>
                     </div>
                     <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                         <div 
                           className={`h-full rounded-full ${stat.percentage > 70 ? 'bg-teal-500' : stat.percentage > 40 ? 'bg-blue-500' : 'bg-rose-500'}`} 
                           style={{ width: `${stat.percentage}%` }}
                         ></div>
                     </div>
                 </div>
             ))}
          </div>
      )}

      {/* Legacy Data: Meds & Facilities */}
      <div className="grid grid-cols-1 gap-4">
        {result.recommendedMedicines && result.recommendedMedicines.length > 0 && (
          <div className="bg-teal-50 p-4 rounded-xl border border-teal-100">
            <h4 className="flex items-center gap-2 text-teal-700 font-bold mb-3 text-xs uppercase">
               <Pill size={14} /> Recommended Meds
            </h4>
            <div className="flex flex-wrap gap-2">
              {result.recommendedMedicines.map((med, i) => (
                <span key={i} className="px-2 py-1 bg-white text-teal-700 text-[10px] font-bold uppercase tracking-wide rounded border border-teal-200 shadow-sm">
                  {med}
                </span>
              ))}
            </div>
          </div>
        )}

        {result.localFacilities && result.localFacilities.length > 0 && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="flex items-center gap-2 text-slate-500 font-bold mb-3 text-xs uppercase">
               <Building2 size={14} /> Nearest Facilities
            </h4>
            <ul className="space-y-2">
              {result.localFacilities.map((facility, i) => (
                <li key={i} className="flex justify-between items-center text-xs p-2 bg-slate-50 rounded border border-slate-100">
                  <span className="font-bold text-slate-700">{facility.name}</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider bg-white px-1.5 py-0.5 rounded shadow-sm">{facility.type}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
