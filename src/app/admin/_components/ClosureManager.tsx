'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Closure } from '@/lib/hours';
import { saveClosuresAction } from '../actions';
import ErrorList from './ErrorList';
import { button, card, input } from './ui';

export default function ClosureManager({ initialClosures, baseSha }: { initialClosures: Closure[]; baseSha: string }) {
  const router = useRouter();
  const [closures, setClosures] = useState(initialClosures);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const dirty = JSON.stringify(closures) !== JSON.stringify(initialClosures);

  const change = (next: Closure[]) => {
    setClosures(next);
    setNotice('');
  };
  const update = (index: number, patch: Partial<Closure>) =>
    change(closures.map((closure, i) => (i === index ? { ...closure, ...patch } : closure)));

  const save = async () => {
    setSaving(true);
    setErrors([]);
    setNotice('');
    const result = await saveClosuresAction({ closures, baseSha });
    setSaving(false);
    if (!result.ok) return setErrors(result.errors);
    setClosures(result.value);
    setNotice('保存しました。サイトへの反映は1〜2分後です。');
    router.refresh();
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <button
          type='button'
          onClick={() => change([...closures, { from: '', to: '', label: '' }])}
          disabled={saving}
          className={button('secondary')}
        >
          ＋ 期間を追加
        </button>
        <button type='button' onClick={save} disabled={!dirty || saving} className={button('primary')}>
          {saving ? '保存中…' : '保存'}
        </button>
      </div>
      {notice && <p role='status' className='rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900'>{notice}</p>}
      <ErrorList errors={errors} />

      {closures.length === 0 && <p className='text-sm text-slate-500'>登録された閉室期間はありません。</p>}
      <fieldset disabled={saving}>
        <ul className='space-y-3'>
          {closures.map((closure, index) => (
            <li key={index} className={`${card} flex flex-wrap items-end gap-3 p-4`}>
              <label className='space-y-1 text-xs text-slate-600'>
                <span className='block'>開始日</span>
                <input type='date' value={closure.from} onChange={(e) => update(index, { from: e.target.value })} className={input} />
              </label>
              <label className='space-y-1 text-xs text-slate-600'>
                <span className='block'>終了日（この日まで閉室）</span>
                <input
                  type='date'
                  value={closure.to}
                  min={closure.from || undefined}
                  onChange={(e) => update(index, { to: e.target.value })}
                  className={input}
                />
              </label>
              <label className='min-w-48 flex-1 space-y-1 text-xs text-slate-600'>
                <span className='block'>名前（サイトに表示）</span>
                <input
                  value={closure.label}
                  maxLength={40}
                  placeholder='例: 夏季休暇'
                  onChange={(e) => update(index, { label: e.target.value })}
                  className={input}
                />
              </label>
              <button type='button' onClick={() => change(closures.filter((_, i) => i !== index))} className={button('ghost')}>
                削除
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
    </div>
  );
}
