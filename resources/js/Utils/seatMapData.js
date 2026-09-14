/**
 * Normalize trip seat records for the shared SeatMap component.
 */
export function normalizeTripSeats(source) {
    const list = Array.isArray(source)
        ? source
        : source?.trip_seats || source?.tripSeats || [];

    return [...list]
        .map((ts) => ({
            id: ts.id,
            seat_number: String(ts.seat_no || ts.seat_number || ts.seatNumber || ''),
            status: ts.status || 'free',
            seat_type: ts.seat_metadata?.type || ts.seat_type || 'standard',
            price: ts.seat_metadata?.price ?? ts.price ?? 0,
            passenger_gender: ts.passenger_gender || null,
            seat_metadata: ts.seat_metadata || {},
            is_accessible: ts.seat_metadata?.type === 'accessible' || ts.seat_type === 'accessible',
        }))
        .sort((a, b) => Number(a.seat_number) - Number(b.seat_number));
}

/**
 * Build a preview seat list while creating/editing a trip (before trip_seats exist).
 */
export function buildPreviewSeatList(totalSeats, seatConfig = {}, basePrice = 0) {
    const total = Number(totalSeats) || 0;

    return Array.from({ length: total }, (_, idx) => {
        const num = idx + 1;
        const config = seatConfig?.[num] || {};

        return {
            id: num,
            seat_number: String(num),
            status: config.status || 'free',
            seat_type: config.type || 'standard',
            price: config.price || basePrice || 0,
        };
    });
}

/**
 * Collect seat numbers booked on a booking (single or batch).
 */
export function collectBookedSeatNumbers(booking, groupBookings = []) {
    const numbers = new Set();

    const add = (value) => {
        if (value != null && value !== '') {
            numbers.add(String(value));
        }
    };

    const seatDetails = booking?.booking_metadata?.seat_details;
    if (Array.isArray(seatDetails)) {
        seatDetails.forEach((detail) => add(detail.seat_number || detail.seat_no));
    }

    add(booking?.tripSeat?.seat_no);
    add(booking?.trip_seat?.seat_no);
    add(booking?.seat_display);
    add(booking?.seat?.seat_number);
    add(booking?.seat?.seat_no);

    groupBookings.forEach((item) => {
        add(item?.tripSeat?.seat_no);
        add(item?.seat_display);
        add(item?.seat?.seat_number);
        add(item?.seat?.seat_no);
    });

    return [...numbers];
}

export function resolveBusTypeFromTrip(trip) {
    return trip?.bus_type || trip?.vehicle?.bus_type || trip?.vehicle?.type || undefined;
}
