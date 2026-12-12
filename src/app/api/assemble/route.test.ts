import { describe, it, expect } from 'vitest';
import { POST } from './route';

describe('API Route: POST /api/assemble', () => {
  it('successfully assembles valid 8085 code', async () => {
    const request = new Request('http://localhost:3000/api/assemble', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'MVI A, 05H\nMVI B, 03H\nADD B\nHLT',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.bytes).toEqual([0x3e, 0x05, 0x06, 0x03, 0x80, 0x76]);
    expect(json.errors).toHaveLength(0);
    expect(json.addressMap).toBeDefined();
  });

  it('returns errors for invalid 8085 code with status 200 and success: false', async () => {
    const request = new Request('http://localhost:3000/api/assemble', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'UNKNOWN_OPCODE A, B\nHLT',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.success).toBe(false);
    expect(json.errors.length).toBeGreaterThan(0);
    expect(json.errors[0]?.message).toContain('UNKNOWN_OPCODE');
  });

  it('handles empty source or missing body gracefully', async () => {
    const request = new Request('http://localhost:3000/api/assemble', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.bytes).toEqual([]);
  });

  it('handles invalid JSON body with status 400', async () => {
    const request = new Request('http://localhost:3000/api/assemble', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json-text',
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const json = await response.json();
    expect(json.success).toBe(false);
    expect(json.errors[0]?.message).toContain('Server assembly error');
  });
});
