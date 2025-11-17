import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import SeatMap from '@/Components/SeatMap';
import { Settings, Save, ArrowLeft } from 'lucide-react';

export default function TripSeatMap({ trip }) {
    const [seats, setSeats] = useState(() => {
        const list = (trip?.trip_seats || trip?.tripSeats || []).map((ts) => {
            const md = ts.seat_metadata || ts.seatMetadata || {};
            return {
                id: ts.id,
                seat_number: String(ts.seat_no || ts.seat_number || ts.seatNumber || ''),
                status: ts.status || 'free',
                seat_type: md.type || 'standard',
                seat_position: md.position || 'middle',
                price: md.price ?? trip?.base_price ?? 0,
            };
        });
        return list.sort((a,b) => Number(a.seat_number) - Number(b.seat_number));
    });
    const [editingSeat, setEditingSeat] = useState(null);
    const [saving, setSaving] = useState(false);

    const selectedSeats = useMemo(() => {
        if (!editingSeat) return [];
        return seats.filter(s => Number(s.seat_number) === Number(editingSeat));
    }, [editingSeat, seats]);

    const updateEditingSeat = (patch) => {
        setSeats(prev => prev.map(s => {
            if (Number(s.seat_number) === Number(editingSeat)) {
                return { ...s, ...patch };
            }
            return s;
        }));
    };

    const saveChanges = async () => {
        try {
            setSaving(true);
            const payload = {
                seats: seats.map(s => ({
                    id: s.id,
                    status: s.status,
                    price: Number(s.price) || 0,
                })),
            };

            await fetch(`/transport/trips/${trip.id}/seat-map`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify(payload),
            });

            // Reload to reflect counters
            router.visit(`/transport/trips/${trip.id}/seat-map`);
        } catch (e) {
            console.error('Failed to save seat map', e);
            alert('خطا در ذخیره تغییرات صندلی‌ها');
        } finally {
            setSaving(false);
        }
    };

    return (
        <TransportOperatorLayout title={`نقشه صندلی سفر ${trip?.trip_code || trip?.id}` }>
            <Head title="نقشه صندلی‌ها" />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3 space-x-reverse">
                        <Link href={route('transport.trips.upcoming')} className="inline-flex items-center px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50">
                            <ArrowLeft className="w-4 h-4 ml-2" /> بازگشت
                        </Link>
                        <div className="flex items-center">
                            <Settings className="w-5 h-5 ml-2 text-blue-600" />
                            <h1 className="text-lg font-semibold text-gray-900">مدیریت صندلی‌ها</h1>
                        </div>
                    </div>

                    <button
                        onClick={saveChanges}
                        disabled={saving}
                        className={`inline-flex items-center px-4 py-2 rounded-lg text-white ${saving ? 'bg-blue-300' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        <Save className="w-4 h-4 ml-2" /> {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                    </button>
                </div>

                <div className="grid grid-cols-12 gap-6">
                    <div className="col-span-12 lg:col-span-8">
                        <div className="bg-white rounded-xl border border-gray-200 p-4">
                            <SeatMap
                                seatList={seats}
                                selectedSeats={selectedSeats}
                                onSelectSeat={(seat) => setEditingSeat(seat.seat_number)}
                                ignoreAvailability={true}
                            />
                        </div>
                    </div>
                    <div className="col-span-12 lg:col-span-4">
                        <div className="bg-white rounded-xl border border-gray-200 p-4">
                            <h3 className="text-sm font-semibold text-gray-800 mb-4">تنظیمات صندلی {editingSeat || ''}</h3>
                            {editingSeat ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">قیمت (افغانی)</label>
                                        <input
                                            type="number"
                                            value={seats.find(s => Number(s.seat_number) === Number(editingSeat))?.price ?? ''}
                                            onChange={(e) => updateEditingSeat({ price: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                        <select
                                            value={seats.find(s => Number(s.seat_number) === Number(editingSeat))?.status ?? 'free'}
                                            onChange={(e) => updateEditingSeat({ status: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="free">آزاد</option>
                                            <option value="blocked">مسدود</option>
                                        </select>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-sm text-gray-500">یک صندلی را از نقشه انتخاب کنید.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}


