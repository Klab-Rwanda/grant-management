import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Check,
  Link2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';

interface BankFeedRow {
  id: string;
  date: string;
  description: string;
  ref: string;
  withdrawal: number;
  deposit: number;
  matchedEntry: string | null;
  matchStatus: 'MATCHED' | 'UNMATCHED';
  ledgerAccount: string;
}

export const BankImportPage: React.FC = () => {
  const { formatMoney, addTransaction, activeGrant } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [bankStatements, setBankStatements] = useState<BankFeedRow[]>([
    {
      id: 'stmt-1',
      date: '28 Oct 2026',
      description: 'HIGHWAY SENSOR WIRE TRF',
      ref: 'WIRE-99412',
      withdrawal: 4120.0,
      deposit: 0,
      matchedEntry: 'JE-0318',
      matchStatus: 'MATCHED',
      ledgerAccount: '1500 Equipment',
    },
    {
      id: 'stmt-2',
      date: '24 Oct 2026',
      description: 'AWS CLOUD EMEA MONTHLY',
      ref: 'POS-88124',
      withdrawal: 412.18,
      deposit: 0,
      matchedEntry: 'JE-0310',
      matchStatus: 'MATCHED',
      ledgerAccount: '6100 Cloud Infrastructure',
    },
    {
      id: 'stmt-3',
      date: '15 Oct 2026',
      description: 'STRIPE PAYOUT SUBSCRIPTION',
      ref: 'ACH-77129',
      withdrawal: 0,
      deposit: 2950.0,
      matchedEntry: 'JE-0299',
      matchStatus: 'MATCHED',
      ledgerAccount: '4100 Subscription revenue',
    },
    {
      id: 'stmt-4',
      date: '30 Oct 2026',
      description: 'LOCAL TECH FIELD TABLETS',
      ref: 'DEBIT-6612',
      withdrawal: 1720.0,
      deposit: 0,
      matchedEntry: null,
      matchStatus: 'UNMATCHED',
      ledgerAccount: '1500 Equipment',
    },
  ]);

  const [matchingRow, setMatchingRow] = useState<BankFeedRow | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [matchCategory, setMatchCategory] = useState('Equipment');

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const unmatchedRows = bankStatements.filter((s) => s.matchStatus === 'UNMATCHED');
  const unmatchedTotal = unmatchedRows.reduce((sum, s) => sum + (s.withdrawal || s.deposit), 0);

  const handleAutoMatch = () => {
    setIsMatching(true);
    setTimeout(() => {
      setIsMatching(false);
      let count = 0;
      setBankStatements((prev) =>
        prev.map((row, idx) => {
          if (row.matchStatus === 'UNMATCHED') {
            count += 1;
            return {
              ...row,
              matchedEntry: `JE-03${25 + idx}`,
              matchStatus: 'MATCHED',
            };
          }
          return row;
        })
      );
      showNotice(
        count > 0
          ? `Auto-matched ${count} unmatched bank line${count > 1 ? 's' : ''} against ledger entries.`
          : 'All imported bank feed lines are already reconciled.'
      );
    }, 600);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const importedRow: BankFeedRow = {
      id: `stmt-${Date.now()}`,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      description: `IMPORTED · ${file.name.replace(/\.[^.]+$/, '').toUpperCase()}`,
      ref: `IMP-${Date.now().toString().slice(-5)}`,
      withdrawal: 640.0,
      deposit: 0,
      matchedEntry: null,
      matchStatus: 'UNMATCHED',
      ledgerAccount: '6200 Contractors',
    };
    setBankStatements((prev) => [importedRow, ...prev]);
    showNotice(`Imported statement "${file.name}" (1 new transaction queued for matching).`);
    e.target.value = '';
  };

  const handleOpenMatchModal = (row: BankFeedRow) => {
    setMatchingRow(row);
    setVoucherCode(`JE-${Date.now().toString().slice(-4)}`);
    setMatchCategory(row.ledgerAccount.includes('Equipment') ? 'Equipment' : 'R&D Personnel');
  };

  const handleConfirmMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchingRow || !voucherCode.trim()) return;
    if (!activeGrant) {
      showNotice('An active grant is required before matching a ledger entry.');
      return;
    }

    addTransaction({
      date: new Date().toISOString().split('T')[0],
      description: matchingRow.description,
      category: matchCategory,
      account: matchingRow.ledgerAccount,
      debit: matchingRow.withdrawal,
      credit: matchingRow.deposit,
      grantId: activeGrant.id,
      submissionStatus: 'UNSUBMITTED',
    });
    setBankStatements((prev) =>
      prev.map((row) =>
        row.id === matchingRow.id
          ? { ...row, matchedEntry: voucherCode.trim(), matchStatus: 'MATCHED' }
          : row
      )
    );
    showNotice(`Matched ${matchingRow.ref} to ledger voucher ${voucherCode.trim()}.`);
    setMatchingRow(null);
  };

  const handleUnlink = (row: BankFeedRow) => {
    setBankStatements((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, matchedEntry: null, matchStatus: 'UNMATCHED' } : item
      )
    );
    showNotice(`Unlinked ${row.ref} (${row.description}) from ${row.matchedEntry}.`);
  };

  if (!activeGrant) {
    return (
      <div className="rounded-xl border border-[#DDD8CC] bg-white p-8 text-center text-sm text-[#5A6275]">
        No grant data is available yet.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.ofx,.qfx,.txt"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Header matching X-03 */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            Bank statement import & reconciliation
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            Tembo Agritech Ltd · Import OFX/CSV statements and match external bank debits against general ledger journal entries
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAutoMatch}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] shadow-ledger transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#5A6275] ${isMatching ? 'animate-spin' : ''}`} />
            <span>Auto-match entries</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#0E6466] text-white hover:bg-[#0B4F51] shadow-ledger transition flex items-center gap-1.5"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload OFX / CSV</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Account Balances Comparison Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DDD8CC] rounded-lg p-5 shadow-ledger">
          <span className="text-[11px] text-[#5A6275] uppercase tracking-wider block">Statement Ending Balance</span>
          <div className="text-2xl font-mono font-medium text-[#16213A] mt-1">
            {formatMoney(86420.55)}
          </div>
          <span className="text-[11px] text-[#5A6275]">As of 31 Oct 2026 (KCB Operating)</span>
        </div>

        <div className="bg-white border border-[#DDD8CC] rounded-lg p-5 shadow-ledger">
          <span className="text-[11px] text-[#5A6275] uppercase tracking-wider block">General Ledger Account 1010</span>
          <div className="text-2xl font-mono font-medium text-[#16213A] mt-1">
            {formatMoney(86420.55)}
          </div>
          <span className="text-[11px] text-[#0E6466] flex items-center gap-1 mt-0.5">
            <CheckCircle2 className="w-3 h-3" /> Exact match ({formatMoney(0)} variance)
          </span>
        </div>

        <div className="bg-white border border-[#DDD8CC] rounded-lg p-5 shadow-ledger">
          <span className="text-[11px] text-[#5A6275] uppercase tracking-wider block">Unreconciled Items</span>
          <div className="text-2xl font-mono font-medium text-[#D97706] mt-1">
            {unmatchedRows.length} {unmatchedRows.length === 1 ? 'item' : 'items'}
          </div>
          <span className="text-[11px] text-[#5A6275]">
            {unmatchedRows.length > 0
              ? `${formatMoney(unmatchedTotal)} requires voucher link`
              : 'All bank lines reconciled'}
          </span>
        </div>
      </div>

      {/* Statements Table */}
      <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F1EEE7] border-b border-[#DDD8CC] flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#16213A] uppercase tracking-wider">
            Statement Line Items & Ledger Linkage
          </h2>
          <span className="text-xs text-[#5A6275]">{bankStatements.length} imported transactions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#DDD8CC] bg-[#FAF8F5] text-[#5A6275]">
                <th className="py-2.5 px-4 text-left font-medium">Bank Date</th>
                <th className="py-2.5 px-4 text-left font-medium">Bank Reference / Memo</th>
                <th className="py-2.5 px-4 text-right font-medium">Withdrawal</th>
                <th className="py-2.5 px-4 text-right font-medium">Deposit</th>
                <th className="py-2.5 px-4 text-left font-medium">Matched Journal Voucher</th>
                <th className="py-2.5 px-4 text-left font-medium">Reconciliation Status</th>
                <th className="py-2.5 px-4 text-right font-medium pr-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8CC]/60 font-mono">
              {bankStatements.map((stmt) => (
                <tr key={stmt.id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3 px-4 font-sans text-[#5A6275]">{stmt.date}</td>
                  <td className="py-3 px-4 font-sans">
                    <div className="font-medium text-[#16213A]">{stmt.description}</div>
                    <div className="text-[10px] text-[#5A6275] font-mono">{stmt.ref}</div>
                  </td>
                  <td className="py-3 px-4 text-right text-[#C0392B]">
                    {stmt.withdrawal > 0 ? formatMoney(stmt.withdrawal) : '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-[#0E6466]">
                    {stmt.deposit > 0 ? formatMoney(stmt.deposit) : '—'}
                  </td>
                  <td className="py-3 px-4 font-sans">
                    {stmt.matchedEntry ? (
                      <span className="font-mono text-[#0E6466] font-medium bg-[#E8F3F1] px-1.5 py-0.5 rounded border border-[#0E6466]/20">
                        {stmt.matchedEntry}
                      </span>
                    ) : (
                      <span className="text-[#5A6275] italic">No voucher</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-sans">
                    {stmt.matchStatus === 'MATCHED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#0E6466] font-medium">
                        <Check className="w-3.5 h-3.5" /> Reconciled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#D97706] font-medium bg-[#FEF3C7] px-1.5 py-0.5 rounded border border-[#F59E0B]/30">
                        <AlertTriangle className="w-3 h-3" /> Unmatched
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-sans">
                    {stmt.matchStatus === 'UNMATCHED' ? (
                      <button
                        type="button"
                        onClick={() => handleOpenMatchModal(stmt)}
                        className="px-2.5 py-1 bg-[#16213A] text-white rounded text-[11px] hover:bg-[#223150] transition"
                      >
                        Match →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUnlink(stmt)}
                        className="text-[11px] text-[#5A6275] hover:text-[#16213A] underline"
                      >
                        Unlink
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Match to Ledger Modal */}
      <Modal
        isOpen={Boolean(matchingRow)}
        onClose={() => setMatchingRow(null)}
        title="Match bank transaction to ledger"
        description={matchingRow ? `${matchingRow.description} · ${matchingRow.ref}` : undefined}
      >
        {matchingRow && (
          <form onSubmit={handleConfirmMatch} className="space-y-4 text-xs">
            <div className="p-3 rounded-md bg-[#FAF9F5] border border-[#DDD8CC] flex justify-between">
              <span className="text-[#5A6275]">Bank Amount</span>
              <span className="font-mono font-semibold text-[#16213A]">
                {formatMoney(matchingRow.withdrawal || matchingRow.deposit)}
              </span>
            </div>
            <div>
              <label className="block font-medium text-[#16213A] mb-1">Journal Voucher Code *</label>
              <input
                type="text"
                required
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md font-mono text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#16213A] mb-1">Grant / Expense Category</label>
              <select
                value={matchCategory}
                onChange={(e) => setMatchCategory(e.target.value)}
                className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] bg-white focus:outline-none focus:border-[#0E6466]"
              >
                <option value="Equipment">Equipment</option>
                <option value="R&D Personnel">R&D Personnel</option>
                <option value="Contractors">Contractors</option>
                <option value="Cloud Infrastructure">Cloud Infrastructure</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMatchingRow(null)}
                className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-[#0E6466] text-white rounded-md hover:bg-[#0B4F51] inline-flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Post & Reconcile</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
