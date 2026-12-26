import React, { useState } from 'react';

export default function BrandLogo({ compact = false }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="flex items-center gap-2.5 select-none">
      {!imgFailed ? (
        <img
          src="/assets/praviz_logo.png"
          alt="Praviz Technologies"
          onError={() => setImgFailed(true)}
          className="h-9 w-auto rounded-lg object-contain bg-white/95 p-0.5"
        />
      ) : (
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-navy-900 via-navy-800 to-cyanpvz-500 border border-cyanpvz-400/40 flex items-center justify-center shadow-sm">
          <span className="font-extrabold text-xs tracking-tight text-white">
            P<span className="text-amberpvz-400">V</span>Z
          </span>
        </div>
      )}
      {!compact && (
        <div className="leading-tight">
          <div className="font-extrabold text-sm tracking-tight text-white">
            PRAVIZ <span className="text-cyanpvz-400">CAMPUS</span>
          </div>
          <div className="text-[10px] text-amberpvz-400 font-semibold tracking-wide">
            Vision That Builds the Future
          </div>
        </div>
      )}
    </div>
  );
}
