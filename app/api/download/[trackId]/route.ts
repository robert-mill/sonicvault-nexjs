import { NextRequest, NextResponse } from 'next/server';
import { Readable } from 'stream';
import { CATALOG } from '@/lib/catalog';
import { verifyDownloadToken } from '@/lib/tokens';
import { getDriveClient } from '@/lib/googleDrive';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await params;
  const token = req.nextUrl.searchParams.get('token');

  if (!token || !verifyDownloadToken(token, trackId)) {
    return NextResponse.json({ error: 'Invalid or expired download link' }, { status: 403 });
  }

  const clip = CATALOG.find((c) => c.id === trackId);
  if (!clip) {
    return NextResponse.json({ error: 'Audio track not found' }, { status: 404 });
  }

  try {
    const drive = getDriveClient();
    const driveRes = await drive.files.get(
      { fileId: clip.driveFileId, alt: 'media' },
      { responseType: 'stream' }
    );

    // Convert Node.js Readable stream to Web ReadableStream for NextResponse
    const webStream = Readable.toWeb(driveRes.data as Readable) as ReadableStream;

    return new NextResponse(webStream, {
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Disposition': `attachment; filename="${clip.fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Google Drive proxy stream failed:', err);
    return NextResponse.json({ error: 'Failed to fetch master audio file' }, { status: 502 });
  }
}