import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { downloadCsv } from '../../utils/exportCsv';

interface LedgerRow {
  date: string;
  entry: string;
  desc: string;
  debitNum?: number;
  creditNum?: number;
  balanceNum: number;
  grantAlloc?: string;
  evidence?: string;
  isReconciledTag?: boolean;
}

export const GeneralLedgerPage: React.FC = () => {
  const { currency, formatMoney } = useApp();
  const [selectedAccount, setSelectedAccount] = useState('1500 Equipment');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-10-31');
  const [grantTagFilter, setGrantTagFilter] = useState('Any');
  const [exportSuccess, setExportSuccess] = useState(false);

  const rows: LedgerRow[] = [
    { date: '01 Jan', entry: '', desc: 'Opening balance', balanceNum: 12000 },
    { date: '14 Mar', entry: 'JE-0094', desc: 'Weather stations ×3', debitNum: 8400, balanceNum: 20400, grantAlloc: 'T1 · reconciled', evidence: '2 files', isReconciledTag: true },
    { date: '02 May', entry: 'JE-0151', desc: 'Laptops ×2', debitNum: 2600, balanceNum: 23000, grantAlloc: 'Not tagged', evidence: '1 file' },
    { date: '19 Aug', entry: 'JE-0233', desc: 'Field sensor kits ×12', debitNum: 6240, balanceNum: 29240, grantAlloc: 'T2 · Equipment', evidence: '2 files' },
    { date: '11 Sep', entry: 'JE-0270', desc: 'Gateway routers ×4', debitNum: 3520, balanceNum: 32760, grantAlloc: 'T2 · Equipment', evidence: 'Missing' },
    { date: '28 Oct', entry: 'JE-0318', desc: 'Soil probes batch #4', debitNum: 4120, balanceNum: 36880, grantAlloc: 'T2 · Equipment', evidence: '1 file' },
    { date: '30 Oct', entry: 'JE-0321', desc: 'Field tablets ×2', debitNum: 1720, balanceNum: 38600, grantAlloc: 'Not tagged', evidence: 'Missing' },
  ];

  const filteredRows = rows.filter((r) => {
    if (grantTagFilter === 'Any') return true;
    if (grantTagFilter === 'T1') return r.grantAlloc?.startsWith('T1');
    if (grantTagFilter === 'T2') return r.grantAlloc?.startsWith('T2');
    if (grantTagFilter === 'Not tagged') return r.grantAlloc === 'Not tagged';
    return true;
  });

  const handleExport = () => {
    downloadCsv(
      `general-ledger-${selectedAccount.replace(/\s+/g, '-').toLowerCase()}-${currency.toLowerCase()}.csv`,
      ['Date', 'Entry', 'Description', `Debit (${currency})`, `Credit (${currency})`, `Balance (${currency})`, 'Grant Allocation', 'Evidence'],
      filteredRows.map((r) => [
        r.date,
        r.entry || '—',
        r.desc,
        r.debitNum ? formatMoney(r.debitNum) : '',
        r.creditNum ? formatMoney(r.creditNum) : '',
        formatMoney(r.balanceNum),
        r.grantAlloc || '—',
        r.evidence || '—',
      ])
    );
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            General ledger · {selectedAccount}
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            1 Jan – 31 Oct 2026 · Normal balance: debit · Functional currency {currency}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExport}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] transition shadow-ledger"
          >
            Export CSV
          </button>
          <Link
            to="/startup/journal"
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0E6466] hover:bg-[#0A4F51] text-white transition shadow-sm"
          >
            New journal entry
          </Link>
        </div>
      </div>

      {exportSuccess && (
        <div className="p-3 rounded-lg bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>General Ledger CSV exported ({currency}).</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-[#16213A] font-medium mb-1">Account</label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
          >
            <option>1500 Equipment</option>
            <option>1010 Operating bank account</option>
            <option>6010 R&D Personnel</option>
            <option>6100 Cloud Infrastructure</option>
          </select>
        </div>

        <div>
          <label className="block text-[#16213A] font-medium mb-1">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
          />
        </div>

        <div>
          <label className="block text-[#16213A] font-medium mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] font-mono focus:outline-none focus:border-[#0E6466]"
          />
        </div>

        <div>
          <label className="block text-[#16213A] font-medium mb-1">Grant tag</label>
          <select
            value={grantTagFilter}
            onChange={(e) => setGrantTagFilter(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
          >
            <option value="Any">Any</option>
            <option value="T1">Tranche 1</option>
            <option value="T2">Tranche 2</option>
            <option value="Not tagged">Not tagged</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-white border border-[#DDD8CC] shadow-ledger">
          <span className="text-xs text-[#5A6275] block">Opening balance</span>
          <span className="text-2xl font-serif text-[#16213A] mt-1 block">{formatMoney(12000)}</span>
        </div>

        <div className="p-4 rounded-lg bg-white border border-[#DDD8CC] shadow-ledger">
          <span className="text-xs text-[#5A6275] block">Debits</span>
          <span className="text-2xl font-serif text-[#16213A] mt-1 block">{formatMoney(26600)}</span>
        </div>

        <div className="p-4 rounded-lg bg-white border border-[#DDD8CC] shadow-ledger">
          <span className="text-xs text-[#5A6275] block">Credits</span>
          <span className="text-2xl font-serif text-[#16213A] mt-1 block">{formatMoney(0)}</span>
        </div>

        <div className="p-4 rounded-lg bg-white border border-[#DDD8CC] shadow-ledger">
          <span className="text-xs text-[#5A6275] block">Closing balance</span>
          <span className="text-2xl font-serif text-[#16213A] mt-1 block font-bold">{formatMoney(38600)}</span>
        </div>
      </div>

      <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F1EEE7] border-b border-[#DDD8CC] text-[#5A6275] font-semibold">
                <th className="py-2.5 px-3 font-mono">Date</th>
                <th className="py-2.5 px-3 font-mono">Entry</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 text-right font-mono">Debit ({currency})</th>
                <th className="py-2.5 px-3 text-right font-mono">Credit ({currency})</th>
                <th className="py-2.5 px-3 text-right font-mono">Balance ({currency})</th>
                <th className="py-2.5 px-3 font-mono">Grant allocation</th>
                <th className="py-2.5 px-3 text-center">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
              {filteredRows.map((r, idx) => {
                const isHighlight = r.date === '28 Oct';
                return (
                  <tr
                    key={idx}
                    className={`hover:bg-[#FAF9F5] transition ${isHighlight ? 'bg-[#E4F1E8]/20' : ''}`}
                  >
                    <td className="py-2.5 px-3 font-mono text-[#5A6275]">{r.date}</td>
                    <td className="py-2.5 px-3 font-mono text-[#5A6275]">
                      {r.entry ? (
                        <Link to="/startup/journal" className="hover:underline text-[#0E6466]">
                          {r.entry}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-medium">{r.desc}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium">
                      {r.debitNum ? formatMoney(r.debitNum) : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium">
                      {r.creditNum ? formatMoney(r.creditNum) : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">{formatMoney(r.balanceNum)}</td>
                    <td className="py-2.5 px-3">
                      {r.isReconciledTag ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#ECEAE4] text-[#4A5266]">
                          <Lock className="w-3 h-3" />
                          <span>{r.grantAlloc}</span>
                        </span>
                      ) : r.grantAlloc === 'Not tagged' ? (
                        <span className="text-[#5A6275] text-[11px]">{r.grantAlloc}</span>
                      ) : r.grantAlloc ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#ECEAE4] text-[#4A5266]">
                          {r.grantAlloc}
                        </span>
                      ) : (
                        <span className="text-[#5A6275]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {r.evidence === 'Missing' ? (
                        <Link
                          to="/startup/evidence?view=upload"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FBF0D9] text-[#7A4A00] border border-[#F4DCAC] text-[10px] font-bold hover:underline"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span>Missing</span>
                        </Link>
                      ) : r.evidence ? (
                        <Link
                          to="/startup/evidence"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E4F1E8] text-[#1D5E3A] border border-[#C8E4D1] text-[10px] font-semibold hover:underline"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{r.evidence}</span>
                        </Link>
                      ) : (
                        <span className="text-[#5A6275]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              <tr className="bg-[#F1EEE7] font-bold text-[#16213A]">
                <td className="py-3 px-3" colSpan={3}>
                  Closing balance
                </td>
                <td className="py-3 px-3 text-right font-mono">{formatMoney(26600)}</td>
                <td className="py-3 px-3 text-right font-mono">{formatMoney(0)}</td>
                <td className="py-3 px-3 text-right font-mono">{formatMoney(38600)}</td>
                <td colSpan={2}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-[#5A6275] leading-relaxed">
        Locked rows (paper tint) belong to a submitted or reconciled tranche. Open one to see its read-only entry and the
        submission that locked it. An Operations Lead sees this same view without the New journal entry button.
      </p>
    </div>
  );
};
