#!/usr/bin/env node
//
// Bulk data populator with adjustable per-table volume.
//
// Unlike scripts/seed.mjs — a fixed, hand-written demo dataset with known logins — this
// generates a dataset of any size for load testing, pagination work, and dashboards that
// look empty against a handful of rows.
//
//   node scripts/populate.mjs --dry-run
//   node scripts/populate.mjs --profile=small
//   node scripts/populate.mjs --profile=large --scale=2
//   node scripts/populate.mjs --students=500 --classes=25 --attendanceDays=40
//   node scripts/populate.mjs --profile=small --with-logins=2
//   node scripts/populate.mjs --truncate --profile=tiny
//
// Every key in DEFAULT_SIZES is settable as --key=value or POPULATE_KEY=value.
// Run with --help for the full list.

import { supabaseAdmin } from '../src/shared/config/supabaseClient.js';
import { env } from '../src/shared/config/env.js';
import {
  buildDataset,
  resolveSizes,
  DEFAULT_SIZES,
  PROFILES,
  TRUNCATE_ORDER,
  chunk
} from './lib/dataFactory.mjs';

const BATCH_SIZE = 500;
const DEFAULT_LOGIN_PASSWORD = 'Password123!';

// --- argument parsing -------------------------------------------------------

const parseArgs = (argv) => {
  const flags = {};
  argv.forEach((arg) => {
    if (!arg.startsWith('--')) return;
    const [rawKey, rawValue] = arg.slice(2).split('=');
    flags[rawKey] = rawValue === undefined ? true : rawValue;
  });
  return flags;
};

const numeric = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const collectOverrides = (flags) => {
  const overrides = {};

  Object.keys(DEFAULT_SIZES).forEach((key) => {
    const envKey = `POPULATE_${key.replace(/([A-Z])/g, '_$1').toUpperCase()}`;
    const fromEnv = process.env[envKey];
    if (fromEnv !== undefined && numeric(fromEnv) !== null) overrides[key] = numeric(fromEnv);

    if (flags[key] !== undefined) {
      const parsed = numeric(flags[key]);
      if (parsed === null) throw new Error(`--${key} expects a number, received "${flags[key]}"`);
      overrides[key] = parsed;
    }
  });

  // Reject typos rather than silently ignoring them — a mistyped --studnets=500 that
  // quietly populates the default 120 students is worse than an error.
  const known = new Set([
    ...Object.keys(DEFAULT_SIZES),
    'profile', 'scale', 'seed', 'dry-run', 'truncate', 'yes', 'help', 'with-logins',
    'login-password', 'quiet'
  ]);
  const unknown = Object.keys(flags).filter((key) => !known.has(key));
  if (unknown.length) {
    throw new Error(`unknown option(s): ${unknown.map((k) => `--${k}`).join(', ')}\nRun --help for the list.`);
  }

  return overrides;
};

const printHelp = () => {
  const keys = Object.keys(DEFAULT_SIZES);
  const width = Math.max(...keys.map((k) => k.length));

  console.log(`
Populate the database with generated data.

Usage: node scripts/populate.mjs [options]

Options:
  --profile=<name>       ${Object.keys(PROFILES).join(' | ')}   (default: medium)
  --scale=<n>            Multiply every count in the profile (rates are unaffected)
  --seed=<n>             PRNG seed; the same seed yields the same dataset (default: 1)
  --with-logins=<n>      Create real Supabase Auth logins for n users per role (default: 0)
  --login-password=<s>   Password for those logins (default: ${DEFAULT_LOGIN_PASSWORD})
  --truncate             Delete existing rows before inserting (destructive)
  --yes                  Skip the confirmation prompt for --truncate
  --dry-run              Print the plan and exit without writing
  --quiet                Only print the final summary
  --help                 Show this message

Per-table sizes (all settable as --key=value or POPULATE_KEY=value):
${keys.map((k) => `  --${k.padEnd(width)}  default ${DEFAULT_SIZES[k]}`).join('\n')}

Notes:
  * Counts ending in "Rate" are probabilities between 0 and 1.
  * "*Per*" keys multiply against their parent, so studentsPerClass x classes drives
    enrollment volume, and enrollments in turn drive attendance and submissions.
  * Generated users get a synthetic auth_user_id and cannot log in. Use --with-logins
    to create real Supabase Auth accounts for a sample of them.
`);
};

// --- database helpers -------------------------------------------------------

const insertRows = async (table, rows, { quiet }) => {
  if (!rows.length) return 0;

  let inserted = 0;
  for (const batch of chunk(rows, BATCH_SIZE)) {
    const { error } = await supabaseAdmin.from(table).insert(batch);
    if (error) {
      throw new Error(`insert into ${table} failed after ${inserted} rows: ${error.message}`);
    }
    inserted += batch.length;
    if (!quiet && rows.length > BATCH_SIZE) {
      process.stdout.write(`\r  ${table}: ${inserted}/${rows.length}`);
    }
  }

  if (!quiet && rows.length > BATCH_SIZE) process.stdout.write('\r');
  return inserted;
};

