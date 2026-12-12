import { NextResponse } from 'next/server';
import { assemble } from '@/lib/emulator/assembler';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const source = typeof body?.source === 'string' ? body.source : '';

    const result = assemble(source);

    const jsonResponse = {
      success: result.success,
      startAddress: result.startAddress ?? 0,
      bytes: result.bytes ? Array.from(result.bytes) : [],
      placedChunks: result.placedChunks ?? [],
      addressMap: result.addressMap ?? [],
      symbols: result.symbols ?? {},
      errors: result.errors,
    };

    return NextResponse.json(jsonResponse);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown server error during assembly';
    return NextResponse.json(
      {
        success: false,
        errors: [{ line: 1, message: `Server assembly error: ${message}` }],
      },
      { status: 400 }
    );
  }
}
