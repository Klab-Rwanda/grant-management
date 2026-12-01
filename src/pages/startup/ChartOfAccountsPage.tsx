import React, { useState } from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { downloadCsv } from '../../utils/exportCsv';

interface AccountItem {
  code: string;
  name: string;
  type: string;
  grantCat?: string;
  balanceNum: number;
  isHeader?: boolean;
  archived?: boolean;
}

const INITIAL_ACCOUNTS: AccountItem[] = [
  { code: '1000', name: 'Assets', type: 'Asset', balanceNum: 127960.55, isHeader: true },
  { code: '1010', name: 'Operating bank account', type: 'Asset', balanceNum: 86420.55 },
  { code: '1020', name: 'Mobile money float', type: 'Asset', balanceNum: 3180.0 },
  { code: '1200', name: 'Accounts receivable', type: 'Asset', balanceNum: 4900.0 },
  { code: '1500', name: 'Equipment', type: 'Asset', grantCat: 'Equipment', balanceNum: 38600.0 },
  { code: '1590', name: 'Accumulated depreciation', type: 'Asset (contra)', balanceNum: -5140.0 },
  { code: '2000', name: 'Liabilities', type: 'Liability', balanceNum: 35515.4, isHeader: true },
  { code: '2400', name: 'Deferred grant income', type: 'Liability', balanceNum: 18500.0 },
  { code: '6000', name: 'Expenses', type: 'Expense', balanceNum: 94654.85, isHeader: true },
  { code: '6010', name: 'R&D Personnel', type: 'Expense', grantCat: 'R&D Personnel', balanceNum: 48200.0 },
  { code: '6100', name: 'Cloud Infrastructure', type: 'Expense', grantCat: 'Cloud Infrastructure', balanceNum: 4122.85 },
  { code: '6200', name: 'Contractors', type: 'Expense', grantCat: 'Contractors', balanceNum: 12750.0 },
];

