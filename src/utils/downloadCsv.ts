import { apiClient } from '@/lib/api-client';

export async function downloadCsv(url: string, filename: string, params?: Record<string, unknown>) {
  const res = await apiClient.get(url, { params, responseType: 'blob' });
  const blob = new Blob([res.data as BlobPart], { type: 'text/csv' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}
