'use client';

import { useState } from 'react';
import { MembersTab } from './MembersTab';
import { RolesTab } from './RolesTab';

const TABS = [
  { id: 'members', label: 'Team Members' },
  { id: 'roles',   label: 'Roles' },
] as const;

export default function TeamPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('members');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Team &amp; Roles</h1>
        <p className="mt-1 text-sm text-gray-500">Create roles, choose what each one can do, and give them to your team.</p>
      </div>

      <div className="border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-brand text-brand' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'members' ? <MembersTab onCreateRole={() => setTab('roles')} /> : <RolesTab />}
    </div>
  );
}
