import request from 'supertest';
import { createApp } from '../src/app';
import { sanitizeCsvCell, toCsv } from '../src/modules/admin/admin.routes';

describe('Admin Portal Security & CSV Sanitization (P6)', () => {
  it('neutralizes spreadsheet formula injection in CSV export', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe("'=CMD|\"\"/C calc\"\"!A0".replace(/^'/, "\"'") + '"');
    expect(sanitizeCsvCell('+1234')).toBe("'+1234");
    expect(sanitizeCsvCell('-SUM(A1:A5)')).toBe("'-SUM(A1:A5)");
    expect(sanitizeCsvCell('@evil')).toBe("'@evil");
    expect(sanitizeCsvCell('Normal Name')).toBe('Normal Name');

    const csv = toCsv(['name', 'note'], [{ name: 'Minh', note: '=HYPERLINK("http://evil")' }]);
    expect(csv.split('\n')[1]).toContain("'=HYPERLINK");
  });

  it('rejects unauthenticated access to /api/v1/admin/dashboard with 401', async () => {
    const app = createApp({ checkDb: async () => true });
    const res = await request(app).get('/api/v1/admin/dashboard');
    expect(res.status).toBe(401);
  });
});
