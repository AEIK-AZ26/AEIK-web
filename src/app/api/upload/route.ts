import { NextResponse } from 'next/server';
import { requireEditor } from '@/lib/editorAuth';
import { connectToDatabase } from '@/lib/mongodb';
import { MediaAssetModel } from '@/models/MediaAsset';

// imgbb açarı varsa şəkillər oraya yüklənir (.env.local və ya Vercel env).
const IMGBB_KEY = (process.env.IMGBB_API_KEY || '').trim();
const MAX_BYTES = 8 * 1024 * 1024;
// Açar olmadıqda şəkil MongoDB-də saxlanılır. Serverless funksiyaların
// cavab limiti 4.5 MB olduğu üçün daxili saxlama həddi daha kiçikdir.
const MAX_STORED_BYTES = 3.5 * 1024 * 1024;
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

async function saveToImgbb(buffer: Buffer, name: string) {
  const payload = new FormData();
  payload.append('image', buffer.toString('base64'));
  payload.append('name', name);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`, {
    method: 'POST',
    // imgbb Node/undici sorğularını bloklayır — brauzer User-Agent tələb olunur.
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
      Accept: 'application/json',
    },
    body: payload,
    signal: AbortSignal.timeout(30_000),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    return { ok: false as const, error: json?.error?.message || 'imgbb yükləməsi alınmadı.' };
  }

  return {
    ok: true as const,
    url: json.data.url as string,
    displayUrl: json.data.display_url as string | undefined,
    thumb: json.data.thumb?.url as string | undefined,
    deleteUrl: json.data.delete_url as string | undefined,
  };
}

/** Şəkli bazada saxlayır və `/api/media/<id>` ünvanını qaytarır. */
async function saveToDatabase(buffer: Buffer, mime: string, name: string) {
  const conn = await connectToDatabase();
  if (!conn) return null;

  const asset = await MediaAssetModel.create({ name, mime, size: buffer.length, data: buffer });
  return `/api/media/${asset._id.toString()}`;
}

export async function POST(req: Request) {
  const guard = requireEditor(req);
  if (guard.response) return guard.response;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Form məlumatı oxunmadı.' }, { status: 400 });
  }

  const file = form.get('image');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Şəkil faylı tələb olunur.' }, { status: 400 });
  }
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: 'Yalnız PNG, JPEG, WEBP və GIF şəkilləri dəstəklənir.' }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Şəkil 8 MB-dan böyük olmamalıdır.' }, { status: 413 });
  }

  const name = String(form.get('name') || file.name || 'aeik').replace(/\.[^.]+$/, '').slice(0, 60);
  const buffer = Buffer.from(await file.arrayBuffer());

  // 1) imgbb açarı varsa — xarici yükləmə.
  let imgbbError = '';
  if (IMGBB_KEY) {
    try {
      const uploaded = await saveToImgbb(buffer, name);
      if (uploaded.ok) {
        return NextResponse.json({
          success: true,
          url: uploaded.url,
          displayUrl: uploaded.displayUrl,
          thumb: uploaded.thumb,
          deleteUrl: uploaded.deleteUrl,
          size: buffer.length,
          storage: 'imgbb',
        });
      }
      imgbbError = uploaded.error;
      console.error('imgbb upload error:', uploaded.error);
    } catch (error: any) {
      imgbbError = error?.message || 'Şəkil yüklənərkən xəta baş verdi.';
      console.error('imgbb upload error:', error);
    }
  }

  // 2) imgbb olmadıqda / alınmadıqda — daxili saxlama.
  if (buffer.length > MAX_STORED_BYTES) {
    return NextResponse.json(
      {
        error: `imgbb açarı təyin edilmədiyi üçün şəkil daxili anbarda saxlanılır; hədd ${Math.round(
          MAX_STORED_BYTES / (1024 * 1024)
        )} MB-dır. Şəkli kiçildin.`,
      },
      { status: 413 }
    );
  }

  try {
    const url = await saveToDatabase(buffer, file.type, name);
    if (!url) {
      return NextResponse.json(
        {
          error:
            'Şəkil saxlanıla bilmədi: nə imgbb açarı, nə də verilənlər bazası əlçatandır. IMGBB_API_KEY və ya MONGODB_URI dəyişənini yoxlayın.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      url,
      displayUrl: url,
      size: buffer.length,
      storage: 'mongodb',
      warning: imgbbError ? `imgbb xətası: ${imgbbError}` : undefined,
    });
  } catch (error: any) {
    console.error('Upload storage error:', error);
    return NextResponse.json(
      { error: error?.message || 'Şəkil yüklənərkən xəta baş verdi.' },
      { status: 502 }
    );
  }
}
