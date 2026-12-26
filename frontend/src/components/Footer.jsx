import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300 border-t border-white/10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid md:grid-cols-4 gap-8 text-xs">
        <div className="md:col-span-2 space-y-3">
          <BrandLogo />
          <p className="text-slate-400 leading-relaxed max-w-md">
            Structured full-stack placement platform built with React, FastAPI &amp; MongoDB.
            Helping Indian college students become job-ready with real-world projects, live
            mentorship, and verified career tools.
          </p>
          <p className="text-slate-400">
            <strong className="text-white">Founders:</strong> Pranjal Joshi &amp; Syed Zaid Ali ·
            Bhopal, Madhya Pradesh, India
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="font-extrabold text-white uppercase tracking-wider text-[11px]">
            Platform
          </h4>
          <ul className="space-y-1.5">
            <li><Link to="/campus/classes" className="hover:text-cyanpvz-400">Live Online Classes (Zoom / Meet)</Link></li>
            <li><Link to="/campus/store" className="hover:text-cyanpvz-400">Courses &amp; Bundles</Link></li>
            <li><Link to="/campus/resources" className="hover:text-cyanpvz-400">Free Cheat Sheets &amp; Roadmaps</Link></li>
            <li><Link to="/campus/tools" className="hover:text-cyanpvz-400">ATS Checker, SQL &amp; Scam Shield</Link></li>
            <li><Link to="/campus/portal" className="hover:text-cyanpvz-400">Student Portal &amp; Certificates</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="font-extrabold text-white uppercase tracking-wider text-[11px]">
            Quick Codes
          </h4>
          <ul className="space-y-1.5 text-slate-400">
            <li><code className="text-amberpvz-400 font-mono">PRAVIZ20</code> — 20% OFF Launch</li>
            <li><code className="text-amberpvz-400 font-mono">STUDENT50</code> — ₹250 OFF ₹999+</li>
            <li><code className="text-amberpvz-400 font-mono">FREEWEB</code> — Free Sunday Webinar</li>
            <li><code className="text-cyanpvz-400 font-mono">XP30</code> — 30% OFF at 150 XP</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-[11px] text-slate-400">
        © {new Date().getFullYear()} Praviz Technologies · Founders: Pranjal Joshi &amp; Syed Zaid Ali
      </div>
    </footer>
  );
}
