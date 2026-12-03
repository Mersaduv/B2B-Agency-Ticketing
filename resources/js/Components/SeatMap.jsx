import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CheckCircle, AlertCircle, Accessibility, User } from "lucide-react";
import { IoIosMan, IoIosWoman } from "react-icons/io";
import {
  buildBusSeatLayout,
  computeSeatMapMetrics,
  mapSeatsToLayout,
} from "@/Utils/busSeatLayout";
import BusFront from "../../../public/images/BusFront.c6fc7cc5.svg";

function useContainerWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const measure = () => {
      const next = Math.floor(node.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return { ref, width };
}

export default function SeatMap({
  seatList = [],
  onSelectSeat = () => {},
  selectedSeats = null,
  selectedSeat = null,
  className = "",
  ignoreAvailability = false,
  readOnly = false,
  busType = undefined,
}) {
  const currentSelectedSeats = selectedSeats || (selectedSeat ? [selectedSeat] : []);
  const { ref: containerRef, width: containerWidth } = useContainerWidth();

  const seatsSorted = useMemo(
    () => [...seatList].sort((a, b) => Number(a.seat_number) - Number(b.seat_number)),
    [seatList]
  );
  const totalSeats = seatsSorted.length;

  const layout = useMemo(
    () => buildBusSeatLayout(totalSeats, busType),
    [totalSeats, busType]
  );

  const positioned = useMemo(
    () => mapSeatsToLayout(seatsSorted, layout),
    [seatsSorted, layout]
  );

  const metrics = useMemo(
    () => computeSeatMapMetrics(layout, containerWidth || 640),
    [layout, containerWidth]
  );

  if (totalSeats === 0) {
    return (
      <div className={`p-4 text-center text-sm text-gray-500 ${className}`}>
        صندلی‌ای وجود ندارد.
      </div>
    );
  }

  const {
    seatSize,
    colGap,
    rowGap,
    aisleHeight,
    busBodyHeight,
    busFrontWidth,
    frameWidth,
    framePaddingY,
    framePaddingX,
    frontSeatGap,
    gridWidth,
    gridHeight,
    scale,
    colCount,
    rowCount,
  } = metrics;

  const gridTemplateColumns = `repeat(${colCount}, ${seatSize}px)`;
  const gridTemplateRows = Array.from({ length: rowCount }, (_, i) =>
    i === layout.aisleRowIndex ? `${aisleHeight}px` : `${seatSize}px`
  ).join(" ");

  const doorColumns = layout.columns
    .map((column, index) => (column.type === "door" ? index + 1 : null))
    .filter(Boolean);
  const doorStart = doorColumns[0];
  const doorEnd = doorColumns[doorColumns.length - 1];

  const isSelected = (seat) => currentSelectedSeats.some((s) => s?.id === seat.id);

  const getSeatColor = (seat) => {
    if (isSelected(seat)) return "bg-blue-600 text-white border-blue-700";
    const isVip = (seat.seat_type || "").toLowerCase() === "vip";
    if (seat.status === "free" || seat.status === "available" || !seat.status) {
      if (isVip) return "bg-purple-100 text-purple-800 border-purple-300";
      return "bg-green-100 text-green-800 border-green-300";
    }
    if (seat.status === "paid") {
      if (isVip) return "bg-purple-600 text-white border-purple-700";
      return "bg-blue-600 text-white border-blue-700";
    }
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

  const isSeatSelectedOrPaid = (seat) => isSelected(seat) || seat.status === "paid";

  const getSeatIcon = (seat) => {
    const iconClass = seatSize >= 30 ? "w-3 h-3" : "w-2.5 h-2.5";
    if (isSelected(seat)) {
      return (
        <CheckCircle
          className={`${iconClass} text-blue-100`}
          style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.3))" }}
        />
      );
    }
    if (seat.status === "paid" || seat.status === "booked") {
      const iconColor = seat.status === "paid" ? "text-blue-300" : "text-blue-600";
      return (
        <CheckCircle
          className={`${iconClass} ${iconColor}`}
          style={seat.status === "paid" ? { filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.3))" } : {}}
        />
      );
    }
    if (seat.status === "hold" || seat.status === "reserved") {
      return <AlertCircle className={`${iconClass} text-yellow-600`} />;
    }
    return null;
  };

  const isAccessible = (seat) => {
    const seatType = (seat.seat_type || "").toLowerCase();
    return seatType === "accessible" || seat.is_accessible === true || seat.seat_metadata?.accessible === true;
  };

  const getGenderIcon = (seat) => {
    if (!seat.passenger_gender) return null;
    const isSelectedOrPaid = isSeatSelectedOrPaid(seat);
    const sizeClass = seatSize >= 30 ? "w-5 h-5" : "w-4 h-4";

    switch (seat.passenger_gender.toLowerCase()) {
      case "male":
        return (
          <IoIosMan
            className={`${sizeClass} ${isSelectedOrPaid ? "text-blue-300" : "text-blue-600"}`}
            title="مرد"
          />
        );
      case "female":
        return (
          <IoIosWoman
            className={`${sizeClass} ${isSelectedOrPaid ? "text-pink-400" : "text-pink-600"}`}
            title="زن"
          />
        );
      case "other":
        return (
          <User
            className={`${sizeClass} ${isSelectedOrPaid ? "text-gray-200" : "text-gray-600"}`}
            title="سایر"
          />
        );
      default:
        return null;
    }
  };

  const isClickable = (seat) => {
    if (readOnly) return false;
    if (isSelected(seat)) return true;
    return ignoreAvailability || seat.status === "free" || seat.status === "available" || !seat.status;
  };

  const seatFontSize = seatSize >= 32 ? "text-sm" : seatSize >= 26 ? "text-xs" : "text-[11px]";
  const frameHeight = busBodyHeight + framePaddingY * 2;
  const bodyContentWidth = busFrontWidth + frontSeatGap + gridWidth;

  return (
    <div ref={containerRef} dir="ltr" className={`w-full ${className}`}>
      <div
        className="overflow-hidden rounded-2xl border border-gray-200 bg-[#f9f9f7]"
        style={{
          width: "100%",
          maxWidth: frameWidth,
          height: frameHeight,
          paddingTop: framePaddingY,
          paddingBottom: framePaddingY,
          paddingRight: framePaddingX,
          paddingLeft: 0,
          boxSizing: "border-box",
        }}
      >
        <div
          className="flex items-center"
          style={{ width: "100%", height: busBodyHeight }}
        >
          <div
            style={{
              display: "flex",
              width: bodyContentWidth,
              height: busBodyHeight,
              transform: scale < 1 ? `scale(${scale})` : undefined,
              transformOrigin: "left center",
            }}
          >
            <div
              className="shrink-0"
              style={{ width: busFrontWidth, height: busBodyHeight, margin: 0, padding: 0 }}
            >
              <img
                src={BusFront}
                alt="Bus Front"
                className="block h-full w-full object-cover object-left"
                draggable={false}
              />
            </div>

            <div
              style={{
                display: "grid",
                width: gridWidth,
                height: gridHeight,
                marginLeft: frontSeatGap,
                gridTemplateColumns,
                gridTemplateRows,
                columnGap: colGap,
                rowGap,
                alignContent: "center",
                boxSizing: "border-box",
              }}
            >
              {doorStart && (
                <div
                  style={{
                    gridColumn: `${doorStart} / ${doorEnd + 1}`,
                    gridRow: `1 / ${layout.aisleRowIndex + 1}`,
                  }}
                  className="pointer-events-none flex items-center justify-center rounded border border-dashed border-gray-300 bg-white/50 text-[10px] text-gray-400"
                  title="درب خروجی"
                >
                  درب
                </div>
              )}

              {positioned.map((seat) => (
                <div
                  key={seat.id}
                  style={{ gridColumn: seat._gridCol, gridRow: seat._gridRow }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isClickable(seat)) onSelectSeat(seat);
                    }}
                    disabled={!isClickable(seat)}
                    className={`flex items-center justify-center rounded-md border-2 transition-shadow duration-150 focus:outline-none ${
                      getSeatColor(seat)
                    } ${readOnly ? "" : "hover:shadow-sm"}`}
                    style={{
                      width: seatSize,
                      height: seatSize,
                      boxSizing: "border-box",
                    }}
                    title={`صندلی ${seat.seat_number}`}
                  >
                    <div className="flex flex-col items-center justify-center leading-none">
                      <span className={`${seatFontSize} font-medium`}>{seat.seat_number}</span>
                      <div className="mt-0.5 flex items-center justify-center gap-0.5">
                        {getSeatIcon(seat)}
                        {isAccessible(seat) && (
                          <Accessibility
                            className={`h-3 w-3 ${isSeatSelectedOrPaid(seat) ? "text-blue-100" : "text-blue-600"}`}
                            title="صندلی مخصوص معلولین"
                          />
                        )}
                        {getGenderIcon(seat)}
                      </div>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
