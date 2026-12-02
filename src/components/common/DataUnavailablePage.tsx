import React from 'react';
import { Database } from 'lucide-react';

export const DataUnavailablePage: React.FC<{ title: string }> = ({ title }) => (
  <section className="mx-auto max-w-3xl rounded-xl border border-[#DDD8CC] bg-white p-8 text-center shadow-ledger">
    <Database className="mx-auto h-8 w-8 text-[#0E6466]" />
    <h1 className="mt-4 text-2xl font-serif text-[#16213A]">{title}</h1>
    <p className="mx-auto mt-2 max-w-xl text-sm text-[#5A6275]">
      No live data is available for this section yet. Sample records have been removed; this view will populate when the backend supports it.
    </p>
  </section>
);
