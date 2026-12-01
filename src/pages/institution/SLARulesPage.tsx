<<<<<<< HEAD
import React, { useState } from 'react';
import { ChevronDown, Check, Save } from 'lucide-react';

interface StageSLA {
  timer: string;
  target: number;
  remindAt: number;
  escalateTo: string;
}

export const SLARulesPage: React.FC = () => {
  const [stages, setStages] = useState<StageSLA[]>([
    {
      timer: 'Stage 1 · Financial review',
      target: 10,
      remindAt: 7,
      escalateTo: 'Program Manager',
    },
    {
      timer: 'Stage 2 · Committee sign-off',
      target: 5,
      remindAt: 3,
      escalateTo: 'Program Manager',
    },
    {
      timer: 'Payout reconciliation after approval',
      target: 2,
      remindAt: 4,
      escalateTo: 'Program Manager',
    },
  ]);

  // Startup side rules
  const [changesReplyDays, setChangesReplyDays] = useState(7);
  const [milestoneReminderDays, setMilestoneReminderDays] = useState(3);
  const [offerResponseDays, setOfferResponseDays] = useState(14);

  // Channels for SLA alerts
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [inAppAlerts, setInAppAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [whatsAppAlerts, setWhatsAppAlerts] = useState(false);

  const [savedNotice, setSavedNotice] = useState(false);

  const updateStage = (index: number, field: keyof StageSLA, value: any) => {
    const updated = [...stages];
    updated[index] = { ...updated[index], [field]: value };
    setStages(updated);
  };

  const handleSave = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
=======
import React, { useEffect, useState } from 'react';
import { ChevronDown, Check, Save, Mail, AlertCircle, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { StageSLARule } from '../../types';

export const SLARulesPage: React.FC = () => {
  const { slaRules, updateSLARules, sendEmail, teamMembers, currentUser } = useApp();

  const [stages, setStages] = useState<StageSLARule[]>(slaRules.stages);
  const [changesReplyDays, setChangesReplyDays] = useState(slaRules.changesReplyDays);
  const [milestoneReminderDays, setMilestoneReminderDays] = useState(slaRules.milestoneReminderDays);
  const [offerResponseDays, setOfferResponseDays] = useState(slaRules.offerResponseDays);

  const [emailAlerts, setEmailAlerts] = useState(slaRules.channels.email);
  const [inAppAlerts, setInAppAlerts] = useState(slaRules.channels.inApp);
  const [smsAlerts, setSmsAlerts] = useState(slaRules.channels.sms);
  const [whatsAppAlerts, setWhatsAppAlerts] = useState(slaRules.channels.whatsApp);

  const [savedNotice, setSavedNotice] = useState<{ text: string; emailId?: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setStages(slaRules.stages);
    setChangesReplyDays(slaRules.changesReplyDays);
    setMilestoneReminderDays(slaRules.milestoneReminderDays);
    setOfferResponseDays(slaRules.offerResponseDays);
    setEmailAlerts(slaRules.channels.email);
    setInAppAlerts(slaRules.channels.inApp);
    setSmsAlerts(slaRules.channels.sms);
    setWhatsAppAlerts(slaRules.channels.whatsApp);
  }, [slaRules]);

  const invalidStage = stages.find((s) => s.remindAt >= s.target);

  const updateStage = (index: number, field: keyof StageSLARule, value: any) => {
    const updated = [...stages];
    updated[index] = { ...updated[index], [field]: value };
    setStages(updated);
    setValidationError(null);
  };

  const handleSave = () => {
    if (invalidStage) {
      setValidationError(
        `Cannot save: reminder (day ${invalidStage.remindAt}) must come before target (day ${invalidStage.target}) for "${invalidStage.timer}".`
      );
      return;
    }
    setValidationError(null);
    updateSLARules({
      stages,
      changesReplyDays,
      milestoneReminderDays,
      offerResponseDays,
      channels: {
        email: emailAlerts,
        inApp: inAppAlerts,
        sms: smsAlerts,
        whatsApp: whatsAppAlerts,
      },
    });
    setSavedNotice({ text: 'SLA rules and email escalation thresholds saved successfully.' });
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSendTestSLAEmail = () => {
    const firstEscalationRole = stages[0]?.escalateTo || 'Program Manager';
    const matchingStaff =
      teamMembers.find(
        (m) => m.workspace === 'INSTITUTION' && m.roleLabel.toLowerCase().includes(firstEscalationRole.toLowerCase().split(' ')[0])
      ) ||
      teamMembers.find((m) => m.workspace === 'INSTITUTION') ||
      currentUser;

    const sent = sendEmail({
      to: matchingStaff.email,
      toName: matchingStaff.name,
      from: 'sla-alerts@grantledger.app',
      subject: `[Test SLA Escalation] ${stages[0]?.timer} · Day ${stages[0]?.remindAt} of ${stages[0]?.target}`,
      body: `This is a test SLA escalation email configured on Riverbend Innovation Trust.\n\nActive Institution SLA Timers:\n${stages
        .map((s) => `• ${s.timer}: Target ${s.target}d, Remind day ${s.remindAt} → Escalate to ${s.escalateTo}`)
        .join('\n')}\n\nStartup Reminders:\n• Reply to changes requested: ${changesReplyDays} days\n• Milestone due reminder: ${milestoneReminderDays} days before\n• Offer response window: ${offerResponseDays} days\n\nChannels: Email (${emailAlerts ? 'ON' : 'OFF'}), In-app (${inAppAlerts ? 'ON' : 'OFF'}), SMS (${smsAlerts ? 'ON' : 'OFF'}), WhatsApp (${whatsAppAlerts ? 'ON' : 'OFF'})`,
      category: 'SLA_ALERT',
      actionLink: '/institution/reviews',
      actionLabel: 'Open Review Queue',
    });

    setSavedNotice({
      text: `Test SLA escalation email dispatched to ${matchingStaff.name} (${matchingStaff.email}).`,
      emailId: sent.id,
    });
    setTimeout(() => setSavedNotice(null), 5000);
>>>>>>> 2ab21eadbd70bb8bdaefc9aad263ab3ea9c64ffe
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Breadcrumb & Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-[#5A6672] mb-1">
          <span>Settings</span>
          <span>/</span>
          <span className="text-[#16213A] font-medium">SLA rules</span>
        </div>
<<<<<<< HEAD
        <div className="flex items-start justify-between gap-4">
=======
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
>>>>>>> 2ab21eadbd70bb8bdaefc9aad263ab3ea9c64ffe
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#16213A]">
              SLA rules & reminders
            </h1>
            <p className="text-xs text-[#5A6672] mt-0.5">
              Applies to all programs unless a program overrides it · Business days exclude weekends and the holiday calendar below
            </p>
          </div>
<<<<<<< HEAD
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 bg-[#0E6466] hover:bg-[#0b4d4f] text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> Save rules
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>SLA rules and alert thresholds updated successfully.</span>
=======
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSendTestSLAEmail}
              className="px-3.5 py-2 bg-white border border-[#DDD8CC] hover:bg-[#F1EEE7] text-[#16213A] text-xs font-medium rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-[#0E6466]" /> Send test SLA email
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 bg-[#0E6466] hover:bg-[#0b4d4f] text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save rules
            </button>
          </div>
        </div>
      </div>

      {validationError && (
        <div className="p-3 bg-[#FFF5F5] border border-[#F7C6C2] rounded-lg text-[#C53030] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedNotice.text}</span>
          </div>
          {savedNotice.emailId && (
            <Link
              to={`/institution/notifications?tab=emails&emailId=${savedNotice.emailId}`}
              className="font-semibold text-[#0E6466] hover:underline shrink-0"
            >
              View sent email
            </Link>
          )}
>>>>>>> 2ab21eadbd70bb8bdaefc9aad263ab3ea9c64ffe
        </div>
      )}

      {/* Card 1: Institution side */}
      <div className="bg-white rounded-xl border border-[#DDD8CC] shadow-sm overflow-hidden p-6 space-y-4">
        <h2 className="text-base font-serif font-bold text-[#16213A]">Institution side</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-[#FAF9F5] text-[#5A6672] border-b border-[#DDD8CC]">
                <th className="py-2.5 px-3 font-semibold w-1/3">Timer</th>
                <th className="py-2.5 px-3 font-semibold text-center w-28">Target (business days)</th>
                <th className="py-2.5 px-3 font-semibold text-center w-28">Remind at</th>
                <th className="py-2.5 px-3 font-semibold">Escalate to</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8CC]">
              {stages.map((stage, idx) => {
                const isError = stage.remindAt >= stage.target;

                return (
                  <tr key={idx} className="hover:bg-[#FAF9F5]/50 transition">
                    <td className="py-3 px-3 font-medium text-[#16213A]">
                      {stage.timer}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="1"
                        value={stage.target}
                        onChange={(e) => updateStage(idx, 'target', parseInt(e.target.value) || 0)}
                        className={`w-20 px-2.5 py-1.5 text-center font-mono rounded-lg border text-xs focus:outline-none ${
                          isError
                            ? 'border-[#C53030] text-[#C53030] bg-[#FFF5F5]'
                            : 'border-[#DDD8CC] text-[#16213A] focus:border-[#0E6466]'
                        }`}
                      />
                    </td>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="1"
                        value={stage.remindAt}
                        onChange={(e) => updateStage(idx, 'remindAt', parseInt(e.target.value) || 0)}
                        className={`w-20 px-2.5 py-1.5 text-center font-mono rounded-lg border text-xs focus:outline-none ${
                          isError
                            ? 'border-[#C53030] text-[#C53030] bg-[#FFF5F5]'
                            : 'border-[#DDD8CC] text-[#16213A] focus:border-[#0E6466]'
                        }`}
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="relative">
                        <select
                          value={stage.escalateTo}
                          onChange={(e) => updateStage(idx, 'escalateTo', e.target.value)}
                          className="w-full appearance-none px-3 py-1.5 bg-white border border-[#DDD8CC] rounded-lg text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466] pr-8"
                        >
                          <option value="Program Manager">Program Manager</option>
                          <option value="Lead Reviewer">Lead Reviewer</option>
                          <option value="Finance Director">Finance Director</option>
                          <option value="Investment Committee Chair">Investment Committee Chair</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-[#5A6672] absolute right-2.5 top-2.5 pointer-events-none" />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Error notice if remindAt >= target */}
<<<<<<< HEAD
        {stages.some((s) => s.remindAt >= s.target) && (
          <div className="flex items-center gap-1.5 text-xs text-[#C53030] pt-1 font-medium">
            <span className="w-3.5 h-3.5 rounded-full border border-[#C53030] flex items-center justify-center text-[10px] font-bold">⊗</span>
            <span>
              The reminder (day {stages.find((s) => s.remindAt >= s.target)?.remindAt}) must come before the target (day {stages.find((s) => s.remindAt >= s.target)?.target})
=======
        {invalidStage && (
          <div className="flex items-center gap-1.5 text-xs text-[#C53030] pt-1 font-medium">
            <span className="w-3.5 h-3.5 rounded-full border border-[#C53030] flex items-center justify-center text-[10px] font-bold">⊗</span>
            <span>
              The reminder (day {invalidStage.remindAt}) must come before the target (day {invalidStage.target})
>>>>>>> 2ab21eadbd70bb8bdaefc9aad263ab3ea9c64ffe
            </span>
          </div>
        )}
      </div>

      {/* Card 2: Startup side */}
      <div className="bg-white rounded-xl border border-[#DDD8CC] shadow-sm p-6 space-y-4">
        <h2 className="text-base font-serif font-bold text-[#16213A]">Startup side</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-medium text-[#16213A] mb-1.5">
              Reply to changes requested (days)
            </label>
            <input
              type="number"
              min="1"
              value={changesReplyDays}
              onChange={(e) => setChangesReplyDays(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-lg text-xs font-mono text-right text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#16213A] mb-1.5">
              Milestone due reminder (days before)
            </label>
            <input
              type="number"
              min="1"
              value={milestoneReminderDays}
              onChange={(e) => setMilestoneReminderDays(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-lg text-xs font-mono text-right text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#16213A] mb-1.5">
              Offer response window (days)
            </label>
            <input
              type="number"
              min="1"
              value={offerResponseDays}
              onChange={(e) => setOfferResponseDays(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-lg text-xs font-mono text-right text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
        </div>
      </div>

      {/* Card 3: Channels for SLA alerts */}
      <div className="bg-white rounded-xl border border-[#DDD8CC] shadow-sm p-6 space-y-4">
<<<<<<< HEAD
        <h2 className="text-base font-serif font-bold text-[#16213A]">Channels for SLA alerts</h2>
=======
        <div className="flex items-center justify-between">
          <h2 className="text-base font-serif font-bold text-[#16213A]">Channels for SLA alerts</h2>
          <Link
            to="/institution/notifications?tab=emails"
            className="text-xs font-medium text-[#0E6466] hover:underline inline-flex items-center gap-1"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Open Email Outbox</span>
          </Link>
        </div>
>>>>>>> 2ab21eadbd70bb8bdaefc9aad263ab3ea9c64ffe

        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-xs font-medium text-[#16213A] cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-0 cursor-pointer"
            />
            <span>Email</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-[#16213A] cursor-pointer">
            <input
              type="checkbox"
              checked={inAppAlerts}
              onChange={(e) => setInAppAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-0 cursor-pointer"
            />
            <span>In-app</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-[#16213A] cursor-pointer">
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-0 cursor-pointer"
            />
            <span>SMS</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-[#16213A] cursor-pointer">
            <input
              type="checkbox"
              checked={whatsAppAlerts}
              onChange={(e) => setWhatsAppAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-0 cursor-pointer"
            />
            <span>WhatsApp</span>
          </label>
        </div>

        <p className="text-xs text-[#5A6672] pt-2">
          Each user can still mute non-critical channels in their own preferences. Escalations always go by email.
        </p>
      </div>
    </div>
  );
};
