import React, { useMemo } from "react";
import { CheckCircle, AlertCircle, Accessibility, User } from "lucide-react";
import { IoIosMan, IoIosWoman } from "react-icons/io";

const DEFAULT_LEFT_COLS = 4;
const DEFAULT_RIGHT_COLS = 4;
const visualRowHeight = 64;
const aisleHeight = 36;

export default function SeatMap({
  seatList = [],
  onSelectSeat = () => {},
  selectedSeats = null,
  selectedSeat = null,
  className = "",
  ignoreAvailability = false,
  readOnly = false,
  leftCols = DEFAULT_LEFT_COLS,
  rightCols = DEFAULT_RIGHT_COLS,
  rowsPerBlock: rowsPerBlockProp = undefined,
  busType = undefined, // 'vip' | 'standard' | undefined
  minColWidth = 40
}) {
  const currentSelectedSeats = selectedSeats || (selectedSeat ? [selectedSeat] : []);
  const seatsSorted = useMemo(() => [...seatList].sort((a,b) => Number(a.seat_number) - Number(b.seat_number)), [seatList]);
  const totalSeats = seatsSorted.length;

  const rowsPerBlock = useMemo(() => {
    if (Number.isInteger(rowsPerBlockProp) && rowsPerBlockProp >= 2) return rowsPerBlockProp;
    if (busType === "vip") return 3;
    if (busType === "standard") return 4;
    return totalSeats > 32 ? 4 : 3;
  }, [rowsPerBlockProp, busType, totalSeats]);

  const aisleWidth = useMemo(() => {
    if (busType === "standard" && totalSeats >= 44) return 2;
    if (totalSeats === 32) return 2;
    if (totalSeats === 42) return 3; // widen aisle for 42-seat layout
    if (totalSeats === 29) return 2; // special case: widen aisle for 29-seat layout
    return 1;
  }, [busType, totalSeats]);

  const { blockWidth, aisleCols, visualRows, blockColumns } = useMemo(() => {
    const blockWidth = leftCols + aisleWidth + rightCols;
    const visualRows = rowsPerBlock + 1; // spacer after top two
    const getVisualRow = (physRow) => (physRow <= 2 ? physRow : physRow + 1);
    const aisleStart = leftCols + 1;
    const aisleCols = Array.from({length: aisleWidth}, (_, i) => aisleStart + i);

    const blockColumns = [];
    for (let col = 1; col <= blockWidth; col++) {
      const rows = [];
      for (let physRow = 1; physRow <= rowsPerBlock; physRow++) {
        const vRow = getVisualRow(physRow);
        if (physRow <= 2) {
          if (col <= leftCols) rows.push(vRow);
          else if (col >= leftCols + aisleWidth + 1) rows.push(vRow);
        } else {
          rows.push(vRow);
        }
      }
      blockColumns.push({ colIndex: col, rows });
    }
    return { blockWidth, aisleCols, visualRows, blockColumns };
  }, [leftCols, rightCols, rowsPerBlock, aisleWidth]);

  if (totalSeats === 0) {
    return <div className={`p-4 text-center text-sm text-gray-500 ${className}`}>صندلی‌ای وجود ندارد.</div>;
  }

  const repeatedColumns = useMemo(() => {
    const cols = [];
    let capacity = 0;
    let repeatIndex = 0;
    while (capacity < totalSeats) {
      for (let i = 0; i < blockColumns.length && capacity < totalSeats; i++) {
        const base = blockColumns[i];
        cols.push({
          globalColIndex: repeatIndex * blockWidth + base.colIndex,
          origColIndex: base.colIndex,
          rows: base.rows.slice()
        });
        capacity += base.rows.length;
      }
      repeatIndex++;
      if (repeatIndex > 1000) break;
    }
    return cols;
  }, [blockColumns, blockWidth, totalSeats]);

  const minColsNeeded = repeatedColumns.length;

  const chooseBestCols = useMemo(() => {
    const computeAisleCenterForK = (k) => {
      const aisleIndices = [];
      for (let i = 0; i < k; i++) {
        if (aisleCols.includes(repeatedColumns[i].origColIndex)) aisleIndices.push(i + 1);
      }
      if (aisleIndices.length === 0) return null;
      const first = aisleIndices[0];
      const last = aisleIndices[aisleIndices.length - 1];
      return (first + last) / 2.0;
    };

    let bestK = minColsNeeded;
    let bestErr = Infinity;
    const maxTry = Math.min(repeatedColumns.length, minColsNeeded + blockWidth - 1);
    for (let k = minColsNeeded; k <= maxTry; k++) {
      const ac = computeAisleCenterForK(k);
      if (ac === null) continue;
      const vc = (1 + k) / 2.0;
      const err = Math.abs(vc - ac);
      if (err < bestErr) { bestErr = err; bestK = k; }
    }
    return bestK;
  }, [minColsNeeded, blockWidth, repeatedColumns, aisleCols]);

  const finalCols = chooseBestCols;
  const columnsUsed = repeatedColumns.slice(0, finalCols);

  const positioned = useMemo(() => {
    const arr = [];
    let si = 0;
    for (let c = 0; c < columnsUsed.length; c++) {
      const colDef = columnsUsed[c];
      for (let r = 0; r < colDef.rows.length; r++) {
        if (si >= totalSeats) break;
        const seat = seatsSorted[si];
        arr.push({
          ...seat,
          _gridColNorm: c + 1,
          _gridRow: colDef.rows[r]
        });
        si++;
      }
      if (si >= totalSeats) break;
    }
    return arr;
  }, [columnsUsed, seatsSorted, totalSeats]);

  const finalRows = visualRows;
  const gridTemplateColumns = `repeat(${finalCols}, 1fr)`;
  const gridTemplateRows = (() => {
    const firstTwo = `${visualRowHeight}px ${visualRowHeight}px`;
    const spacer = `${aisleHeight}px`;
    const rem = [];
    for (let r = 3; r <= rowsPerBlock; r++) rem.push(`${visualRowHeight}px`);
    return [firstTwo, spacer, ...rem].join(" ");
  })();

  const isSelected = seat => currentSelectedSeats.some(s => s?.id === seat.id);
  const getSeatColor = seat => {
    if (isSelected(seat)) return "bg-blue-600 text-white border-blue-700";
    // Check VIP type first for free/available seats so VIP color shows correctly
    const isVip = (seat.seat_type || "").toLowerCase() === "vip";
    if (seat.status === "free" || seat.status === "available" || !seat.status) {
      if (isVip) return "bg-purple-100 text-purple-800 border-purple-300";
      return "bg-green-100 text-green-800 border-green-300";
    }
    // وضعیت paid (تایید شده) - نمایش به صورت "انتخاب شده" (آبی روشن)
    if (seat.status === "paid") {
      if (isVip) return "bg-purple-600 text-white border-purple-700";
      return "bg-blue-600 text-white border-blue-700";
    }
    // وضعیت booked (رزرو شده) - نمایش به صورت "رزرو شده" (آبی تیره)
    if (seat.status === "booked") {
      if (isVip) return "bg-purple-400 text-purple-900 border-purple-500 font-semibold";
      return "bg-blue-400 text-blue-900 border-blue-500 font-semibold";
    }
    if (seat.status === "hold" || seat.status === "reserved") {
      if (isVip) return "bg-purple-200 text-purple-900 border-purple-400 font-semibold";
      return "bg-yellow-400 text-yellow-900 border-yellow-500 font-semibold";
    }
    if (seat.status === "blocked") return "bg-gray-300 text-gray-700 border-gray-400";
    if (isVip) return "bg-purple-100 text-purple-800 border-purple-300";
    return "bg-gray-100 text-gray-500 border-gray-300";
  };
  const isSeatSelectedOrPaid = seat => {
    return isSelected(seat) || seat.status === "paid";
  };

  const getSeatIcon = seat => {
    const isSelectedOrPaid = isSeatSelectedOrPaid(seat);
    if (isSelected(seat)) {
      return <CheckCircle className="w-4 h-4 text-blue-100" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }} />;
    }
    if (seat.status === "paid" || seat.status === "booked") {
      const iconColor = seat.status === "paid" ? "text-blue-300" : "text-blue-600";
      return <CheckCircle className={`w-4 h-4 ${iconColor}`} style={seat.status === "paid" ? { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' } : {}} />;
    }
    if (seat.status === "hold" || seat.status === "reserved") return <AlertCircle className="w-4 h-4 text-yellow-600" />;
    return null;
  };

  const isAccessible = seat => {
    const seatType = (seat.seat_type || "").toLowerCase();
    return seatType === "accessible" || seat.is_accessible === true || seat.seat_metadata?.accessible === true;
  };

  const getGenderIcon = seat => {
    if (!seat.passenger_gender) return null;
    const isSelectedOrPaid = isSeatSelectedOrPaid(seat);

    switch (seat.passenger_gender.toLowerCase()) {
      case 'male':
        return (
          <IoIosMan
            className={`w-7 h-7 ${isSelectedOrPaid ? 'text-blue-300' : 'text-blue-600'}`}
            title="مرد"
            style={{
              minWidth: '28px',
              minHeight: '28px',
              display: 'block',
              ...(isSelectedOrPaid ? { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' } : {})
            }}
          />
        );
      case 'female':
        return (
          <IoIosWoman
            className={`w-7 h-7 ${isSelectedOrPaid ? 'text-pink-400' : 'text-pink-600'}`}
            title="زن"
            style={{
              minWidth: '28px',
              minHeight: '28px',
              display: 'block',
              ...(isSelectedOrPaid ? { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' } : {})
            }}
          />
        );
      case 'other':
        return (
          <User
            className={`w-7 h-7 ${isSelectedOrPaid ? 'text-gray-200' : 'text-gray-600'}`}
            title="سایر"
            style={{
              minWidth: '28px',
              minHeight: '28px',
              display: 'block',
              ...(isSelectedOrPaid ? { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' } : {})
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div dir="ltr" className={`w-full ${className}`} style={{ padding: 0, margin: 0 }}>
      <div
        style={{
          display: "grid",
          width: "100%",
          gridTemplateColumns,
          gridTemplateRows,
          gap: 6,
          padding: 0,
          boxSizing: "border-box"
        }}
      >
        {Array.from({ length: finalCols * finalRows }).map((_, idx) => {
          const col = (idx % finalCols) + 1;
          const row = Math.floor(idx / finalCols) + 1;
          const hasSeat = positioned.find(s => s._gridColNorm === col && s._gridRow === row);
          if (hasSeat) return null;
          return <div key={`ph-${col}-${row}`} style={{ gridColumn: col, gridRow: row }} />;
        })}

        {positioned.map(seat => (
          <div key={seat.id} style={{ gridColumn: seat._gridColNorm, gridRow: seat._gridRow, padding: 0, boxSizing: "border-box" }}>
            <button
              onClick={() => {
                if (readOnly) return;
                const clickable = ignoreAvailability || (seat.status === 'free' || seat.status === 'available' || !seat.status);
                if (clickable) onSelectSeat(seat);
              }}
              disabled={readOnly || !(ignoreAvailability || (seat.status === 'free' || seat.status === 'available' || !seat.status))}
              className={`w-full h-full flex items-center justify-center relative focus:outline-none rounded-lg transition-shadow duration-150 ${readOnly ? '' : 'hover:shadow-md'}`}
              style={{ padding: 0, margin: 0, boxSizing: "border-box" }}
              title={`صندلی ${seat.seat_number}`}
            >
              <div className={`w-full h-full flex items-center justify-center border-2 rounded-md ${getSeatColor(seat)}`} style={{ padding: 10, boxSizing: "border-box" }}>
                <div className="flex flex-col items-center justify-center relative">
                  <span className="text-sm font-medium">{seat.seat_number}</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5 flex-wrap">
                    {getSeatIcon(seat)}
                    {isAccessible(seat) && (
                      <Accessibility
                        className={`w-4 h-4 ${isSeatSelectedOrPaid(seat) ? 'text-blue-100' : 'text-blue-600'}`}
                        title="صندلی مخصوص معلولین"
                        style={isSeatSelectedOrPaid(seat) ? { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' } : {}}
                      />
                    )}
                    {getGenderIcon(seat)}
                  </div>
                </div>
              </div>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
