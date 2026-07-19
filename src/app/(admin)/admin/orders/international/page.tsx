'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, AlertTriangle } from 'lucide-react';
import { listClients } from '@/services/clientService';
import { InternationalOrderWizard } from '@/components/orders/InternationalOrderWizard';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';

export default function AdminInternationalOrderPage() {
  const router = useRouter();
  const [clientSearch, setClientSearch]   = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');

  const { data: clientsData } = useQuery({
    queryKey: ['clients-for-international-order'],
    queryFn:  () => listClients({ limit: 100 }),
  });

  const filteredClients = clientsData?.data.filter((c) =>
    clientSearch === '' ||
    c.name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.email.toLowerCase().includes(clientSearch.toLowerCase()),
  ) ?? [];

  const selectedClient = clientsData?.data.find((c) => c.id === selectedClientId);
  const kycBlocked     = !!selectedClient && selectedClient.status !== 'approved';

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => router.push(ROUTES.ADMIN_ORDERS)}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ChevronLeft size={14} /> Back to orders
      </button>

      <div>
        <h1 className="text-2xl font-semibold text-gray-900">New International Booking</h1>
        <p className="mt-1 text-sm text-gray-500">Place an international booking on behalf of a client.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <label className="block text-sm font-medium text-gray-700">Client</label>
        <input
          type="text"
          placeholder="Search by name or email…"
          value={clientSearch}
          onChange={(e) => setClientSearch(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
        />
        <select
          value={selectedClientId}
          onChange={(e) => setSelectedClientId(e.target.value)}
          className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand bg-white"
        >
          <option value="">— Select a client —</option>
          {filteredClients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name ?? c.email} ({c.email}) {c.status !== 'approved' ? `· ${c.status}` : ''}
            </option>
          ))}
        </select>

        {kycBlocked && (
          <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700">
              This client&apos;s KYC status is{' '}
              <span className="font-medium capitalize">{selectedClient?.status?.replace(/_/g, ' ')}</span>.
              Bookings can only be placed for approved clients.
            </p>
          </div>
        )}

        {selectedClientId && !kycBlocked && (
          <Button
            variant="outline"
            onClick={() => setSelectedClientId('')}
            className="text-xs"
          >
            Change client
          </Button>
        )}
      </div>

      {selectedClientId && !kycBlocked ? (
        <InternationalOrderWizard
          key={selectedClientId}
          mode="admin"
          endClientId={selectedClientId}
        />
      ) : (
        <p className="text-sm text-gray-400 text-center py-8">Select a client above to start the booking.</p>
      )}
    </div>
  );
}
