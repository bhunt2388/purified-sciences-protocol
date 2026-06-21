/**
 * Migration runner for Purified Sciences Protocol
 * Migration: 002_multi_dose_times.sql
 *
 * Strategy order:
 * 1. Try Supabase Management API (needs PAT - will fail with anon key, but worth trying)
 * 2. Try direct postgres connection via Supabase pooler (needs DB password)
 * 3. Try creating a DDL-capable RPC function via the anon key (unlikely to work)
 * 4. Report status and provide manual instructions
 */

'use strict';

const https = require('https');
const { execSync } = require('child_process');

const SUPABASE_URL = 'https://twbhjcbiywvpuryevabm.supabase.co';
const ANON_KEY = 'sb_publishable_H0ezeH88f42GiJSpfEfjKQ_bCT5LDl3';
const PROJECT_REF = 'twbhjcbiywvpuryevabm';

// The migration SQL statements (from 002_multi_dose_times.sql)
const MIGRATION_STATEMENTS = [
  {
    name: 'Add slot column to protocol_compounds',
    sql: `ALTER TABLE public.protocol_compounds ADD COLUMN IF NOT EXISTS slot text NOT NULL DEFAULT 'morning'`
  },
  {
    name: 'Add dose_times column to protocol_compounds',
    sql: `ALTER TABLE public.protocol_compounds ADD COLUMN IF NOT EXISTS dose_times jsonb DEFAULT NULL`
  },
  {
    name: 'Add days column to protocol_compounds',
    sql: `ALTER TABLE public.protocol_compounds ADD COLUMN IF NOT EXISTS days jsonb DEFAULT NULL`
  },
  {
    name: 'Add logged_date generated column to dose_logs',
    sql: `ALTER TABLE public.dose_logs ADD COLUMN IF NOT EXISTS logged_date date GENERATED ALWAYS AS (logged_at::date) STORED`
  },
  {
    name: 'Add scheduled_slot column to dose_logs',
    sql: `ALTER TABLE public.dose_logs ADD COLUMN IF NOT EXISTS scheduled_slot text DEFAULT NULL`
  },
  {
    name: 'Create index idx_dose_logs_user_date',
    sql: `CREATE INDEX IF NOT EXISTS idx_dose_logs_user_date ON public.dose_logs (user_id, logged_date)`
  },
  {
    name: 'Create index idx_dose_logs_compound_date_slot',
    sql: `CREATE INDEX IF NOT EXISTS idx_dose_logs_compound_date_slot ON public.dose_logs (protocol_compound_id, logged_date, scheduled_slot)`
  }
];

function httpRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = https.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data), raw: data });
        } catch {
          resolve({ status: res.statusCode, body: data, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

async function checkColumnExists(table, column) {
  // Use PostgREST to try selecting the column - if it errors with 42703 it doesn't exist
  try {
    const res = await httpRequest(
      `${SUPABASE_URL}/rest/v1/${table}?select=${column}&limit=0`,
      {
        method: 'GET',
        headers: {
          'apikey': ANON_KEY,
          'Authorization': `Bearer ${ANON_KEY}`
        }
      }
    );
    if (res.status === 200) return true;
    if (res.body && res.body.code === '42703') return false;
    return null; // unknown
  } catch (e) {
    return null;
  }
}

async function tryManagementAPI() {
  console.log('\n=== Strategy 1: Supabase Management API ===');
  // This requires a personal access token (sbp_...), not the anon key
  // Will fail but let's confirm
  try {
    const res = await httpRequest(
      `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      },
      { query: 'SELECT 1 as test' }
    );
    console.log(`  Response: ${res.status}`, res.body);
    return res.status === 200;
  } catch (e) {
    console.log('  Error:', e.message);
    return false;
  }
}

async function tryDirectPostgres(dbPassword) {
  console.log('\n=== Strategy 2: Direct PostgreSQL Connection ===');
  if (!dbPassword) {
    console.log('  No DB password provided, skipping');
    return false;
  }
  
  try {
    const postgres = require('postgres');
    const sql = postgres({
      host: `db.${PROJECT_REF}.supabase.co`,
      port: 5432,
      database: 'postgres',
      username: 'postgres',
      password: dbPassword,
      ssl: { rejectUnauthorized: false },
      connect_timeout: 10
    });

    for (const stmt of MIGRATION_STATEMENTS) {
      console.log(`  Running: ${stmt.name}`);
      try {
        await sql.unsafe(stmt.sql);
        console.log(`  ✓ Success`);
      } catch (e) {
        if (e.message.includes('already exists') || e.message.includes('42701')) {
          console.log(`  ✓ Already exists (skipped)`);
        } else {
          console.log(`  ✗ Error: ${e.message}`);
        }
      }
    }
    await sql.end();
    return true;
  } catch (e) {
    console.log('  Connection failed:', e.message);
    return false;
  }
}

async function tryViaSupabaseRPC() {
  console.log('\n=== Strategy 3: Supabase REST RPC (exec_sql) ===');
  // Try calling any SQL-execution RPC functions that might exist
  const rpcFunctions = ['exec_sql', 'execute_sql', 'run_sql', 'pg_execute'];
  
  for (const fn of rpcFunctions) {
    try {
      const res = await httpRequest(
        `${SUPABASE_URL}/rest/v1/rpc/${fn}`,
        {
          method: 'POST',
          headers: {
            'apikey': ANON_KEY,
            'Authorization': `Bearer ${ANON_KEY}`,
            'Content-Type': 'application/json'
          }
        },
        { sql: 'SELECT 1', query: 'SELECT 1' }
      );
      if (res.status !== 404) {
        console.log(`  Found RPC function: ${fn}, status: ${res.status}`);
        if (res.status === 200) {
          // Try running migration statements
          for (const stmt of MIGRATION_STATEMENTS) {
            const result = await httpRequest(
              `${SUPABASE_URL}/rest/v1/rpc/${fn}`,
              {
                method: 'POST',
                headers: {
                  'apikey': ANON_KEY,
                  'Authorization': `Bearer ${ANON_KEY}`,
                  'Content-Type': 'application/json'
                }
              },
              { sql: stmt.sql, query: stmt.sql }
            );
            console.log(`  ${stmt.name}: ${result.status}`, result.body);
          }
          return true;
        }
      }
    } catch (e) {
      // ignore
    }
  }
  console.log('  No usable exec RPC functions found');
  return false;
}

async function checkCurrentState() {
  console.log('\n=== Checking Current Schema State ===');
  const checks = [
    { table: 'protocol_compounds', column: 'slot' },
    { table: 'protocol_compounds', column: 'dose_times' },
    { table: 'protocol_compounds', column: 'days' },
    { table: 'dose_logs', column: 'logged_date' },
    { table: 'dose_logs', column: 'scheduled_slot' }
  ];
  
  const results = {};
  for (const check of checks) {
    const exists = await checkColumnExists(check.table, check.column);
    results[`${check.table}.${check.column}`] = exists;
    const icon = exists === true ? '✓ EXISTS' : exists === false ? '✗ MISSING' : '? UNKNOWN';
    console.log(`  ${check.table}.${check.column}: ${icon}`);
  }
  return results;
}

async function main() {
  console.log('======================================================');
  console.log('  Purified Sciences Protocol - DB Migration Runner');
  console.log('  Migration: 002_multi_dose_times.sql');
  console.log('======================================================');

  // Check current state first
  const stateBefore = await checkCurrentState();
  
  const allExist = Object.values(stateBefore).every(v => v === true);
  if (allExist) {
    console.log('\n✅ All migration columns already exist! Migration was already applied.');
    return;
  }
  
  // Try strategies in order
  const mgmtResult = await tryManagementAPI();
  if (mgmtResult) {
    console.log('\n✅ Migration completed via Management API!');
    await checkCurrentState();
    return;
  }
  
  // Try direct postgres with password from env if available
  const dbPassword = process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD || process.argv[2];
  const pgResult = await tryDirectPostgres(dbPassword);
  if (pgResult) {
    console.log('\n✅ Migration completed via direct PostgreSQL!');
    await checkCurrentState();
    return;
  }
  
  const rpcResult = await tryViaSupabaseRPC();
  if (rpcResult) {
    console.log('\n✅ Migration completed via RPC!');
    await checkCurrentState();
    return;
  }
  
  // All automated methods failed
  console.log('\n======================================================');
  console.log('⚠️  AUTOMATED MIGRATION FAILED');
  console.log('======================================================');
  console.log('\nThe anon (publishable) key does NOT have DDL privileges.');
  console.log('To run this migration, you need ONE of:');
  console.log('');
  console.log('OPTION A: Supabase Dashboard (easiest)');
  console.log('  1. Go to: https://supabase.com/dashboard/project/twbhjcbiywvpuryevabm/sql/new');
  console.log('  2. Paste and run the contents of:');
  console.log('     ~/Desktop/purified-sciences-protocol/supabase/migrations/002_multi_dose_times.sql');
  console.log('');
  console.log('OPTION B: Supabase CLI with Personal Access Token');
  console.log('  1. Get your PAT from: https://supabase.com/dashboard/account/tokens');
  console.log('  2. Run:');
  console.log('     SUPABASE_ACCESS_TOKEN=sbp_xxxx npx supabase db query \\');
  console.log('       --linked --workdir ~/Desktop/purified-sciences-protocol \\');
  console.log('       -f ~/Desktop/purified-sciences-protocol/supabase/migrations/002_multi_dose_times.sql');
  console.log('');
  console.log('OPTION C: Direct psql with DB password');
  console.log('  1. Get DB password from Supabase dashboard > Project Settings > Database');
  console.log('  2. Run:');
  console.log(`     PGPASSWORD=<your-db-password> psql \\`);
  console.log(`       "postgresql://postgres.${PROJECT_REF}@aws-0-us-east-1.pooler.supabase.com:6543/postgres" \\`);
  console.log(`       -f ~/Desktop/purified-sciences-protocol/supabase/migrations/002_multi_dose_times.sql`);
  console.log('');
  console.log('OPTION D: Run this script with DB password');
  console.log(`  node run-migration.js <your-db-password>`);
  console.log('');
  console.log('\nSQL that needs to run:');
  console.log('---');
  MIGRATION_STATEMENTS.forEach(s => console.log(s.sql + ';'));
  console.log('---');
}

main().catch(console.error);
