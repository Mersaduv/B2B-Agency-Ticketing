import React from 'react';
import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';

export default function ManifestSimple({ trip }) {
    console.log('Manifest loaded with trip:', trip);

    return (
        <TransportOperatorLayout>
            <Head title="تست مانیفست" />
            
            <div className="container mx-auto p-6" dir="rtl">
                <div className="bg-white rounded-lg shadow p-6">
                    <h1 className="text-3xl font-bold mb-4">صفحه تست مانیفست</h1>
                    
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                        <strong className="font-bold">موفق!</strong>
                        <span className="block sm:inline"> صفحه مانیفست بارگذاری شد.</span>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <strong>Trip ID:</strong> {trip?.id || 'نامشخص'}
                        </div>
                        <div>
                            <strong>Trip Code:</strong> {trip?.trip_code || 'نامشخص'}
                        </div>
                        <div>
                            <strong>تعداد Bookings:</strong> {trip?.bookings?.length || 0}
                        </div>
                        <div>
                            <strong>Route:</strong> {JSON.stringify(trip?.route) || 'ندارد'}
                        </div>
                    </div>

                    <div className="mt-6">
                        <pre className="bg-gray-100 p-4 rounded overflow-auto">
                            {JSON.stringify(trip, null, 2)}
                        </pre>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}
