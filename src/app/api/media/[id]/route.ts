import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { MediaAssetModel } from '@/models/MediaAsset';

export const dynamic = 'force-dynamic';

/** BSON Binary / Uint8Array / Buffer — hamısını Buffer-a çevirir. */
function toBuffer(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);

  const candidate = value as {
    buffer?: Uint8Array;
    value?: (asRaw?: boolean) => Uint8Array;
  } | null;

  if (candidate?.buffer instanceof Uint8Array) return Buffer.from(candidate.buffer);
  if (typeof candidate?.value === 'function') return Buffer.from(candidate.value(true));
  return Buffer.from(value as ArrayBuffer);
}

/** GET /api/media/<id> — daxili saxlamada olan şəkli qaytarır. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ error: 'Şəkil tapılmadı.' }, { status: 404 });
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: 'Şəkil anbarı əlçatmazdır.' }, { status: 503 });
  }

  try {
    // `.lean()` BSON Binary qaytarır — şəkil baytları üçün mongoose-un
    // Buffer çevirməsindən istifadə edirik.
    const asset = await MediaAssetModel.findById(params.id).select('mime data');
    const raw = asset?.data as unknown;

    if (!raw) {
      return NextResponse.json({ error: 'Şəkil tapılmadı.' }, { status: 404 });
    }

    const body = toBuffer(raw);

    return new NextResponse(new Uint8Array(body), {
      headers: {
        'Content-Type': asset.mime || 'application/octet-stream',
        'Content-Length': String(body.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: any) {
    console.error('Media GET error:', error);
    return NextResponse.json({ error: 'Şəkil oxunmadı.' }, { status: 500 });
  }
}
