import React, { useMemo } from 'react';
import { CheckCircle, AlertCircle } from 'lucide-react';

/**
 * Props:
 *  - seatList: [{ id, seat_number: "1", status, price, ... }, ...]
 *  - onSelectSeat: function
 *  - selectedSeats: array of selected seat objects (for multiple selection)
 *  - selectedSeat: object (backward compatibility, will use selectedSeats if available)
 *  - className: string
 *
 * Fix:
 *  - compute max used column from positionedSeats and set grid columns to that.
 *  - no extra empty slots shown beyond needed.
 *  - supports multiple seat selection
 */

const blockWidth = 9; // 9 columns total (4 left + 1 aisle + 4 right)
const visualRowHeight = 64;
const aisleHeight = 36;
const blockHeight = 4;      // row1, row2, spacer, row3
const minColWidth = 56;

const positionsTemplate = [
  // row 1 - 4 columns on left, aisle (col 5), 4 columns on right
  { slotIndex: 0, col: 1, row: 1 },
  { slotIndex: 1, col: 2, row: 1 },
  { slotIndex: 2, col: 3, row: 1 },
  { slotIndex: 3, col: 4, row: 1 },
  { slotIndex: 4, col: 6, row: 1 },
  { slotIndex: 5, col: 7, row: 1 },
  { slotIndex: 6, col: 8, row: 1 },
  { slotIndex: 7, col: 9, row: 1 },

  // row 2 - 4 columns on left, aisle (col 5), 4 columns on right
  { slotIndex: 8, col: 1, row: 2 },
  { slotIndex: 9, col: 2, row: 2 },
  { slotIndex: 10, col: 3, row: 2 },
  { slotIndex: 11, col: 4, row: 2 },
  { slotIndex: 12, col: 6, row: 2 },
  { slotIndex: 13, col: 7, row: 2 },
  { slotIndex: 14, col: 8, row: 2 },
  { slotIndex: 15, col: 9, row: 2 },

  // row 3 (visual row 4) - All 9 columns filled including aisle (col 5)
  { slotIndex: 16, col: 1, row: 4 },
  { slotIndex: 17, col: 2, row: 4 },
  { slotIndex: 18, col: 3, row: 4 },
  { slotIndex: 19, col: 4, row: 4 },
  { slotIndex: 20, col: 5, row: 4 },
  { slotIndex: 21, col: 6, row: 4 },
  { slotIndex: 22, col: 7, row: 4 },
  { slotIndex: 23, col: 8, row: 4 },
  { slotIndex: 24, col: 9, row: 4 }
];

const blueSet = new Set([1,2,3,4,9,13,17,25]);
const pinkSet = new Set([5,6,7,8,10,11,12,14,15,16,18,19,20,21,22,23,24]);
function colorClassByNumber(n){
  if(blueSet.has(n)) return 'bg-blue-200 border-blue-500';
  if(pinkSet.has(n)) return 'bg-pink-200 border-pink-500';
  return 'bg-white border-gray-300';
}

