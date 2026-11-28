import { NextRequest, NextResponse } from 'next/server';
import { signDownloadToken } from '@/lib/tokens';

async function getPayPalAccessToken() {
  const auth = Buffer.from(
    `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64');

  const res = await fetch(`${process.env.PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await res.json();
  return data.access_token;
}

export async function POST(req: NextRequest) {
  try {
    const { orderID, trackIds } = (await req.json()) as {
      orderID: string;
      trackIds: string[];
    };

    const accessToken = await getPayPalAccessToken();
    const captureRes = await fetch(
      `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${orderID}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const captureData = await captureRes.json();

    if (captureData.status !== 'COMPLETED') {
      return NextResponse.json({ error: 'Payment not completed' }, { status: 402 });
    }

    // Mint 1-hour signed download tokens for every purchased clip
    const downloads = trackIds.map((trackId) => ({
      trackId,
      downloadUrl: `/api/download/${trackId}?token=${signDownloadToken(trackId, orderID)}`,
    }));

    return NextResponse.json({
      status: 'COMPLETED',
      orderId: orderID,
      downloads,
    });
  } catch (err) {
    console.error('Capture order failed:', err);
    return NextResponse.json({ error: 'Failed to capture payment' }, { status: 500 });
  }
}