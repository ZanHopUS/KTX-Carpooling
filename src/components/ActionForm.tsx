'use client';
import { useActionState } from 'react';
export type FormResult = { error?: string; success?: boolean; message?: string };
export default function ActionForm({ action, children, label = 'Lưu thay đổi', className = '' }: {
  action: (formData: FormData) => Promise<FormResult | void>; children?: React.ReactNode; label?: string; className?: string;
}) {
  const [state, submit, pending] = useActionState(async (_previous: FormResult, formData: FormData): Promise<FormResult> => (await action(formData)) || {}, {});
  return <form action={submit} className={'space-y-4 ' + className}>
    <fieldset disabled={pending} className="space-y-4">{children}</fieldset>
    {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    {state.success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.message || 'Đã lưu thành công.'}</p>}
    <button className="btn btn-primary" disabled={pending}>{pending ? 'Đang xử lý…' : label}</button>
  </form>;
}
