import type { Closure, HoursConfig } from '../hours';
import { audit, type User } from './auth';
import { EditorError } from './entries';
import { getStore } from './store';

export const HOURS_PATH = 'src/content/hours.json';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

async function readHours(): Promise<{ config: HoursConfig; sha: string }> {
  const file = await getStore().read(HOURS_PATH);
  if (!file) throw new EditorError(['開室時間のファイルが見つかりません']);
  return { config: JSON.parse(file.content.toString('utf8')) as HoursConfig, sha: file.sha };
}

export async function loadClosures(): Promise<{ closures: Closure[]; sha: string }> {
  const { config, sha } = await readHours();
  const closures = config.periods
    .filter((period) => period.closed)
    .map(({ from, to, label }) => ({ from, to, label }));
  return { closures, sha };
}

export function parseClosures(raw: unknown): Closure[] {
  if (!Array.isArray(raw)) throw new EditorError(['閉室期間の一覧が正しくありません']);
  if (raw.length > 100) throw new EditorError(['閉室期間の件数が多すぎます']);
  const closures = raw.map((item) => {
    const value = (item ?? {}) as Record<string, unknown>;
    const text = (key: string) => (typeof value[key] === 'string' ? (value[key] as string).trim() : '');
    return { from: text('from'), to: text('to'), label: text('label') };
  });
  const errors = new Set<string>();
  for (const { from, to, label } of closures) {
    if (!isDate(from) || !isDate(to)) errors.add('開始日と終了日を入れてください');
    else if (from > to) errors.add(`終了日は開始日以降にしてください（${from}〜${to}）`);
    if (!label || label.length > 40) errors.add('名前は1〜40文字で入れてください');
  }
  if (errors.size > 0) throw new EditorError([...errors]);
  return closures.sort((a, b) => a.from.localeCompare(b.from));
}

export function withClosures(config: HoursConfig, closures: Closure[]): HoursConfig {
  return {
    ...config,
    periods: [
      ...closures.map((closure) => ({ ...closure, closed: true })),
      ...config.periods.filter((period) => !period.closed),
    ],
  };
}

export async function saveClosures(user: User, input: { closures: unknown; baseSha: string }): Promise<Closure[]> {
  const closures = parseClosures(input.closures);
  const { config } = await readHours();
  await getStore().commit({
    changes: [{ path: HOURS_PATH, content: Buffer.from(`${JSON.stringify(withClosures(config, closures), null, 2)}\n`) }],
    expected: { [HOURS_PATH]: input.baseSha },
    title: '🗓️ 閉室期間を更新',
    editor: user,
  });
  await audit(user.id, 'hours.save');
  return closures;
}
