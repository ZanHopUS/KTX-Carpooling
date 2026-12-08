'use client';
import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { useHydrated } from '@/lib/useHydrated';

export type FormResult = { error?: string; success?: boolean; message?: string };
export default function ActionForm({ action, children, label = 'Lưu thay đổi', className = '', resetOnSuccess = false }: {
  action: (formData: FormData) => Promise<FormResult | void>;
  children?: React.ReactNode;
  label?: string;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, setState] = useState<FormResult>({});
  const [pending, start] = useTransition();
  const hydrated = useHydrated();
  return <form method="post" aria-busy={pending} className={'space-y-4 ' + className} onSubmit={event => {
    event.preventDefault();
    if (!hydrated || pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    // Dispatch inside a transition, without React's automatic form reset on a
    // resolved validation error. The user's input and selected file stay intact.
    start(async () => {
      setState({});
      try {
        const result = (await action(data)) || {};
        setState(result);
        if (result.success && resetOnSuccess) form.reset();
      } catch (error) {
        unstable_rethrow(error);
        setState({ error: 'Không thể gửi yêu cầu. Nội dung vẫn được giữ lại; vui lòng kiểm tra kết nối và thử lại.' });
      }
    });
  }}>
    <fieldset disabled={!hydrated || pending} className="space-y-4">{children}</fieldset>
    {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    {state.success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.message || 'Đã lưu thành công.'}</p>}
    <button className="btn btn-primary" disabled={!hydrated || pending}>{pending ? 'Đang xử lý…' : label}</button>
  </form>;
}
