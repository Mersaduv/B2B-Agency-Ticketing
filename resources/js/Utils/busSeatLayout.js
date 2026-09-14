/**
 * Safar724-style bus seat layout for Iran / Afghanistan fleets.
 *
 * VIP / 2+1: two seats above the aisle, one below.
 * Standard / 2+2: two seats above, two below.
 * Middle door: empty cells on the upper side only; lower seats continue.
 * Extra seats never retile the bus — they fill a trailing partial column.
 */

const VIP_PRESETS = {
    22: { front: 4, door: 1 },
    25: { front: 4, door: 1 },
    26: { front: 4, door: 2 },
    29: { front: 4, door: 2 },
    32: { front: 6, door: 2 },
    35: { front: 6, door: 2 },
};

const STANDARD_PRESETS = {
    36: { front: 4, door: 2 },
    40: { front: 5, door: 2 },
    42: { front: 5, door: 2 },
    44: { front: 5, door: 2 },
    45: { front: 5, door: 2 },
    48: { front: 6, door: 2 },
    // 50-seat standard (2+2): 5 front + 3-door bay + 6 rear = 14 aligned columns, no trailing partial.
    // Door bay uses 3 column widths (21–26 lower); rear cols 10–14 end flush for every row.
    50: { front: 5, door: 3, rear: 6 },
};

export function resolveBusKind(totalSeats, busType) {
    const raw = String(busType || '').trim().toLowerCase();

    if (raw.includes('semi') || raw.includes('نیمه')) {
        return 'standard';
    }

    if (raw === 'vip' || raw.includes('vip') || raw.includes('ویژه') || raw === '2+1' || raw === '2-1') {
        return 'vip';
    }

    if (
        raw === 'standard' ||
        raw.includes('standard') ||
        raw.includes('regular') ||
        raw.includes('معمولی') ||
        raw === '2+2' ||
        raw === '2-2'
    ) {
        return 'standard';
    }

    return Number(totalSeats) <= 36 ? 'vip' : 'standard';
}

function makeColumn(type, seatsPerColumn, lowerRows, occupiedCount = null, partialAnchor = 'bottom') {
    const slots = Array(seatsPerColumn).fill(false);

    if (type === 'full') {
        slots.fill(true);
    } else if (type === 'door') {
        for (let i = seatsPerColumn - lowerRows; i < seatsPerColumn; i++) {
            slots[i] = true;
        }
    } else if (type === 'partial') {
        const count = Math.max(0, Math.min(seatsPerColumn, occupiedCount ?? 0));
        const start = partialAnchor === 'bottom' ? seatsPerColumn - count : 0;
        for (let i = 0; i < count; i++) {
            slots[start + i] = true;
        }
    }

    return { type, slots };
}

function packColumns(n, seatsPerColumn, lowerRows, frontCols, doorCols, rearColsOverride = null) {
    const used = frontCols * seatsPerColumn + doorCols * lowerRows;
    const remaining = n - used;

    if (remaining < 0 || frontCols < 0 || doorCols < 0) {
        return null;
    }

    let rearCols;
    let leftover;

    if (rearColsOverride != null) {
        rearCols = rearColsOverride;
        leftover = remaining - rearCols * seatsPerColumn;
    } else {
        rearCols = Math.floor(remaining / seatsPerColumn);
        leftover = remaining % seatsPerColumn;
    }

    if (rearCols < 0 || leftover < 0) {
        return null;
    }

    const columns = [];

    for (let i = 0; i < frontCols; i++) {
        columns.push(makeColumn('full', seatsPerColumn, lowerRows));
    }
    for (let i = 0; i < doorCols; i++) {
        columns.push(makeColumn('door', seatsPerColumn, lowerRows));
    }
    for (let i = 0; i < rearCols; i++) {
        columns.push(makeColumn('full', seatsPerColumn, lowerRows));
    }
    if (leftover > 0) {
        columns.push(makeColumn('partial', seatsPerColumn, lowerRows, leftover, 'bottom'));
    }

    return keepDoorInMiddle(columns);
}

function keepDoorInMiddle(columns) {
    const doors = columns.filter((column) => column.type === 'door');
    if (doors.length === 0) {
        return columns;
    }

    const lastDoorIndex = columns.findLastIndex
        ? columns.findLastIndex((column) => column.type === 'door')
        : columns.reduce((last, column, index) => (column.type === 'door' ? index : last), -1);

    const hasRearFull = columns.slice(lastDoorIndex + 1).some((column) => column.type === 'full');
    if (hasRearFull) {
        return columns;
    }

    const fulls = columns.filter((column) => column.type === 'full');
    const partials = columns.filter((column) => column.type === 'partial');
    const shift = Math.min(2, Math.floor(fulls.length / 2));
    if (shift === 0) {
        return columns;
    }

    return [
        ...fulls.slice(0, fulls.length - shift),
        ...doors,
        ...fulls.slice(fulls.length - shift),
        ...partials,
    ];
}