export default function SeatMap({
  seatList = [],
  onSelectSeat = () => {},
  selectedSeats = null, // New: array for multiple selection
  selectedSeat = null,  // Legacy: single seat selection (backward compatibility)
  className = ""
}) {
  // Use selectedSeats if available, otherwise fall back to selectedSeat for backward compatibility
  const currentSelectedSeats = selectedSeats || (selectedSeat ? [selectedSeat] : []);
  const seatsSorted = useMemo(() => {
    return [...seatList].sort((a,b) => Number(a.seat_number) - Number(b.seat_number));
  }, [seatList]);

  const totalSeats = seatsSorted.length;
  const slotsPerBlock = positionsTemplate.length;
  const blocksNeeded = Math.max(1, Math.ceil(totalSeats / slotsPerBlock));

  // column-major ordering of template
  const orderedTemplate = useMemo(() => {
    return [...positionsTemplate].sort((a,b) => {
      if(a.col !== b.col) return a.col - b.col;
      return a.row - b.row;
    });
  }, []);

  // full positions by repeating template (but we will only use as many positions as seats)
  const fullPositions = useMemo(() => {
    const arr = [];
    for(let block = 0; block < blocksNeeded; block++){
      const colOffset = block * blockWidth;
      for(const t of orderedTemplate){
        arr.push({
          col: t.col + colOffset,
          row: t.row,
          templateIndex: t.slotIndex
        });
      }
    }
    return arr;
  }, [blocksNeeded, orderedTemplate]);

  // map seats -> positions (only first totalSeats positions used)
  const positionedSeats = useMemo(() => {
    const map = [];
    for(let i = 0; i < totalSeats; i++){
      const seat = seatsSorted[i];
      const pos = fullPositions[i];
      if(!pos) break;
      map.push({
        ...seat,
        _gridCol: pos.col,
        _gridRow: pos.row
      });
    }
    return map;
  }, [seatsSorted, fullPositions, totalSeats]);

  // اگر هیچ صندلی‌ای نیست، گرید خالی نمایش بده
  if(positionedSeats.length === 0){
    return <div className="p-4 text-center text-sm text-gray-500">صندلی‌ای وجود ندارد.</div>;
  }

  // مهم: فقط ستون‌هایی که واقعاً استفاده شده‌اند را در نظر بگیر
  const maxUsedCol = Math.max(...positionedSeats.map(s => s._gridCol));
  const minUsedCol = Math.min(...positionedSeats.map(s => s._gridCol));
  // اگر بخواهی گرید را center کنی و فضای سمت چپ/راست داشته باشی میشه offset داد؛ فعلاً فقط براساس maxUsedCol تنظیم می‌کنیم.
  const totalCols = maxUsedCol;
  const totalRows = blockHeight;

  const gridTemplateColumns = `repeat(${totalCols}, minmax(${minColWidth}px, 1fr))`;
  const gridTemplateRows = `${visualRowHeight}px ${visualRowHeight}px ${aisleHeight}px ${visualRowHeight}px`;

  // تابع تعیین رنگ بر اساس وضعیت صندلی
  const getSeatStatusColor = (seat) => {
    // Check if this seat is in the selected seats array
    const isSelected = currentSelectedSeats.some(selected => selected?.id === seat.id);
    if (isSelected) return 'bg-blue-500 text-white border-blue-600 shadow-lg';

    // Handle TripSeat statuses: free, hold, booked, blocked
    if (seat.status === 'free') return 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200 hover:border-green-400';
    if (seat.status === 'hold') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (seat.status === 'booked') return 'bg-red-100 text-red-800 border-red-300';
    if (seat.status === 'blocked') return 'bg-gray-100 text-gray-500 border-gray-300';

    // Legacy statuses for backward compatibility
    if (seat.status === 'available') return 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200 hover:border-green-400';
    if (seat.status === 'occupied') return 'bg-red-100 text-red-800 border-red-300';
    if (seat.status === 'reserved') return 'bg-yellow-100 text-yellow-800 border-yellow-300';

    // VIP seats
    if (seat.seat_type === 'vip' || seat.seat_type === 'premium') return 'bg-purple-100 text-purple-800 border-purple-300';

    return 'bg-gray-100 text-gray-500 border-gray-300';
  };

  // تابع تعیین آیکون وضعیت صندلی
  const getSeatStatusIcon = (seat) => {
    const isSelected = currentSelectedSeats.some(selected => selected?.id === seat.id);
    if (isSelected) return <CheckCircle className="w-3 h-3" />;
    if (seat.status === 'booked' || seat.status === 'occupied') return <AlertCircle className="w-3 h-3" />;
    if (seat.status === 'hold') return <AlertCircle className="w-3 h-3" />;
    return null;
  };

  // تابع تعیین متن وضعیت صندلی
  const getSeatStatusText = (status) => {
    const statusMap = {
      'free': 'آزاد',
      'available': 'قابل انتخاب',
      'hold': 'رزرو شده',
      'booked': 'رزرو شده',
      'occupied': 'اشغال شده',
      'blocked': 'مسدود شده',
      'reserved': 'رزرو شده'
    };
    return statusMap[status] || 'نامشخص';
  };

  return (
    <div dir='ltr' className={`w-full overflow-auto ${className}`}>
      <div
        className="mx-auto"
        style={{
          display: 'grid',
          gridTemplateColumns: gridTemplateColumns,
          gridTemplateRows: gridTemplateRows,
          gap: 0,
          padding: '8px'
        }}
      >
        {/* placeholders فقط برای ستون‌هایی که واقعاً در totalCols وجود دارند */}
        {Array.from({length: totalCols * totalRows}).map((_, idx) => {
          const col = (idx % totalCols) + 1;
          const row = Math.floor(idx / totalCols) + 1;
          const hasSeat = positionedSeats.find(s => s._gridCol === col && s._gridRow === row);
          if(hasSeat) return null;
          return <div key={`ph-${col}-${row}`} style={{gridColumn: col, gridRow: row}} />;
        })}

        {/* render seats */}
        {positionedSeats.map(seat => {
          const num = Number(seat.seat_number);
          const colorCls = colorClassByNumber(num);
          const available = seat.status === 'free' || seat.status === 'available' || !seat.status;

          return (
            <div
              key={seat.id}
              style={{ gridColumn: seat._gridCol, gridRow: seat._gridRow, padding: '6px' }}
            >
              <button
                onClick={() => available && onSelectSeat(seat)}
                disabled={!available}
                className={`w-full h-full flex items-center justify-center rounded-lg focus:outline-none transition-all duration-300 transform hover:scale-105
                  ${available ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                title={`صندلی ${seat.seat_number} - قیمت: ${seat.price ?? '-'} - وضعیت: ${getSeatStatusText(seat.status)}`}
              >
                <div
                  className={`w-full h-full flex items-center justify-center rounded-md border-2 ${getSeatStatusColor(seat)}`}
                  style={{ padding: '6px', boxSizing: 'border-box' }}
                >
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <span className="text-sm font-medium">{seat.seat_number}</span>
                    {getSeatStatusIcon(seat)}
                  </div>
                </div>

                {/* Selection indicator */}
                {currentSelectedSeats.some(selected => selected?.id === seat.id) && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-white" />
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