export const ChartOfAccountsPage: React.FC = () => {
  const { currency, formatMoney } = useApp();
  const [accounts, setAccounts] = useState<AccountItem[]>(INITIAL_ACCOUNTS);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All types');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<AccountItem>(INITIAL_ACCOUNTS[4]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCode, setNewCode] = useState('6500');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('Expense');
  const [newGrantCat, setNewGrantCat] = useState('None');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredAccounts = accounts.filter((a) => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search);
    const matchType = typeFilter === 'All types' || a.type.toLowerCase().includes(typeFilter.toLowerCase());
    const matchArchived = showArchived || !a.archived;
    return matchSearch && matchType && matchArchived;
  });

  const handleExport = () => {
    downloadCsv(
      `chart-of-accounts-${currency.toLowerCase()}.csv`,
      ['Code', 'Account', 'Type', 'Grant Category', `Balance (${currency})`],
      filteredAccounts.map((a) => [a.code, a.name, a.type, a.grantCat || '', formatMoney(a.balanceNum)])
    );
    showToast('Chart of Accounts CSV downloaded.');
  };

  const handleSaveEdit = () => {
    setAccounts((prev) => prev.map((a) => (a.code === selectedAccount.code ? selectedAccount : a)));
    showToast(`Saved changes to ${selectedAccount.code} ${selectedAccount.name}.`);
  };

  const handleArchiveToggle = () => {
    const nextArchived = !selectedAccount.archived;
    const updated = { ...selectedAccount, archived: nextArchived };
    setSelectedAccount(updated);
    setAccounts((prev) => prev.map((a) => (a.code === updated.code ? updated : a)));
    showToast(nextArchived ? `Archived account ${updated.code}.` : `Restored account ${updated.code}.`);
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    const created: AccountItem = {
      code: newCode.trim(),
      name: newName.trim(),
      type: newType,
      grantCat: newGrantCat === 'None' ? undefined : newGrantCat,
      balanceNum: 0,
    };
    setAccounts((prev) => [...prev, created]);
    setSelectedAccount(created);
    setIsAddOpen(false);
    setNewName('');
    showToast(`Added account ${created.code} ${created.name}.`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            Chart of accounts
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            {accounts.length} accounts · Template: Technology & growth startup · Currency {currency}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExport}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] transition shadow-ledger"
          >
            Export CSV
          </button>
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0E6466] hover:bg-[#0A4F51] text-white transition shadow-sm"
          >
            Add account
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3 rounded-lg bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 w-full">
          <label className="text-xs font-medium text-[#16213A] block mb-1">Search accounts</label>
          <input
            type="text"
            placeholder="Code or name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
          />
        </div>

        <div className="w-full sm:w-64">
          <label className="text-xs font-medium text-[#16213A] block mb-1">Type</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
          >
            <option value="All types">All types</option>
            <option value="Asset">Assets</option>
            <option value="Liability">Liabilities</option>
            <option value="Expense">Expenses</option>
          </select>
        </div>

        <div className="flex items-center gap-2 sm:pt-6">
          <input
            type="checkbox"
            id="archived"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-[#DDD8CC] text-[#0E6466]"
          />
          <label htmlFor="archived" className="text-xs text-[#5A6275] cursor-pointer">
            Show archived
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F1EEE7] border-b border-[#DDD8CC] text-[#5A6275] font-semibold">
                <th className="py-2.5 px-3 font-mono">Code</th>
                <th className="py-2.5 px-3">Account</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Grant category</th>
                <th className="py-2.5 px-3 text-right font-mono">Balance ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8CC] text-[#16213A]">
              {filteredAccounts.map((a) => {
                const isSelected = selectedAccount.code === a.code;
                const formattedBal =
                  a.balanceNum < 0 ? `(${formatMoney(Math.abs(a.balanceNum))})` : formatMoney(a.balanceNum);
                if (a.isHeader) {
                  return (
                    <tr key={a.code} className="bg-[#FAF9F5] font-bold text-[#16213A]">
                      <td className="py-2.5 px-3 font-mono">{a.code}</td>
                      <td className="py-2.5 px-3">{a.name}</td>
                      <td className="py-2.5 px-3">{a.type}</td>
                      <td className="py-2.5 px-3">—</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formattedBal}</td>
                    </tr>
                  );
                }
                return (
                  <tr
                    key={a.code}
                    onClick={() => setSelectedAccount(a)}
                    className={`hover:bg-[#FAF9F5] cursor-pointer transition ${
                      isSelected ? 'bg-[#E4F1E8]/30 font-semibold' : ''
                    } ${a.archived ? 'opacity-50' : ''}`}
                  >
                    <td className="py-2.5 px-3 font-mono text-[#5A6275] pl-6">{a.code}</td>
                    <td className="py-2.5 px-3">
                      {a.name} {a.archived && <span className="text-[10px] text-[#5A6275]">(Archived)</span>}
                    </td>
                    <td className="py-2.5 px-3 text-[#5A6275]">{a.type}</td>
                    <td className="py-2.5 px-3">
                      {a.grantCat ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#ECEAE4] text-[#4A5266]">
                          {a.grantCat}
                        </span>
                      ) : (
                        <span className="text-[#5A6275]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium">{formattedBal}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="p-3 border-t border-[#DDD8CC] bg-[#FAF9F5] flex justify-between items-center text-xs text-[#5A6275]">
            <span>Showing {filteredAccounts.length} accounts · grouped by type</span>
            <button
              onClick={() => {
                setSearch('');
                setTypeFilter('All types');
                setShowArchived(true);
              }}
              className="text-[#0E6466] font-medium hover:underline"
            >
              Show all
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#DDD8CC] rounded-lg p-5 shadow-ledger space-y-4 text-xs">
          <h2 className="text-sm font-bold text-[#16213A]">Edit account · {selectedAccount.code}</h2>

          <div className="space-y-3">
            <div>
              <label className="block text-[#16213A] font-medium mb-1">Account name</label>
              <input
                type="text"
                value={selectedAccount.name}
                onChange={(e) => setSelectedAccount({ ...selectedAccount, name: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#16213A] font-medium mb-1">Code</label>
                <input
                  type="text"
                  disabled
                  value={selectedAccount.code}
                  className="w-full px-3 py-2 bg-[#F1EEE7] border border-[#DDD8CC] rounded-md font-mono text-[#5A6275] cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-[#16213A] font-medium mb-1">Type</label>
                <input
                  type="text"
                  disabled
                  value={selectedAccount.type}
                  className="w-full px-3 py-2 bg-[#F1EEE7] border border-[#DDD8CC] rounded-md text-[#5A6275] cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#16213A] font-medium mb-1">Default grant category</label>
              <select
                value={selectedAccount.grantCat || 'None'}
                onChange={(e) =>
                  setSelectedAccount({
                    ...selectedAccount,
                    grantCat: e.target.value === 'None' ? undefined : e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A]"
              >
                <option value="None">None</option>
                <option value="Equipment">Equipment</option>
                <option value="R&D Personnel">R&D Personnel</option>
                <option value="Cloud Infrastructure">Cloud Infrastructure</option>
                <option value="Contractors">Contractors</option>
              </select>
              <span className="text-[11px] text-[#5A6275] mt-1 block">
                Suggested when tagging entries from this account
              </span>
            </div>

            <div className="p-3 rounded-md bg-[#F1EEE7] border border-[#DDD8CC] text-[11px] text-[#5A6275] flex items-start gap-2">
              <Lock className="w-3.5 h-3.5 text-[#16213A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#16213A]">Code and type are locked.</strong> This account has posted entries. You
                can archive it, but you can't delete it or change its type.
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={handleArchiveToggle}
                className="px-3.5 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] hover:bg-[#F1EEE7]"
              >
                {selectedAccount.archived ? 'Restore' : 'Archive'}
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-medium rounded-md shadow-sm"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add ledger account">
        <form onSubmit={handleAddAccount} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#16213A] mb-1">Account code</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-[#16213A] mb-1">Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md"
              >
                <option value="Asset">Asset</option>
                <option value="Liability">Liability</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Account name</label>
            <input
              type="text"
              required
              placeholder="e.g. Field logistics & transport"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Default grant category</label>
            <select
              value={newGrantCat}
              onChange={(e) => setNewGrantCat(e.target.value)}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md"
            >
              <option value="None">None</option>
              <option value="Equipment">Equipment</option>
              <option value="R&D Personnel">R&D Personnel</option>
              <option value="Contractors">Contractors</option>
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 bg-[#0E6466] text-white rounded-md font-medium">
              Create account
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
