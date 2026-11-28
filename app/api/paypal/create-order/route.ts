import { NextRequest, NextResponse } from 'next/server';
import { CATALOG } from '@/lib/catalog';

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
    const { items } = (await req.json()) as {
      items: { id: string; license: 'standard' | 'commercial' }[];
    };

    if (!items?.length) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Calculate authoritative total from server catalog
    let total = 0;
    for (const item of items) {
      const clip = CATALOG.find((c) => c.id === item.id);
      if (!clip) return NextResponse.json({ error: `Invalid item: ${item.id}` }, { status: 400 });
      total += item.license === 'commercial' ? clip.commercialPrice : clip.standardPrice;
    }

    const accessToken = await getPayPalAccessToken();
    const orderRes = await fetch(`${process.env.PAYPAL_API_BASE}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: 'USD',
              value: total.toFixed(2),
            },
            description: `SonicVault Audio License (${items.length} item${items.length > 1 ? 's' : ''})`,
          },
        ],
      }),
    });

    const orderData = await orderRes.json();
    return NextResponse.json({ id: orderData.id });
  } catch (err) {
    console.error('Create order failed:', err);
    return NextResponse.json({ error: 'Failed to create PayPal order' }, { status: 500 });
  }
}