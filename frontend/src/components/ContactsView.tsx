import React, { useState } from 'react';
import { ArrowLeft, Send, Trash2, UserPlus } from 'lucide-react';
import { addTrustedContact, deleteTrustedContact } from '../api/client.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { PublicUserProfile, TrustedContact } from '../types.ts';

interface ContactsViewProps {
  user: PublicUserProfile;
  t: TranslationBundle;
  onUserUpdated: (user: PublicUserProfile) => void;
  onSendToContact: (contact: TrustedContact) => void;
  onBack: () => void;
}

export function ContactsView({
  user,
  t,
  onUserUpdated,
  onSendToContact,
  onBack,
}: ContactsViewProps) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [upiId, setUpiId] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await addTrustedContact({
        name,
        relation: relation || 'Family',
        upiId,
        phoneLast4: phoneLast4 || '0000',
      });
      onUserUpdated(updated);
      setName('');
      setRelation('');
      setUpiId('');
      setPhoneLast4('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add contact.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const updated = await deleteTrustedContact(id);
      onUserUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove contact.');
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#DDE5E1] hover:bg-[#F2F6F4] text-[#0B2B26] font-semibold text-base cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>{t.sendFlow.goHome}</span>
      </button>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Add Contact Form */}
        <section className="xl:col-span-5 bg-white border border-[#E2E8E5] rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <UserPlus className="w-6 h-6 text-[#0D7A5F]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2B26]">
              Add Trusted Contact
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#4A5D58]">
            Save family members, doctors, or local shops so voice commands recognize them immediately.
          </p>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label htmlFor="c-name" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                Full Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Suresh Uncle"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] text-base text-[#0B2B26] focus:border-[#0D7A5F]"
              />
            </div>

            <div>
              <label htmlFor="c-relation" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                Relationship / Role
              </label>
              <input
                id="c-relation"
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="e.g., Brother, Pharmacy, Helper"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] text-base text-[#0B2B26] focus:border-[#0D7A5F]"
              />
            </div>

            <div>
              <label htmlFor="c-upi" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                UPI ID
              </label>
              <input
                id="c-upi"
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="suresh@oksbi"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] font-mono text-base text-[#0B2B26] focus:border-[#0D7A5F]"
              />
            </div>

            <div>
              <label htmlFor="c-phone" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                Last 4 Digits of Phone (for verification)
              </label>
              <input
                id="c-phone"
                type="text"
                maxLength={4}
                inputMode="numeric"
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="9845"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] font-mono tabular-nums text-base text-[#0B2B26] focus:border-[#0D7A5F]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Trusted Contact'}
            </button>
          </form>
        </section>

        {/* Saved Contacts List */}
        <section className="xl:col-span-7 bg-white border border-[#E2E8E5] rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0B2B26]">
            {t.actions.trustedContacts} ({user.contacts.length})
          </h2>

          <div className="divide-y divide-[#EDF1EE]">
            {user.contacts.map((contact) => (
              <div
                key={contact.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-900 font-bold text-lg flex items-center justify-center shrink-0">
                    {contact.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base sm:text-lg font-bold text-[#0B2B26] truncate">
                      {contact.name}
                    </p>
                    <p className="text-sm sm:text-base text-[#4A5D58] truncate">
                      {contact.relation} · <span className="font-mono">{contact.upiId}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSendToContact(contact)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-semibold text-sm cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Pay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(contact.id)}
                    aria-label={`Remove ${contact.name}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[#DDE5E1] hover:bg-red-50 hover:border-red-300 text-[#4A5D58] hover:text-red-800 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
