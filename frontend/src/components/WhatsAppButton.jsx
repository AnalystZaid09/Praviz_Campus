import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { cmsAPI } from '../api/client';

export default function WhatsAppButton() {
  const [phone, setPhone] = useState('');

  useEffect(() => {
    cmsAPI
      .branding()
      .then((d) => {
        const raw = String(d.branding?.whatsapp_number || '').replace(/\D/g, '');
        if (raw.length >= 10) setPhone(raw);
      })
      .catch(() => {});
  }, []);

  const message = encodeURIComponent(
    'Hi Praviz Technologies Campus! I would like details about your upcoming live online batches (Python, C, C++, Data Analytics, Data Science, ML/DL/NLP/CV, GenAI & Agentic AI).'
  );

  // If admin hasn't saved a WhatsApp number yet, open a share-ready prompt so button still works gracefully
  const href = phone
    ? `https://wa.me/${phone}?text=${message}`
    : `https://wa.me/?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Ask about live batches on WhatsApp"
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl border border-emerald-300/40 text-xs font-extrabold transition hover:scale-105"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  );
}