const truncateAll = async ({ quiet }) => {
  for (const table of TRUNCATE_ORDER) {
    // PostgREST requires a filter on delete; this matches every row.
    const { error } = await supabaseAdmin.from(table).delete().not('created_at', 'is', null);
    if (error && !/does not exist/i.test(error.message)) {
      throw new Error(`truncate ${table} failed: ${error.message}`);
    }
    if (!quiet) console.log(`  cleared ${table}`);
  }
};

const createLogins = async (dataset, perRole, password, { quiet }) => {
  const byRole = { admin: [], teacher: [], student: [], parent: [] };
  dataset.tables.users.forEach((user) => {
    if (byRole[user.role] && byRole[user.role].length < perRole) byRole[user.role].push(user);
  });

  const created = [];
  for (const [role, roleUsers] of Object.entries(byRole)) {
    for (const user of roleUsers) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: user.full_name, role }
      });

      if (error) {
        console.warn(`  ! could not create login for ${user.email}: ${error.message}`);
        continue;
      }

      // Point the application row at the real auth user so the account can sign in.
      user.auth_user_id = data.user.id;
      created.push({ role, email: user.email, password });
      if (!quiet) console.log(`  login ready: ${user.email} (${role})`);
    }
  }

  return created;
};

// --- main -------------------------------------------------------------------

const main = async () => {
  const flags = parseArgs(process.argv.slice(2));

  if (flags.help) {
    printHelp();
    return;
  }

  const quiet = Boolean(flags.quiet);
  const dryRun = Boolean(flags['dry-run']);
  const profile = typeof flags.profile === 'string' ? flags.profile : 'medium';

  if (!PROFILES[profile]) {
    throw new Error(`unknown profile "${profile}". Choose one of: ${Object.keys(PROFILES).join(', ')}`);
  }

  const scale = flags.scale !== undefined ? numeric(flags.scale) : 1;
  if (scale === null || scale <= 0) throw new Error('--scale must be a positive number');

  const seed = flags.seed !== undefined ? numeric(flags.seed) : 1;
  if (seed === null) throw new Error('--seed must be a number');

  const sizes = resolveSizes({ profile, scale, overrides: collectOverrides(flags) });
  const dataset = buildDataset({ sizes, seed });

  const total = Object.values(dataset.stats).reduce((sum, count) => sum + count, 0);

  console.log(`\nPlan — profile "${profile}", scale ${scale}, seed ${seed}\n`);
  const width = Math.max(...Object.keys(dataset.stats).map((k) => k.length));
  Object.entries(dataset.stats).forEach(([table, count]) => {
    if (count > 0 || !quiet) console.log(`  ${table.padEnd(width)}  ${String(count).padStart(8)}`);
  });
  console.log(`  ${'TOTAL'.padEnd(width)}  ${String(total).padStart(8)} rows\n`);

  if (dryRun) {
    console.log('Dry run — nothing was written.\n');
    return;
  }

  if (env.nodeEnv === 'production' && !flags.yes) {
    throw new Error('refusing to populate a production database without --yes');
  }

  if (flags.truncate) {
    if (!flags.yes) {
      throw new Error('--truncate deletes every row in the listed tables. Re-run with --yes to confirm.');
    }
    console.log('Truncating existing data...');
    await truncateAll({ quiet });
    console.log('');
  }

  let logins = [];
  const loginCount = flags['with-logins'] !== undefined ? numeric(flags['with-logins']) : 0;
  if (loginCount) {
    console.log(`Creating ${loginCount} Supabase Auth login(s) per role...`);
    const password = typeof flags['login-password'] === 'string' ? flags['login-password'] : DEFAULT_LOGIN_PASSWORD;
    logins = await createLogins(dataset, loginCount, password, { quiet });
    console.log('');
  }

  console.log('Inserting...');
  const startedAt = Date.now();
  let written = 0;

  for (const [table, rows] of Object.entries(dataset.tables)) {
    const count = await insertRows(table, rows, { quiet });
    written += count;
    if (!quiet && count) console.log(`  ${table.padEnd(width)}  ${String(count).padStart(8)}`);
  }

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`\nDone — ${written} rows in ${seconds}s.`);

  if (logins.length) {
    console.log('\nUsable logins:');
    logins.forEach((login) => console.log(`  ${login.role.padEnd(8)} ${login.email}  /  ${login.password}`));
  } else {
    console.log('\nNo Supabase Auth accounts were created, so none of these users can sign in.');
    console.log('Re-run with --with-logins=1 (or use scripts/seed.mjs) if you need to log in.');
  }
  console.log('');
};

main().catch((error) => {
  console.error(`\npopulate failed: ${error.message}\n`);
  process.exitCode = 1;
});
