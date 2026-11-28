'use client';

import React, { useState, useRef } from 'react';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { Play, Pause, ShoppingCart, Download, Lock, CheckCircle2, Trash2 } from 'lucide-react';
import type { AudioClip } from '@/lib/catalog';

type PublicClip = Omit<AudioClip, 'driveFileId'>;

interface CartItem {
  clip: PublicClip;
  license: 'standard' | 'commercial';
}

interface UnlockedDownload {
  trackId: string;
  title: string;
  fileName: string;
  downloadUrl: string;
}

export default function SonicVaultStore({ clips }: { clips: PublicClip[] }) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedLicense, setSelectedLicense] = useState<Record<string, 'standard' | 'commercial'>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [unlocked, setUnlocked] = useState<UnlockedDownload[]>([]);
  const [activeTab, setActiveTab] = useState<'store' | 'vault'>('store');
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Synthesize instant Web Audio preview without exposing master Google Drive file
  const togglePreview = (clip: PublicClip) => {
    if (playingId === clip.id) {
      audioCtxRef.current?.close();
      setPlayingId(null);
      return;
    }

    audioCtxRef.current?.close();
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = clip.category === 'Sound FX' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(clip.category === 'Sound FX' ? 140 : 261.63, ctx.currentTime);
    if (clip.category === 'Sound FX') {
      osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 1.5);
    }

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.5);

    setPlayingId(clip.id);
    osc.onended = () => setPlayingId(null);
  };

  const addToCart = (clip: PublicClip) => {
    const license = selectedLicense[clip.id] || 'standard';
    setCart((prev) => {
      const filtered = prev.filter((item) => item.clip.id !== clip.id);
      return [...filtered, { clip, license }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.clip.id !== id));
  };

  const cartTotal = cart.reduce(
    (sum, item) =>
      sum + (item.license === 'commercial' ? item.clip.commercialPrice : item.clip.standardPrice),
    0
  );

  return (
    <PayPalScriptProvider
      options={{
        clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || 'sb',
        currency: 'USD',
      }}
    >
      <div className="min-h-screen bg-slate-950 text-slate-100">
        {/* Top Navigation */}
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
              <span className="h-3 w-3 rounded-full bg-indigo-500 animate-pulse" />
              SonicVault <span className="text-xs font-normal text-slate-400">Next.js Edition</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('store')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition £{
                  activeTab === 'store'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Audio Store
              </button>
              <button
                onClick={() => setActiveTab('vault')}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition £{
                  activeTab === 'vault'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Download className="w-4 h-4" />
                My Vault ({unlocked.length})
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Columns: Audio Storefront OR Unlocked Vault */}
          <div className="lg:col-span-2 space-y-4">
            {activeTab === 'store' ? (
              <>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold">Royalty-Free Master Clips</h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Stream previews instantly. High-resolution 24-bit WAV masters remain locked on
                    Google Drive until PayPal verifies payment.
                  </p>
                </div>

                {clips.map((clip) => {
                  const currentLicense = selectedLicense[clip.id] || 'standard';
                  const price =
                    currentLicense === 'commercial' ? clip.commercialPrice : clip.standardPrice;
                  const isPlaying = playingId === clip.id;

                  return (
                    <div
                      key={clip.id}
                      className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => togglePreview(clip)}
                          className="h-12 w-12 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center shrink-0 transition"
                          aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        >
                          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                        </button>

                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="font-semibold text-base">{clip.title}</h2>
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {clip.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Duration: {clip.duration} {clip.bpm ? `• £{clip.bpm} BPM` : ''} • 24-bit WAV
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                        <select
                          value={currentLicense}
                          onChange={(e) =>
                            setSelectedLicense((prev) => ({
                              ...prev,
                              [clip.id]: e.target.value as 'standard' | 'commercial',
                            }))
                          }
                          className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                        >
                          <option value="standard">Standard (£{clip.standardPrice})</option>
                          <option value="commercial">Commercial (£{clip.commercialPrice})</option>
                        </select>

                        <button
                          onClick={() => addToCart(clip)}
                          className="bg-slate-100 text-slate-900 hover:bg-white font-semibold text-xs px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          Add £{price.toFixed(2)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Unlocked Master Downloads
                </h2>
                <p className="text-sm text-slate-400 mt-1 mb-6">
                  Each link below carries an HMAC-signed token authorized to stream your master file
                  from private Google Drive storage.
                </p>

                {unlocked.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 text-sm border border-dashed border-slate-800 rounded-lg">
                    No purchased clips yet. Complete a PayPal checkout to unlock master downloads.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {unlocked.map((item) => (
                      <div
                        key={item.trackId}
                        className="flex items-center justify-between bg-slate-950 border border-slate-800 p-4 rounded-lg"
                      >
                        <div>
                          <div className="font-medium text-sm">{item.title}</div>
                          <div className="text-xs text-slate-400">{item.fileName}</div>
                        </div>
                        <a
                          href={item.downloadUrl}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
                        >
                          <Download className="w-4 h-4" />
                          Download WAV
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Cart & PayPal Checkout */}
          <aside className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-fit sticky top-24">
            <h2 className="font-bold text-lg flex items-center gap-2 mb-4">
              <ShoppingCart className="w-5 h-5 text-indigo-400" />
              License Cart
            </h2>

            {cart.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                Select a clip from the catalog to begin checkout.
              </p>
            ) : (
              <>
                <div className="space-y-3 mb-5">
                  {cart.map(({ clip, license }) => {
                    const price =
                      license === 'commercial' ? clip.commercialPrice : clip.standardPrice;
                    return (
                      <div
                        key={clip.id}
                        className="flex items-center justify-between text-sm bg-slate-950 p-3 rounded-lg border border-slate-800"
                      >
                        <div>
                          <div className="font-medium">{clip.title}</div>
                          <div className="text-xs text-slate-400 capitalize">{license} License</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold">£{price.toFixed(2)}</span>
                          <button
                            onClick={() => removeFromCart(clip.id)}
                            className="text-slate-500 hover:text-rose-400"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-800 pt-4 mb-5 flex justify-between font-bold text-base">
                  <span>Total (GDP)</span>
                  <span>£{cartTotal.toFixed(2)}</span>
                </div>

                {/* Official PayPal Smart Payment Buttons */}
                <PayPalButtons
                  style={{ layout: 'vertical', shape: 'rect', label: 'paypal' }}
                  forceReRender={[cartTotal]}
                  createOrder={async () => {
                    const res = await fetch('/api/paypal/create-order', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        items: cart.map((c) => ({ id: c.clip.id, license: c.license })),
                      }),
                    });
                    const data = await res.json();
                    return data.id;
                  }}
                  onApprove={async (data) => {
                    const res = await fetch('/api/paypal/capture-order', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        orderID: data.orderID,
                        trackIds: cart.map((c) => c.clip.id),
                      }),
                    });
                    const capture = await res.json();

                    if (capture.status === 'COMPLETED') {
                      const newDownloads: UnlockedDownload[] = capture.downloads.map(
                        (d: { trackId: string; downloadUrl: string }) => {
                          const meta = clips.find((c) => c.id === d.trackId)!;
                          return {
                            trackId: d.trackId,
                            title: meta.title,
                            fileName: meta.fileName,
                            downloadUrl: d.downloadUrl,
                          };
                        }
                      );
                      setUnlocked((prev) => [...prev, ...newDownloads]);
                      setCart([]);
                      setActiveTab('vault');
                    }
                  }}
                />
              </>
            )}

            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Master files are never publicly shared on Google Drive; delivered via server stream.
            </div>
          </aside>
        </main>
      </div>
    </PayPalScriptProvider>
  );
}