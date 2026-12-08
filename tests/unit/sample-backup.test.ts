import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateBackupText } from '../../src/domain/backup';

describe('docs/portfolio/sample-backup.json', () => {
  it('기존 backup schema + 참조 무결성을 통과한다', () => {
    const r = validateBackupText(readFileSync('docs/portfolio/sample-backup.json', 'utf8'));
    expect(r.ok).toBe(true);
  });
});
