// Reconstruct a fresh-install baseline from the committed SQL evidence, without contacting a database.
import { readFileSync, writeFileSync } from 'node:fs';
const source = readFileSync('docs/database/evidence-20260922.md', 'utf8');
const rows = source.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(v => v.trim()));
const tables = new Map();
const enums = new Map();
for (const row of rows) {
  if (row.length === 7 && /^\d+$/.test(row[1]) && ['YES', 'NO'].includes(row[5])) {
    if (row[0] === 'messages') continue; // Existing messages migration follows this baseline.
    if (!tables.has(row[0])) tables.set(row[0], []);
    const type = row[3] === 'USER-DEFINED' ? 'public.' + row[4] : row[3];
    tables.get(row[0]).push('  ' + row[2] + ' ' + type + (row[5] === 'NO' ? ' not null' : '') + (row[6] !== 'null' ? ' default ' + row[6] : ''));
  }
  if (row.length === 3 && /^\d+$/.test(row[1]) && /^[a-z_]+$/.test(row[0]) && /^[a-z_]+$/.test(row[2])) {
    if (!enums.has(row[0])) enums.set(row[0], []);
    enums.get(row[0]).push(row[2]);
  }
}
if (tables.size !== 17 || !enums.has('trip_status')) throw new Error('Evidence format changed; review generation.');
let sql = '-- Fresh-install baseline reconstructed from docs/database/evidence-20260922.md.\n-- Review and test on an empty Supabase instance before applying. Never replaces existing tables.\nbegin;\n';
for (const [name, values] of enums) sql += "do $$ begin create type public." + name + " as enum (" + values.map(v => "'" + v + "'").join(', ') + "); exception when duplicate_object then null; end $$;\n";
for (const [name, columns] of tables) sql += '\ncreate table if not exists public.' + name + ' (\n' + columns.join(',\n') + '\n);\n';
for (const r of [...rows].sort((a,b) => (a[2] === 'f' ? 1 : 0) - (b[2] === 'f' ? 1 : 0))) {
  if (r.length === 4 && tables.has(r[0]) && ['p','f','u','c'].includes(r[2])) {
    sql += "\ndo $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public." + r[0] + "'::regclass and conname = '" + r[1] + "') then alter table public." + r[0] + " add constraint " + r[1] + ' ' + r[3] + '; end if; end $$;\n';
  }
}
sql += "\ncreate or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and account_status = 'active'); $$;\n";
sql += "\ncreate or replace function public.is_verified_user() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists (select 1 from public.profiles where id = auth.uid() and verification_status = 'verified' and account_status = 'active'); $$;\n";
for (const name of tables.keys()) sql += 'alter table public.' + name + ' enable row level security;\n';
sql += 'commit;\n';
writeFileSync('supabase/migrations/20260920000000_baseline.sql', sql);
console.log('Generated baseline: ' + tables.size + ' tables, ' + enums.size + ' enums.');
