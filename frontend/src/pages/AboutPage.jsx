import React, { useEffect, useState } from 'react';
import { Award, MapPin, Briefcase } from 'lucide-react';
import { cmsAPI } from '../api/client';

export default function AboutPage() {
  const [portfolio, setPortfolio] = useState([]);

  useEffect(() => {
    cmsAPI.portfolio().then((d) => setPortfolio(d.portfolio || [])).catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <section className="card-glass p-8 sm:p-10 space-y-4">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
          About Praviz Technologies
        </span>
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
          Vision That Builds the Future.
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Praviz Technologies Campus is designed for Indian college students and freshers who want
          real engineering skills instead of generic theory. This modernized edition replaces the
          single-file legacy prototype with a clean, role-secured React + FastAPI + MongoDB stack.
        </p>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <MapPin className="w-4 h-4 text-amberpvz-500" /> Bhopal, Madhya Pradesh, India
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-amberpvz-500" /> Founders &amp; Mentors
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              name: 'Pranjal Joshi',
              role: 'Co-Founder & Lead Mentor',
              bio: 'Guides product architecture, data analytics tracks, ATS resume strategy, and 1-on-1 career acceleration cohorts.',
            },
            {
              name: 'Syed Zaid Ali',
              role: 'Co-Founder & Technical Director',
              bio: 'Leads engineering systems, DSA/OA placement preparation, full-stack projects, and technical mock interviews.',
            },
          ].map((f) => (
            <div key={f.name} className="card-glass p-6 space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-navy-900 to-cyanpvz-500 text-amberpvz-400 font-extrabold text-lg flex items-center justify-center">
                {f.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">{f.name}</h3>
                <p className="text-xs font-bold text-cyanpvz-600 dark:text-cyanpvz-400">{f.role}</p>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {portfolio.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-cyanpvz-500" /> Featured Builds &amp; Case Studies
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {portfolio.map((item) => (
              <div key={item.id} className="card-glass p-6 space-y-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-900 text-cyanpvz-400">
                  {item.category}
                </span>
                <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.summary}</p>
                <div className="pt-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Impact: {item.impact}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