function genericPlan(n, kind, seatsPerColumn, lowerRows) {
    const estimatedCols = Math.ceil(n / seatsPerColumn);
    let doorCols = 0;
    if (kind === 'vip') {
        if (n >= 26 && estimatedCols >= 6) {
            doorCols = 2;
        } else if (n >= 22 && estimatedCols >= 6) {
            doorCols = 1;
        }
    } else if (n >= 28 && estimatedCols >= 6) {
        doorCols = 2;
    }
    let remaining = n - doorCols * lowerRows;

    if (doorCols > 0 && remaining < seatsPerColumn * 3) {
        doorCols = 0;
        remaining = n;
    }

    const fullCols = Math.floor(remaining / seatsPerColumn);
    const leftover = remaining % seatsPerColumn;
    let frontCols = fullCols;
    let rearCols = 0;

    if (doorCols > 0 && fullCols > 0) {
        const ratio = kind === 'vip' ? 0.55 : 0.5;
        frontCols = Math.max(3, Math.round(fullCols * ratio));
        frontCols = Math.min(frontCols, fullCols);
        rearCols = fullCols - frontCols;
    }

    const columns = [];
    for (let i = 0; i < frontCols; i++) {
        columns.push(makeColumn('full', seatsPerColumn, lowerRows));
    }
    for (let i = 0; i < doorCols; i++) {
        columns.push(makeColumn('door', seatsPerColumn, lowerRows));
    }
    for (let i = 0; i < rearCols; i++) {
        columns.push(makeColumn('full', seatsPerColumn, lowerRows));
    }
    if (leftover > 0) {
        columns.push(makeColumn('partial', seatsPerColumn, lowerRows, leftover, 'bottom'));
    }

    return keepDoorInMiddle(columns);
}

export function buildBusSeatLayout(totalSeats, busType) {
    const n = Number(totalSeats) || 0;
    const kind = resolveBusKind(n, busType);
    const seatsPerColumn = kind === 'vip' ? 3 : 4;
    const upperRows = 2;
    const lowerRows = kind === 'vip' ? 1 : 2;
    const aisleRowIndex = upperRows;

    if (n <= 0) {
        return {
            kind,
            seatsPerColumn,
            upperRows,
            lowerRows,
            aisleRowIndex,
            visualRows: upperRows + 1 + lowerRows,
            columns: [],
        };
    }

    const presets = kind === 'vip' ? VIP_PRESETS : STANDARD_PRESETS;
    const preset = presets[n];
    const columns = preset
        ? packColumns(
            n,
            seatsPerColumn,
            lowerRows,
            preset.front,
            preset.door,
            preset.rear ?? null
        )
        : genericPlan(n, kind, seatsPerColumn, lowerRows);

    return {
        kind,
        seatsPerColumn,
        upperRows,
        lowerRows,
        aisleRowIndex,
        visualRows: upperRows + 1 + lowerRows,
        columns: columns || genericPlan(n, kind, seatsPerColumn, lowerRows),
    };
}

export function slotToVisualRow(slotIndex, aisleRowIndex) {
    if (slotIndex < aisleRowIndex) {
        return slotIndex;
    }
    return slotIndex + 1;
}

export function mapSeatsToLayout(seatList, layout) {
    const seats = [...(seatList || [])].sort(
        (a, b) => Number(a.seat_number) - Number(b.seat_number)
    );

    const positioned = [];
    let index = 0;

    layout.columns.forEach((column, colIndex) => {
        column.slots.forEach((filled, slotIndex) => {
            if (!filled || index >= seats.length) {
                return;
            }

            positioned.push({
                ...seats[index],
                _gridCol: colIndex + 1,
                _gridRow: slotToVisualRow(slotIndex, layout.aisleRowIndex) + 1,
                _columnType: column.type,
            });
            index += 1;
        });
    });

    return positioned;
}

export function countLayoutSeats(layout) {
    return (layout.columns || []).reduce(
        (sum, column) => sum + column.slots.filter(Boolean).length,
        0
    );
}

/** BusFront SVG aspect ratio (width / height). */
export const BUS_FRONT_ASPECT = 68 / 240;

/** Fixed bus body height inside the frame (px). */
export const BUS_BODY_HEIGHT = 220;

/** Gap between BusFront graphic and first seat column (px). */
export const BUS_FRONT_SEAT_GAP = 6;

/** Padding inside frame — left is 0 so BusFront sits flush on the border. */
export const BUS_FRAME_PADDING_Y = 10;
export const BUS_FRAME_PADDING_X = 12;

/** Fixed BusFront width derived from body height. */
export const BUS_FRONT_WIDTH = Math.round(BUS_BODY_HEIGHT * BUS_FRONT_ASPECT);

const MIN_SEAT_SIZE = 20;
const MIN_COL_GAP = 5;
const PAIR_ROW_GAP = 5;

/** Base column gap — tighter when more columns. */
export function columnGapFor(colCount) {
    if (colCount <= 8) return 12;
    if (colCount <= 10) return 9;
    if (colCount <= 12) return 7;
    if (colCount <= 14) return 5;
    return 4;
}

