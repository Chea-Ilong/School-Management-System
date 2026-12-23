import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRows } from '../src/shared/utils/filterRows.js';

test('filterRows keeps rows that match exact filter values', () => {
  const rows = [
    { id: '1', role: 'student', class_id: 'c1' },
    { id: '2', role: 'teacher', class_id: 'c1' },
    { id: '3', role: 'student', class_id: 'c2' }
  ];

  assert.deepEqual(filterRows(rows, { role: 'student', class_id: 'c1' }), [
    { id: '1', role: 'student', class_id: 'c1' }
  ]);
});

test('filterRows ignores empty filter values', () => {
  const rows = [{ id: '1', role: 'student' }];
  assert.deepEqual(filterRows(rows, { role: '', id: undefined }), rows);
});
