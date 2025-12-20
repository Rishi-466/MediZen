
import React from 'react';
import { Shield, Zap, Globe, Smartphone, Microscope, Database } from 'lucide-react';

export const Features: React.FC = () => {
  const features = [
    {
      title: "High-Fidelity BioViewer",
      desc: "Interact with a medically accurate, procedurally generated 3D human model featuring realistic skin and internal systems.",
      icon: <Microscope className="w-6 h-6 text-yellow-500" />,
      color: "bg-yellow-50"
    },
    {
      title: "Clinical Diagnostics",
      desc: "Leveraging advanced algorithms to provide instant clinical analysis, telemetry simulation, and condition reports.",
      icon: <Zap className="w-6 h-6 text-teal-500" />,
      color: "bg-teal-50"
    },
    {
      title: "Secure Patient Records",
      desc: "Enterprise-grade encryption ensuring your medical records remain confidential and HIPAA compliant.",
      icon: <Shield className="w-6 h-6 text-green-500" />,
      color: "bg-green-50"
    },
    {
      title: "Global Connectivity",
      desc: "Access the MediZen network from anywhere in the world with real-time cloud synchronization.",
      icon: <Globe className="w-6 h-6 text-blue-500" />,
      color: "bg-blue-50"
    },
    {
      title: "Mobile First Design",
      desc: "Optimized for tablets and phones for medical professionals on the go.",
      icon: <Smartphone className="w-6 h-6 text-purple-500" />,
      color: "bg-purple-50"
    },
    {
      title: "Research Integration",
      desc: "Integrated with the latest medical journals and research databases for instant reference.",
      icon: <Database className="w-6 h-6 text-rose-500" />,
      color: "bg-rose-50"
    }
  ];

  return (
    <div className="p-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
          Why Choose <span className="text-teal-600">MediZen</span>?
        </h2>
        <p className="text-lg text-slate-600">
          We combine cutting-edge 3D visualization with powerful technology to empower medical professionals and students.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {features.map((feature, idx) => (
          <div key={idx} className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group">
            <div className={`w-14 h-14 ${feature.color} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
              {feature.icon}
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">{feature.title}</h3>
            <p className="text-slate-500 leading-relaxed">
              {feature.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
