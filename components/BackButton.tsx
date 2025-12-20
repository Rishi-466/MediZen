
import React from 'react';
import { ArrowLeft } from 'lucide-react';

export const BackButton: React.FC<{ onClick: () => void, className?: string }> = ({ onClick, className = '' }) => {
  return (
    <button 
      onClick={onClick}
      className={`p-3 bg-white rounded-full shadow-md text-slate-700 hover:bg-slate-100 transition-colors ${className}`}
    >
      <ArrowLeft size={20} />
    </button>
  );
};
