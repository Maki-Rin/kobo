import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/editor/auth';
import { loadClosures } from '@/lib/editor/hours';
import ClosureManager from '../_components/ClosureManager';
import { pageTitle } from '../_components/ui';

export default async function HoursPage() {
  const user = await currentUser();
  if (!user) redirect('/admin');
  const { closures, sha } = await loadClosures();
  return (
    <div className='space-y-6'>
      <div>
        <h1 className={pageTitle}>閉室期間</h1>
        <p className='mt-2 max-w-2xl text-sm leading-6 text-slate-600'>
          長期休暇など、KOBOを閉める期間を登録します。開始日から終了日まで（両日を含む）は、サイトに「閉室日」と次の開室日が表示されます。
          土日はもともと閉室なので、登録は不要です。
        </p>
      </div>
      <ClosureManager initialClosures={closures} baseSha={sha} />
    </div>
  );
}
