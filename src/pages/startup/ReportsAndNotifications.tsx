import React, { useEffect, useState } from 'react';
import { 
  Download, 
  FileText, 
  CheckCircle2, 
  AlertTriangle,
  Printer,
  ChevronRight,
  Bell,
  Mail,
  Sliders,
  Send,
  Check,
  Search,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { downloadCsv } from '../../utils/exportCsv';
import { Modal } from '../../components/common/Modal';
import { EmailCategory } from '../../types';

export const FinancialReports: React.FC = () => {
  const { currency } = useApp();
  const [activeTab, setActiveTab] = useState<'TRIAL_BALANCE' | 'INCOME_STATEMENT' | 'BALANCE_SHEET'>('TRIAL_BALANCE');
  
  // Date & Period Filter State
  const [asOfDate, setAsOfDate] = useState('2026-10-31');
  const [period, setPeriod] = useState<'Month' | 'Quarter' | 'Year to date'>('Year to date');

  // TRIAL BALANCE DATA (A-05)
  const trialBalanceRows = [
    { code: '1010', name: 'Operating bank account', type: 'Asset', debit: '86,420.55', credit: '' },
    { code: '1020', name: 'Mobile money float', type: 'Asset', debit: '3,180.00', credit: '' },
    { code: '1200', name: 'Accounts receivable', type: 'Asset', debit: '4,900.00', credit: '' },
    { code: '1500', name: 'Equipment', type: 'Asset', debit: '38,600.00', credit: '' },
    { code: '1590', name: 'Accumulated depreciation', type: 'Asset (contra)', debit: '', credit: '5,140.00' },
    { code: '2100', name: 'Accounts payable', type: 'Liability', debit: '', credit: '7,215.40' },
    { code: '2200', name: 'Accrued payroll', type: 'Liability', debit: '', credit: '9,800.00' },
    { code: '2400', name: 'Deferred grant income', type: 'Liability', debit: '', credit: '18,500.00' },
    { code: '3100', name: 'Share capital', type: 'Equity', debit: '', credit: '150,000.00' },
    { code: '3200', name: 'Retained earnings', type: 'Equity', debit: '12,300.00', credit: '' },
    { code: '4100', name: 'Subscription revenue', type: 'Revenue', debit: '', credit: '21,600.00' },
    { code: '4200', name: 'Advisory services', type: 'Revenue', debit: '', credit: '6,300.00' },
    { code: '4500', name: 'Grant income', type: 'Revenue', debit: '', credit: '21,500.00' },
    { code: '6010', name: 'R&D Personnel', type: 'Expense', debit: '48,200.00', credit: '' },
    { code: '6020', name: 'Direct Payroll', type: 'Expense', debit: '14,400.00', credit: '' },
    { code: '6100', name: 'Cloud Infrastructure', type: 'Expense', debit: '4,122.85', credit: '' },
    { code: '6200', name: 'Contractors', type: 'Expense', debit: '12,750.00', credit: '' },
    { code: '6300', name: 'Marketing', type: 'Expense', debit: '6,300.00', credit: '' },
    { code: '6400', name: 'Rent & office', type: 'Expense', debit: '3,742.00', credit: '' },
    { code: '6900', name: 'Depreciation', type: 'Expense', debit: '5,140.00', credit: '' },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header Row with Export PDF / CSV (Matching A-05, A-06, A-07) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            {activeTab === 'TRIAL_BALANCE' && 'Trial balance'}
            {activeTab === 'INCOME_STATEMENT' && 'Income statement'}
            {activeTab === 'BALANCE_SHEET' && 'Balance sheet'}
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            Tembo Agritech Ltd · {activeTab === 'INCOME_STATEMENT' ? `1 Jan – 31 Oct 2026 · Accrual basis · ${currency}` : `As of ${asOfDate} · ${currency}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'INCOME_STATEMENT' ? (
            <div className="flex bg-[#F1EEE7] border border-[#DDD8CC] rounded-md p-0.5 text-xs">
              {(['Month', 'Quarter', 'Year to date'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded transition font-medium ${
                    period === p ? 'bg-[#16213A] text-white' : 'text-[#5A6275] hover:text-[#16213A]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#5A6275]">As of</span>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-[#DDD8CC] rounded-md font-mono text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <button 
              onClick={() => window.print()}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] shadow-ledger transition"
            >
              Export PDF
            </button>
            {activeTab === 'TRIAL_BALANCE' && (
              <button 
                onClick={() => downloadCsv(
                  `trial-balance-${asOfDate}.csv`,
                  ['Code', 'Account', 'Type', 'Debit', 'Credit'],
                  trialBalanceRows.map((r) => [r.code, r.name, r.type, r.debit, r.credit])
                )}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] shadow-ledger transition"
              >
                Export CSV
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation (Trial balance | Income statement | Balance sheet) */}
      <div className="flex border-b border-[#DDD8CC] text-xs font-medium space-x-6">
        <button
          onClick={() => setActiveTab('TRIAL_BALANCE')}
          className={`pb-2 transition border-b-2 ${
            activeTab === 'TRIAL_BALANCE'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          Trial balance
        </button>
        <button
          onClick={() => setActiveTab('INCOME_STATEMENT')}
          className={`pb-2 transition border-b-2 ${
            activeTab === 'INCOME_STATEMENT'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          Income statement
        </button>
        <button
          onClick={() => setActiveTab('BALANCE_SHEET')}
          className={`pb-2 transition border-b-2 ${
            activeTab === 'BALANCE_SHEET'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          Balance sheet
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. TRIAL BALANCE TAB (Matching A-05) */}
      {/* ========================================================================= */}
      {activeTab === 'TRIAL_BALANCE' && (
        <div className="space-y-4">
          {/* In Balance Banner */}
          <div className="p-3.5 rounded-lg bg-[#E4F1E8] border border-[#C8E4D1] text-xs text-[#1D5E3A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1D5E3A] shrink-0" />
            <span>
              <strong>In balance.</strong> Total debits equal total credits across all active accounts.
            </span>
          </div>

          {/* Table */}
          <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F1EEE7] border-b border-[#DDD8CC] text-[#5A6275] font-semibold">
                    <th className="py-2.5 px-4 font-mono w-24">Code</th>
                    <th className="py-2.5 px-4">Account</th>
                    <th className="py-2.5 px-4 w-32">Type</th>
                    <th className="py-2.5 px-4 text-right font-mono w-40">Debit</th>
                    <th className="py-2.5 px-4 text-right font-mono w-40">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
                  {trialBalanceRows.map(row => (
                    <tr key={row.code} className="hover:bg-[#FAF9F5] transition">
                      <td className="py-2 px-4 font-mono text-[#5A6275]">{row.code}</td>
                      <td className="py-2 px-4 font-medium">{row.name}</td>
                      <td className="py-2 px-4 text-[#5A6275]">{row.type}</td>
                      <td className="py-2 px-4 text-right font-mono font-medium">{row.debit}</td>
                      <td className="py-2 px-4 text-right font-mono font-medium">{row.credit}</td>
                    </tr>
                  ))}
                  {/* Totals Row */}
                  <tr className="bg-[#FAF9F5] font-bold text-[#16213A] border-t-2 border-[#DDD8CC]">
                    <td className="py-3 px-4" colSpan={3}>Totals</td>
                    <td className="py-3 px-4 text-right font-mono">240,055.40</td>
                    <td className="py-3 px-4 text-right font-mono">240,055.40</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-[#5A6275] leading-relaxed">
            Accounts with a zero balance are hidden; you can show them with a toggle. Each row opens the general ledger for that account. Grant income recognised: $21,500.00 of the $40,000.00 Tranche 1 receipt; $18,500.00 remains deferred.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. INCOME STATEMENT TAB (Matching A-06) */}
      {/* ========================================================================= */}
      {activeTab === 'INCOME_STATEMENT' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F1EEE7] border-b border-[#DDD8CC] text-[#5A6275] font-semibold">
                    <th className="py-2.5 px-4">Line</th>
                    <th className="py-2.5 px-4 text-right font-mono w-36">Oct 2026</th>
                    <th className="py-2.5 px-4 text-right font-mono w-36">Year to date</th>
                    <th className="py-2.5 px-4 text-right font-mono w-44">% of revenue (YTD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
                  {/* Revenue Section */}
                  <tr className="bg-[#FAF9F5] font-bold text-[#16213A]">
                    <td className="py-2 px-4" colSpan={4}>Revenue</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Subscription revenue</td>
                    <td className="py-2 px-4 text-right font-mono">2,950.00</td>
                    <td className="py-2 px-4 text-right font-mono">21,600.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">43.7%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Advisory services</td>
                    <td className="py-2 px-4 text-right font-mono">0.00</td>
                    <td className="py-2 px-4 text-right font-mono">6,300.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">12.8%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Grant income</td>
                    <td className="py-2 px-4 text-right font-mono">0.00</td>
                    <td className="py-2 px-4 text-right font-mono">21,500.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">43.5%</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2.5 px-4">Total revenue</td>
                    <td className="py-2.5 px-4 text-right font-mono">2,950.00</td>
                    <td className="py-2.5 px-4 text-right font-mono">49,400.00</td>
                    <td className="py-2.5 px-4 text-right font-mono">100.0%</td>
                  </tr>

                  {/* Operating Expenses Section */}
                  <tr className="bg-[#FAF9F5] font-bold text-[#16213A]">
                    <td className="py-2 px-4" colSpan={4}>Operating expenses</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">R&D Personnel</td>
                    <td className="py-2 px-4 text-right font-mono">9,600.00</td>
                    <td className="py-2 px-4 text-right font-mono">48,200.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">97.6%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Direct Payroll</td>
                    <td className="py-2 px-4 text-right font-mono">1,440.00</td>
                    <td className="py-2 px-4 text-right font-mono">14,400.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">29.1%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Contractors</td>
                    <td className="py-2 px-4 text-right font-mono">1,230.00</td>
                    <td className="py-2 px-4 text-right font-mono">12,750.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">25.8%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Marketing</td>
                    <td className="py-2 px-4 text-right font-mono">400.00</td>
                    <td className="py-2 px-4 text-right font-mono">6,300.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">12.8%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Depreciation</td>
                    <td className="py-2 px-4 text-right font-mono">520.00</td>
                    <td className="py-2 px-4 text-right font-mono">5,140.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">10.4%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Cloud Infrastructure</td>
                    <td className="py-2 px-4 text-right font-mono">412.18</td>
                    <td className="py-2 px-4 text-right font-mono">4,122.85</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">8.3%</td>
                  </tr>
                  <tr className="hover:bg-[#FAF9F5]">
                    <td className="py-2 px-4 pl-8">Rent & office</td>
                    <td className="py-2 px-4 text-right font-mono">374.20</td>
                    <td className="py-2 px-4 text-right font-mono">3,742.00</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">7.6%</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2.5 px-4">Total operating expenses</td>
                    <td className="py-2.5 px-4 text-right font-mono">13,976.38</td>
                    <td className="py-2.5 px-4 text-right font-mono">94,654.85</td>
                    <td className="py-2.5 px-4 text-right font-mono">191.6%</td>
                  </tr>

                  {/* Net Income (Loss) */}
                  <tr className="bg-[#FAF9F5] font-bold text-[#16213A] border-t-2 border-[#DDD8CC]">
                    <td className="py-3 px-4">Net income (loss)</td>
                    <td className="py-3 px-4 text-right font-mono text-[#16213A]">(11,026.38)</td>
                    <td className="py-3 px-4 text-right font-mono text-[#16213A]">(45,254.85)</td>
                    <td className="py-3 px-4 text-right font-mono text-[#16213A]">(91.6%)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-[#5A6275] leading-relaxed">
            Losses are shown in parentheses with a "loss" label for screen readers, never in red alone. Each line opens the general ledger filtered to that account and period. Grant income follows the deferral in account 2400.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. BALANCE SHEET TAB (Matching A-07) */}
      {/* ========================================================================= */}
      {activeTab === 'BALANCE_SHEET' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            {/* Left Column: Assets */}
            <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden">
              <div className="p-3.5 bg-[#FAF9F5] border-b border-[#DDD8CC] font-bold text-sm text-[#16213A]">
                Assets
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD8CC] text-[#5A6275] font-semibold bg-[#F1EEE7]">
                    <th className="py-2 px-4">Account</th>
                    <th className="py-2 px-4 text-right font-mono">USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
                  <tr className="bg-[#FAF9F5] font-semibold text-[#5A6275]">
                    <td className="py-1.5 px-4" colSpan={2}>Current assets</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Operating bank account</td>
                    <td className="py-2 px-4 text-right font-mono">86,420.55</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Mobile money float</td>
                    <td className="py-2 px-4 text-right font-mono">3,180.00</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Accounts receivable</td>
                    <td className="py-2 px-4 text-right font-mono">4,900.00</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2 px-4">Total current assets</td>
                    <td className="py-2 px-4 text-right font-mono">94,500.55</td>
                  </tr>

                  <tr className="bg-[#FAF9F5] font-semibold text-[#5A6275]">
                    <td className="py-1.5 px-4" colSpan={2}>Non-current assets</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Equipment</td>
                    <td className="py-2 px-4 text-right font-mono">38,600.00</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Less accumulated depreciation</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">(5,140.00)</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2 px-4">Total non-current assets</td>
                    <td className="py-2 px-4 text-right font-mono">33,460.00</td>
                  </tr>

                  <tr className="bg-[#F1EEE7] font-bold text-sm text-[#16213A] border-t-2 border-[#DDD8CC]">
                    <td className="py-3 px-4">Total assets</td>
                    <td className="py-3 px-4 text-right font-mono">127,960.55</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right Column: Liabilities & Equity */}
            <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden">
              <div className="p-3.5 bg-[#FAF9F5] border-b border-[#DDD8CC] font-bold text-sm text-[#16213A]">
                Liabilities & equity
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD8CC] text-[#5A6275] font-semibold bg-[#F1EEE7]">
                    <th className="py-2 px-4">Account</th>
                    <th className="py-2 px-4 text-right font-mono">USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
                  <tr className="bg-[#FAF9F5] font-semibold text-[#5A6275]">
                    <td className="py-1.5 px-4" colSpan={2}>Current liabilities</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Accounts payable</td>
                    <td className="py-2 px-4 text-right font-mono">7,215.40</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Accrued payroll</td>
                    <td className="py-2 px-4 text-right font-mono">9,800.00</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Deferred grant income</td>
                    <td className="py-2 px-4 text-right font-mono">18,500.00</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2 px-4">Total liabilities</td>
                    <td className="py-2 px-4 text-right font-mono">35,515.40</td>
                  </tr>

                  <tr className="bg-[#FAF9F5] font-semibold text-[#5A6275]">
                    <td className="py-1.5 px-4" colSpan={2}>Equity</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Share capital</td>
                    <td className="py-2 px-4 text-right font-mono">150,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Retained earnings (prior years)</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">(12,300.00)</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-4 pl-8">Current-year net loss</td>
                    <td className="py-2 px-4 text-right font-mono text-[#5A6275]">(45,254.85)</td>
                  </tr>
                  <tr className="font-bold border-t border-[#DDD8CC]">
                    <td className="py-2 px-4">Total equity</td>
                    <td className="py-2 px-4 text-right font-mono">92,445.15</td>
                  </tr>

                  <tr className="bg-[#F1EEE7] font-bold text-sm text-[#16213A] border-t-2 border-[#DDD8CC]">
                    <td className="py-3 px-4">Total liabilities & equity</td>
                    <td className="py-3 px-4 text-right font-mono">127,960.55</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Balanced Validation Banner */}
          <div className="p-3.5 rounded-lg bg-[#E4F1E8] border border-[#C8E4D1] text-xs text-[#1D5E3A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1D5E3A] shrink-0" />
            <span>
              <strong>Balanced:</strong> assets $127,960.55 = liabilities + equity $127,960.55.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const {
    currentUser,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    sentEmails,
    sendEmail,
    retryEmail,
    emailPreferences,
    updateEmailPreferences,
    emailServerStatus,
    refreshEmailServerStatus,
    teamMembers,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const emailIdParam = searchParams.get('emailId');

  const [activeTab, setActiveTab] = useState<'NOTIFICATIONS' | 'EMAILS' | 'PREFERENCES'>(
    tabParam === 'emails' ? 'EMAILS' : tabParam === 'preferences' ? 'PREFERENCES' : 'NOTIFICATIONS'
  );
  const [notifFilter, setNotifFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [emailSearch, setEmailSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | EmailCategory>('ALL');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(emailIdParam || sentEmails[0]?.id || null);

  // Compose email modal
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState(teamMembers[0]?.email || '');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Local preferences state + saved toast
  const [prefsDraft, setPrefsDraft] = useState(emailPreferences);
  const [testRecipientEmail, setTestRecipientEmail] = useState(emailServerStatus.gmailUser || '');
  const [toast, setToast] = useState<{ text: string; kind: 'success' | 'warning' } | null>(null);

  // Connect Gmail SMTP modal
  const [isGmailSetupOpen, setIsGmailSetupOpen] = useState(false);
  const [gmailUserInput, setGmailUserInput] = useState(emailServerStatus.gmailUser || '');
  const [gmailAppPassInput, setGmailAppPassInput] = useState('');
  const [gmailCatchAllInput, setGmailCatchAllInput] = useState(emailServerStatus.catchAllTo || '');
  const [gmailSetupError, setGmailSetupError] = useState<string | null>(null);
  const [gmailSetupSaving, setGmailSetupSaving] = useState(false);

  useEffect(() => {
    if (tabParam === 'emails') setActiveTab('EMAILS');
    else if (tabParam === 'preferences') setActiveTab('PREFERENCES');
    if (emailIdParam) {
      setActiveTab('EMAILS');
      setSelectedEmailId(emailIdParam);
    }
  }, [tabParam, emailIdParam]);

  useEffect(() => {
    setPrefsDraft(emailPreferences);
  }, [emailPreferences]);

  const showToast = (text: string, kind: 'success' | 'warning' = 'success') => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSaveGmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setGmailSetupError(null);
    setGmailSetupSaving(true);
    try {
      const res = await fetch('/api/email/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gmailUser: gmailUserInput.trim(),
          gmailAppPassword: gmailAppPassInput.trim(),
          catchAllTo: gmailCatchAllInput.trim() || gmailUserInput.trim(),
        }),
      });
      const data = await res.json();
      if (!data?.ok) {
        setGmailSetupError(data?.reason || 'Failed to verify Gmail credentials.');
        return;
      }
      await refreshEmailServerStatus();
      setTestRecipientEmail(gmailUserInput.trim());
      setGmailAppPassInput('');
      setIsGmailSetupOpen(false);
      showToast(`Connected Gmail SMTP (${data.gmailUser}). Click "Send via Gmail" on any message or send a new email.`, 'success');
    } catch {
      setGmailSetupError('Could not reach local email server on /api/email/config. Make sure npm run dev is running.');
    } finally {
      setGmailSetupSaving(false);
    }
  };

  const switchTab = (tab: 'NOTIFICATIONS' | 'EMAILS' | 'PREFERENCES') => {
    setActiveTab(tab);
    const param = tab === 'EMAILS' ? 'emails' : tab === 'PREFERENCES' ? 'preferences' : 'notifications';
    setSearchParams({ tab: param });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleNotifications = notifications.filter((n) => (notifFilter === 'UNREAD' ? !n.read : true));

  const filteredEmails = sentEmails.filter((em) => {
    if (categoryFilter !== 'ALL' && em.category !== categoryFilter) return false;
    if (emailSearch.trim()) {
      const q = emailSearch.toLowerCase();
      return (
        em.to.toLowerCase().includes(q) ||
        (em.toName || '').toLowerCase().includes(q) ||
        em.subject.toLowerCase().includes(q) ||
        em.body.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeEmail =
    filteredEmails.find((e) => e.id === selectedEmailId) ||
    sentEmails.find((e) => e.id === selectedEmailId) ||
    filteredEmails[0] ||
    null;

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) return;
    const matchedStaff = teamMembers.find((m) => m.email.toLowerCase() === composeTo.trim().toLowerCase());
    const created = sendEmail({
      to: composeTo.trim(),
      toName: matchedStaff?.name,
      from: currentUser.email,
      subject: composeSubject.trim(),
      body: composeBody.trim(),
      category: 'SYSTEM',
    });
    setIsComposeOpen(false);
    setComposeSubject('');
    setComposeBody('');
    setSelectedEmailId(created.id);
    switchTab('EMAILS');
    showToast(`Email sent to ${created.to}.`);
  };

  const handleSavePrefs = () => {
    updateEmailPreferences(prefsDraft);
    showToast('Email notification preferences saved.');
  };

  const handleSendTestDigest = () => {
    const targetEmail = testRecipientEmail.trim() || emailServerStatus.gmailUser || currentUser.email;
    const email = sendEmail({
      to: targetEmail,
      toName: currentUser.name,
      subject: 'Grant Ledger · Test Notification & SLA Digest',
      body: `Hello ${currentUser.name},\n\nThis is a test email verifying your delivery settings for ${currentUser.organizationName}.\n\nActive preferences:\n• Tranche updates: ${prefsDraft.trancheUpdates ? 'Enabled' : 'Muted'}\n• SLA escalations: ${prefsDraft.slaEscalations ? 'Enabled' : 'Muted'}\n• Missing evidence reminders: ${prefsDraft.evidenceReminders ? 'Enabled' : 'Muted'}\n• Milestone deadlines: ${prefsDraft.milestoneDeadlines ? 'Enabled' : 'Muted'}`,
      category: 'SYSTEM',
      actionLink: '/startup/dashboard',
      actionLabel: 'Return to Workspace',
    });
    setSelectedEmailId(email.id);
    switchTab('EMAILS');
    showToast(`Test email dispatched to ${targetEmail}.`);
  };

  const openInGmailUrl = (em: { to: string; deliveredTo?: string; subject: string; body: string }) => {
    const to = encodeURIComponent(em.deliveredTo || em.to);
    const su = encodeURIComponent(em.subject);
    const body = encodeURIComponent(em.body);
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}&body=${body}`;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            Notifications & email center
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            Audited alerts, transactional email outbox, staff dispatches, and delivery preferences.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsComposeOpen(true)}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#0E6466] text-white hover:bg-[#0B4F51] shadow-ledger transition inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Compose staff email</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
            toast.kind === 'warning'
              ? 'bg-[#FBF0D9] border-[#F4DCAC] text-[#7A4A00]'
              : 'bg-[#E4F1E8] border-[#C8E4D1] text-[#1D5E3A]'
          }`}
        >
          {toast.kind === 'warning' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[#DDD8CC] text-xs font-medium space-x-6">
        <button
          type="button"
          onClick={() => switchTab('NOTIFICATIONS')}
          className={`pb-2.5 transition border-b-2 inline-flex items-center gap-1.5 ${
            activeTab === 'NOTIFICATIONS'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Notifications</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#9B1C1C] text-white text-[10px] font-mono">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => switchTab('EMAILS')}
          className={`pb-2.5 transition border-b-2 inline-flex items-center gap-1.5 ${
            activeTab === 'EMAILS'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email Outbox</span>
          <span className="px-1.5 py-0.5 rounded-full bg-[#ECEAE4] text-[#4A5266] text-[10px] font-mono">
            {sentEmails.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('PREFERENCES')}
          className={`pb-2.5 transition border-b-2 inline-flex items-center gap-1.5 ${
            activeTab === 'PREFERENCES'
              ? 'border-[#0E6466] text-[#0E6466] font-bold'
              : 'border-transparent text-[#5A6275] hover:text-[#16213A]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Email Preferences</span>
        </button>
      </div>

      {/* TAB 1: NOTIFICATIONS */}
      {activeTab === 'NOTIFICATIONS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <div className="flex bg-[#F1EEE7] border border-[#DDD8CC] rounded-md p-0.5">
              <button
                type="button"
                onClick={() => setNotifFilter('ALL')}
                className={`px-3 py-1 rounded font-medium transition ${
                  notifFilter === 'ALL' ? 'bg-[#16213A] text-white' : 'text-[#5A6275] hover:text-[#16213A]'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setNotifFilter('UNREAD')}
                className={`px-3 py-1 rounded font-medium transition ${
                  notifFilter === 'UNREAD' ? 'bg-[#16213A] text-white' : 'text-[#5A6275] hover:text-[#16213A]'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsAsRead();
                  showToast('All notifications marked as read.');
                }}
                className="px-3 py-1.5 rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] font-medium inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-[#0E6466]" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {visibleNotifications.length === 0 ? (
              <div className="p-8 rounded-lg bg-white border border-[#DDD8CC] text-center text-xs text-[#5A6275]">
                You are all caught up — no unread notifications.
              </div>
            ) : (
              visibleNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-lg border shadow-ledger flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition ${
                    n.read ? 'bg-white border-[#DDD8CC]' : 'bg-[#FAF8F2] border-[#0E6466]/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-[#0E6466] shrink-0" />}
                      <span className="font-semibold text-[#16213A]">{n.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#F1EEE7] text-[#5A6275] border border-[#DDD8CC]">
                        {n.type}
                      </span>
                    </div>
                    <p className="text-[#5A6275]">{n.message}</p>
                    <span className="text-[10px] text-[#8C8573] block font-mono">{n.timestamp}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationAsRead(n.id)}
                        className="px-2.5 py-1 rounded border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#5A6275] text-[11px] font-medium"
                      >
                        Mark read
                      </button>
                    )}
                    {n.actionUrl && (
                      <Link
                        to={n.actionUrl}
                        onClick={() => markNotificationAsRead(n.id)}
                        className="px-2.5 py-1 rounded bg-[#0E6466] text-white hover:bg-[#0B4F51] text-[11px] font-medium inline-flex items-center gap-1"
                      >
                        <span>Open</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EMAIL OUTBOX */}
      {activeTab === 'EMAILS' && (
        <div className="space-y-4">
          {/* Gmail SMTP Status Banner */}
          <div
            className={`p-3.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              emailServerStatus.configured
                ? 'bg-[#E4F1E8] border-[#C8E4D1] text-[#1D5E3A]'
                : 'bg-[#FBF0D9] border-[#F4DCAC] text-[#7A4A00]'
            }`}
          >
            <div>
              {emailServerStatus.provider === 'RESEND' ? (
                <>
                  <strong className="font-semibold">Resend connected ({emailServerStatus.gmailUser}).</strong>{' '}
                  New emails are sent automatically through Resend
                  {emailServerStatus.catchAllTo
                    ? <> (sample <code>.example</code> recipients route to <span className="font-mono">{emailServerStatus.catchAllTo}</span>)</>
                    : <>. Set <code>RESEND_CATCHALL_TO</code> to route sample <code>.example</code> recipients</>} .
                </>
              ) : emailServerStatus.configured ? (
                <>
                  <strong className="font-semibold">Gmail SMTP connected ({emailServerStatus.gmailUser}).</strong>{' '}
                  New emails are sent to Gmail automatically (and <code>.example</code> demo recipients route to{' '}
                  <span className="font-mono">{emailServerStatus.catchAllTo || emailServerStatus.gmailUser}</span>).
                </>
              ) : (
                <>
                  <strong className="font-semibold">Local Outbox Mode (Gmail SMTP not configured yet).</strong>{' '}
                  To receive emails directly in Gmail, copy <code>.env.example</code> to <code>.env</code> with your{' '}
                  <code>GMAIL_USER</code> and Google <strong>App Password</strong> (<code>GMAIL_APP_PASSWORD</code>), or use{' '}
                  <strong>Open in Gmail</strong> on any message below.
                </>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGmailSetupError(null);
                  setGmailUserInput(emailServerStatus.gmailUser || '');
                  setGmailCatchAllInput(emailServerStatus.catchAllTo || '');
                  setIsGmailSetupOpen(true);
                }}
                className="px-3 py-1 rounded bg-[#0E6466] hover:bg-[#0B4F51] text-white text-[11px] font-medium inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" />
                <span>{emailServerStatus.configured ? 'Update Gmail' : 'Connect Gmail'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void refreshEmailServerStatus().then((s) => {
                    if (s.configured) {
                      showToast(`Gmail SMTP connected as ${s.gmailUser}.`, 'success');
                    } else {
                      showToast('Gmail SMTP not configured yet — click "Connect Gmail" to enter your Gmail App Password.', 'warning');
                    }
                  });
                }}
                className="px-2.5 py-1 rounded border border-current/25 bg-white/80 hover:bg-white text-[11px] font-medium inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Check Gmail status</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 bg-white border border-[#DDD8CC] rounded-lg p-3 shadow-ledger text-xs">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#5A6275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                placeholder="Search sent emails by recipient, subject or content..."
                className="w-full pl-8 pr-3 py-1.5 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="px-3 py-1.5 border border-[#DDD8CC] rounded-md text-[#16213A] bg-white focus:outline-none focus:border-[#0E6466]"
            >
              <option value="ALL">All email types</option>
              <option value="INVITATION">Team & tenant invitations</option>
              <option value="PASSWORD_RESET">Password resets</option>
              <option value="SLA_ALERT">SLA escalations</option>
              <option value="REMINDER">Reminders</option>
              <option value="QUESTION">Clarification questions</option>
              <option value="SUBMISSION">Submissions</option>
              <option value="DISBURSEMENT">Disbursements</option>
              <option value="SYSTEM">Staff & system</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Email List */}
            <div className="lg:col-span-5 bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden divide-y divide-[#DDD8CC]">
              {filteredEmails.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#5A6275]">No matching emails in outbox.</div>
              ) : (
                filteredEmails.map((em) => {
                  const isSelected = activeEmail?.id === em.id;
                  return (
                    <button
                      type="button"
                      key={em.id}
                      onClick={() => setSelectedEmailId(em.id)}
                      className={`w-full text-left p-3.5 transition block ${
                        isSelected ? 'bg-[#E8F3F1]/60 border-l-2 border-l-[#0E6466]' : 'hover:bg-[#FAF9F5]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-mono font-semibold text-[#16213A] truncate">
                          To: {em.toName ? `${em.toName} <${em.to}>` : em.to}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0 ${
                            em.deliveryMode === 'RESEND' || em.deliveryMode === 'GMAIL_SMTP'
                              ? 'bg-[#E4F1E8] text-[#1D5E3A]'
                              : em.deliveryMode === 'FAILED'
                              ? 'bg-[#FBE6E4] text-[#9B1C1C]'
                              : 'bg-[#F1EEE7] text-[#5A6275]'
                          }`}
                        >
                          {em.deliveryMode === 'RESEND'
                            ? 'RESEND SENT'
                            : em.deliveryMode === 'GMAIL_SMTP'
                            ? 'GMAIL SENT'
                            : em.deliveryMode === 'FAILED'
                            ? 'SMTP ERROR'
                            : em.status === 'QUEUED'
                            ? 'SENDING...'
                            : 'OUTBOX ONLY'}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#16213A] truncate">{em.subject}</div>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-[#5A6275] font-mono">
                        <span>{em.category}</span>
                        <span>{em.sentAt}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Email Preview Pane */}
            <div className="lg:col-span-7 bg-white border border-[#DDD8CC] rounded-lg shadow-ledger p-6 text-xs">
              {activeEmail ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[#DDD8CC] pb-4">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded bg-[#F1EEE7] border border-[#DDD8CC] text-[10px] font-mono text-[#5A6275] mb-2">
                        {activeEmail.category} · {activeEmail.status}
                      </span>
                      <h3 className="text-base font-serif font-semibold text-[#16213A]">
                        {activeEmail.subject}
                      </h3>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-[#5A6275]">
                        {activeEmail.sentAt}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {activeEmail.deliveryMode !== 'RESEND' && activeEmail.deliveryMode !== 'GMAIL_SMTP' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!emailServerStatus.configured) {
                                setGmailSetupError(null);
                                setIsGmailSetupOpen(true);
                                return;
                              }
                              void retryEmail(activeEmail.id).then(() => {
                                showToast(`Dispatched "${activeEmail.subject}" via Gmail SMTP.`);
                              });
                            }}
                            className="px-2.5 py-1 rounded bg-[#0E6466] hover:bg-[#0B4F51] text-white text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>{emailServerStatus.provider === 'RESEND' ? 'Send via Resend' : 'Send via Gmail'}</span>
                          </button>
                        )}
                        <a
                          href={openInGmailUrl(activeEmail)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded bg-white border border-[#DDD8CC] hover:bg-[#F1EEE7] text-[#16213A] text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3 text-[#C0392B]" />
                          <span>Open in Gmail</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#FAF9F5] border border-[#DDD8CC] rounded-md p-3 space-y-1 text-[11px] font-mono">
                    <div>
                      <span className="text-[#5A6275]">From: </span>
                      <span className="text-[#16213A]">{activeEmail.from}</span>
                    </div>
                    <div>
                      <span className="text-[#5A6275]">To: </span>
                      <span className="text-[#16213A]">
                        {activeEmail.toName ? `${activeEmail.toName} <${activeEmail.to}>` : activeEmail.to}
                      </span>
                    </div>
                    {activeEmail.deliveryDetail && (
                      <div>
                        <span className="text-[#5A6275]">Delivery: </span>
                        <span className="text-[#16213A]">{activeEmail.deliveryDetail}</span>
                      </div>
                    )}
                  </div>

                  <div className="whitespace-pre-wrap text-xs text-[#16213A] leading-relaxed bg-white py-2">
                    {activeEmail.body}
                  </div>

                  <div className="pt-3 border-t border-[#DDD8CC] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={openInGmailUrl(activeEmail)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-white border border-[#DDD8CC] hover:bg-[#F1EEE7] text-[#16213A] font-medium rounded-md inline-flex items-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#C0392B]" />
                        <span>Open in Gmail</span>
                        <ExternalLink className="w-3 h-3 text-[#5A6275]" />
                      </a>
                      {activeEmail.actionLink && (
                        <button
                          type="button"
                          onClick={() => navigate(activeEmail.actionLink!)}
                          className="px-4 py-2 bg-[#0E6466] hover:bg-[#0B4F51] text-white font-medium rounded-md inline-flex items-center gap-1.5"
                        >
                          <span>{activeEmail.actionLabel || 'Open link'}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {activeEmail.actionLink && (
                      <span className="text-[10px] font-mono text-[#8C8573] truncate max-w-xs">
                        {activeEmail.actionLink}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-[#5A6275]">
                  Select an email from the outbox to inspect its full contents.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EMAIL PREFERENCES */}
      {activeTab === 'PREFERENCES' && (
        <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger p-6 space-y-5 text-xs max-w-3xl">
          <div>
            <h2 className="text-base font-serif font-semibold text-[#16213A]">
              Email alert preferences for {currentUser.name} ({currentUser.email})
            </h2>
            <p className="text-[#5A6275] mt-1">
              Control which automated emails are delivered to your inbox. Mandatory security and SLA escalations always deliver.
            </p>
          </div>

          <div className="divide-y divide-[#DDD8CC]">
            {[
              {
                key: 'trancheUpdates' as const,
                title: 'Tranche submissions & disbursement receipts',
                desc: 'Receive email confirmations when packages are submitted, reviewed, or wires are reconciled.',
              },
              {
                key: 'slaEscalations' as const,
                title: 'SLA reminders & overdue escalations',
                desc: 'Notify reviewers and program managers ahead of SLA thresholds and overdue reviews.',
              },
              {
                key: 'evidenceReminders' as const,
                title: 'Readiness & missing receipt alerts',
                desc: 'Alert finance leads when tagged expenses lack verified supporting evidence.',
              },
              {
                key: 'milestoneDeadlines' as const,
                title: 'Milestone deliverable deadlines',
                desc: 'Send reminder emails to deliverable owners before milestone due dates.',
              },
              {
                key: 'inviteNotifications' as const,
                title: 'Workspace staff & auditor invitations',
                desc: 'Copy admins when new staff members are invited or accept workspace roles.',
              },
              {
                key: 'weeklyDigest' as const,
                title: 'Weekly burn, runway & grant summary digest',
                desc: 'Every Monday morning summary of cash runway and pending tranche tasks.',
              },
            ].map((item) => (
              <label key={item.key} className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
                <div>
                  <span className="font-semibold text-[#16213A] block">{item.title}</span>
                  <span className="text-[#5A6275] text-[11px]">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={prefsDraft[item.key]}
                  onChange={(e) => setPrefsDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  className="mt-1 w-4 h-4 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-0 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="pt-4 space-y-3 border-t border-[#DDD8CC]">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="email"
                value={testRecipientEmail}
                onChange={(e) => setTestRecipientEmail(e.target.value)}
                placeholder="Enter your real Gmail address (e.g. you@gmail.com)"
                className="flex-1 px-3 py-2 border border-[#DDD8CC] rounded-md text-xs font-mono text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
              <button
                type="button"
                onClick={handleSendTestDigest}
                className="px-3.5 py-2 rounded-md border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#16213A] font-medium inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Mail className="w-3.5 h-3.5 text-[#0E6466]" />
                <span>Send test email</span>
              </button>
              <button
                type="button"
                onClick={handleSavePrefs}
                className="px-4 py-2 rounded-md bg-[#0E6466] hover:bg-[#0B4F51] text-white font-medium shrink-0"
              >
                Save preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compose Staff Email Modal */}
      <Modal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        title="Compose email to staff"
        description="Select a workspace team member or enter any email address."
      >
        <form onSubmit={handleComposeSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Quick-pick Staff Member</label>
            <select
              value={teamMembers.some((m) => m.email === composeTo) ? composeTo : ''}
              onChange={(e) => {
                if (e.target.value) setComposeTo(e.target.value);
              }}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] bg-white focus:outline-none focus:border-[#0E6466]"
            >
              <option value="">-- Custom recipient below --</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={m.email}>
                  {m.name} ({m.roleLabel} · {m.workspace}) — {m.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#16213A] mb-1">Recipient Email *</label>
            <input
              type="email"
              required
              value={composeTo}
              onChange={(e) => setComposeTo(e.target.value)}
              placeholder="colleague@organization.example"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#16213A] mb-1">Subject *</label>
            <input
              type="text"
              required
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
              placeholder="e.g. Action needed on Tranche 2 readiness"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#16213A] mb-1">Message *</label>
            <textarea
              rows={5}
              required
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Write your email..."
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsComposeOpen(false)}
              className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#0E6466] text-white rounded-md hover:bg-[#0B4F51] inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Email</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Connect Gmail SMTP Modal */}
      <Modal
        isOpen={isGmailSetupOpen}
        onClose={() => setIsGmailSetupOpen(false)}
        title="Connect Gmail SMTP"
        description="Verify your Gmail + Google App Password and save locally to .env."
      >
        <form onSubmit={handleSaveGmailConfig} className="space-y-4 text-xs">
          <div className="p-3 rounded-md bg-[#FAF9F5] border border-[#DDD8CC] text-[#5A6275] space-y-1 leading-relaxed">
            <div className="font-semibold text-[#16213A]">How to get a Google App Password:</div>
            <ol className="list-decimal pl-4 space-y-0.5">
              <li>Enable <strong>2-Step Verification</strong> on your Google account.</li>
              <li>
                Open{' '}
                <a
                  href="https://myaccount.google.com/apppasswords"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0E6466] font-semibold hover:underline"
                >
                  myaccount.google.com/apppasswords
                </a>{' '}
                and create an App Password (16 characters).
              </li>
              <li>Paste your Gmail and that 16-character App Password below.</li>
            </ol>
          </div>

          {gmailSetupError && (
            <div className="p-3 rounded-md bg-[#FBE6E4] border border-[#F7C6C2] text-[#9B1C1C] text-xs">
              {gmailSetupError}
            </div>
          )}

          <div>
            <label className="block font-medium text-[#16213A] mb-1">Your Gmail Address *</label>
            <input
              type="email"
              required
              value={gmailUserInput}
              onChange={(e) => setGmailUserInput(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#16213A] mb-1">Google App Password (16 chars) *</label>
            <input
              type="password"
              required
              value={gmailAppPassInput}
              onChange={(e) => setGmailAppPassInput(e.target.value)}
              placeholder="xxxx xxxx xxxx xxxx"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#16213A] mb-1">
              Catch-all Gmail for sample <code>.example</code> recipients (optional)
            </label>
            <input
              type="email"
              value={gmailCatchAllInput}
              onChange={(e) => setGmailCatchAllInput(e.target.value)}
              placeholder="Defaults to your Gmail above"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsGmailSetupOpen(false)}
              className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={gmailSetupSaving}
              className="px-3.5 py-1.5 bg-[#0E6466] text-white rounded-md hover:bg-[#0B4F51] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{gmailSetupSaving ? 'Verifying with Gmail...' : 'Verify & Connect Gmail'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