/**
 * Metrics: fixed frame, BusFront flush-left, grid fills remaining width with visible gaps.
 */
export function computeSeatMapMetrics(layout, containerWidth) {
    const colCount = layout.columns.length;
    const seatRows = layout.kind === 'vip' ? 3 : 4;
    const rowCount = layout.visualRows;
    const busBodyHeight = BUS_BODY_HEIGHT;
    const busFrontWidth = BUS_FRONT_WIDTH;
    const safeWidth = Math.max(280, Number(containerWidth) || 640);
    const frameWidth = safeWidth;
    const availableGridWidth = Math.max(
        120,
        frameWidth - busFrontWidth - BUS_FRAME_PADDING_X - BUS_FRONT_SEAT_GAP
    );

    const aisleHeight = layout.kind === 'vip' ? 26 : 20;
    const pairGaps = (rowCount - 2) * PAIR_ROW_GAP;
    const seatByHeight = Math.floor(
        (busBodyHeight - aisleHeight - pairGaps) / seatRows
    );

    const idealGap = colCount > 1 ? columnGapFor(colCount) : 0;

    let seatSize = colCount > 0
        ? Math.floor((availableGridWidth - (colCount - 1) * idealGap) / colCount)
        : seatByHeight;
    seatSize = Math.max(MIN_SEAT_SIZE, Math.min(seatByHeight, seatSize));

    let colGap = colCount > 1
        ? (availableGridWidth - colCount * seatSize) / (colCount - 1)
        : 0;

    if (colGap < MIN_COL_GAP && colCount > 1) {
        seatSize = Math.floor((availableGridWidth - (colCount - 1) * MIN_COL_GAP) / colCount);
        seatSize = Math.max(MIN_SEAT_SIZE, seatSize);
        colGap = (availableGridWidth - colCount * seatSize) / (colCount - 1);
    }

    const gridWidth = colCount > 0
        ? colCount * seatSize + Math.max(0, colCount - 1) * colGap
        : 0;
    const gridHeight = busBodyHeight;

    let scale = 1;
    if (gridWidth > availableGridWidth) {
        scale = availableGridWidth / gridWidth;
    }

    return {
        seatSize,
        colGap,
        rowGap: PAIR_ROW_GAP,
        aisleHeight,
        busBodyHeight,
        busFrontWidth,
        frameWidth,
        framePaddingY: BUS_FRAME_PADDING_Y,
        framePaddingX: BUS_FRAME_PADDING_X,
        frontSeatGap: BUS_FRONT_SEAT_GAP,
        gridWidth,
        gridHeight,
        availableGridWidth,
        scale,
        colCount,
        rowCount,
        seatRows,
    };
}

export function inspectLayoutHealth(totalSeats, busType) {
    const layout = buildBusSeatLayout(totalSeats, busType);
    const count = countLayoutSeats(layout);
    const seats = Array.from({ length: totalSeats }, (_, index) => ({
        id: index + 1,
        seat_number: String(index + 1),
    }));
    const placed = mapSeatsToLayout(seats, layout);
    const cells = new Set();
    const issues = [];

    if (count !== totalSeats) {
        issues.push(`count ${count} !== ${totalSeats}`);
    }
    if (placed.length !== totalSeats) {
        issues.push(`placed ${placed.length} !== ${totalSeats}`);
    }

    placed.forEach((seat) => {
        const key = `${seat._gridCol}:${seat._gridRow}`;
        if (cells.has(key)) {
            issues.push(`overlap ${key}`);
        }
        cells.add(key);
        if (seat._gridRow === layout.aisleRowIndex + 1) {
            issues.push(`seat ${seat.seat_number} in aisle`);
        }
    });

    const doorIndexes = layout.columns
        .map((column, index) => (column.type === 'door' ? index : -1))
        .filter((index) => index >= 0);

    if (doorIndexes.length > 0) {
        const last = doorIndexes[doorIndexes.length - 1];
        const hasRear = layout.columns.slice(last + 1).some((column) => column.type === 'full');
        if (!hasRear && doorIndexes[0] > 0) {
            issues.push('door at rear');
        }
        doorIndexes.forEach((index) => {
            const slots = layout.columns[index].slots;
            const upperFilled = slots.slice(0, layout.upperRows).some(Boolean);
            if (upperFilled) {
                issues.push(`door col ${index + 1} has upper seats`);
            }
        });
    }

    const lastColumn = layout.columns[layout.columns.length - 1];
    if (lastColumn?.type === 'partial' && layout.kind === 'standard') {
        const filledCount = lastColumn.slots.filter(Boolean).length;
        const lowerStart = layout.seatsPerColumn - layout.lowerRows;
        if (filledCount <= layout.lowerRows) {
            lastColumn.slots.forEach((filled, slotIndex) => {
                if (filled && slotIndex < lowerStart) {
                    issues.push(`partial rear col uses upper slot ${slotIndex + 1}`);
                }
            });
        }
    }

    return { layout, issues };
}
