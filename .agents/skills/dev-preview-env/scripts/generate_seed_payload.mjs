#!/usr/bin/env node
/**
 * Generate deterministic current-month (Asia/Bangkok) localStorage seed data
 * for VenDee Care visual verification. Zero external dependencies.
 *
 * Usage:
 *   node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs
 *   node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --mode isolated --theme dark
 *   node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --empty
 *   node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --browser-init-js
 */

const args = process.argv.slice(2);

function getArg(flag, defaultValue) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return defaultValue;
  return args[idx + 1];
}

const mode = getArg("--mode", "isolated"); // isolated | supabase
const theme = getArg("--theme", "light"); // light | dark | system
const isEmpty = args.includes("--empty");
const emitInitJs = args.includes("--browser-init-js");

if (!["isolated", "supabase"].includes(mode)) {
  console.error(`Invalid --mode "${mode}". Use "isolated" or "supabase".`);
  process.exit(1);
}
if (!["light", "dark", "system"].includes(theme)) {
  console.error(`Invalid --theme "${theme}". Use "light", "dark", or "system".`);
  process.exit(1);
}

function getBangkokTodayParts() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
  };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function clampDay(year, month, day) {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Math.max(1, Math.min(lastDay, day));
}

function makeDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(clampDay(year, month, day))}`;
}

function buildPayload() {
  const { year, month, day } = getBangkokTodayParts();
  const baseTs = `${makeDate(year, month, Math.max(1, day - 2))}T08:00:00+07:00`;

  const disableSync = mode === "isolated" ? "true" : "false";

  if (isEmpty) {
    return {
      vendee_disable_db_sync: disableSync,
      vendee_theme: theme,
      vendee_shifts_v3: JSON.stringify([]),
      vendee_services_v1: JSON.stringify([]),
      vendee_customers_v1: JSON.stringify([]),
      vendee_medications_v1: JSON.stringify([]),
      vendee_clinic_logs_v1: JSON.stringify([]),
      vendee_personal_events_v1: JSON.stringify([]),
      vendee_stock_layers_v1: JSON.stringify([]),
    };
  }

  const dToday = makeDate(year, month, day);
  const dPrev1 = makeDate(year, month, day > 1 ? day - 1 : 1);
  const dNext1 = makeDate(year, month, clampDay(year, month, day + 1));
  const dNext2 = makeDate(year, month, clampDay(year, month, day + 2));
  const dNext3 = makeDate(year, month, clampDay(year, month, day + 3));
  const dNext4 = makeDate(year, month, clampDay(year, month, day + 4));

  const customers = [
    {
      id: "cust-001",
      name: "พี่สมหญิง",
      avatarColor: "bg-sky-500",
      createdAt: baseTs,
    },
    {
      id: "cust-002",
      name: "พี่ก้อย",
      avatarColor: "bg-emerald-500",
      createdAt: baseTs,
    },
    {
      id: "cust-003",
      name: "พี่กานดา",
      avatarColor: "bg-amber-500",
      createdAt: baseTs,
    },
  ];

  const medications = [
    {
      id: "med-botox-200",
      name: "Botox",
      category: "botox",
      size: "200",
      unit: "ยูนิต",
      packSize: 200,
      packUnit: "ขวด",
      refCostPerPackSatang: 560000,
      stockOnHand: 260,
      reorderPointPacks: 1,
      isArchived: false,
      description: "นาบูตะ 200 ยูนิต",
      createdAt: baseTs,
    },
    {
      id: "med-vit-b12",
      name: "Vitamin B12",
      category: "vitamin",
      size: "1",
      unit: "เข็ม",
      packSize: 1,
      packUnit: "เข็ม",
      refCostPerPackSatang: 12000,
      stockOnHand: 8,
      reorderPointPacks: 3,
      isArchived: false,
      createdAt: baseTs,
    },
    {
      id: "med-red-lava",
      name: "Red Lava",
      category: "meso_fat",
      size: "10",
      unit: "cc",
      packSize: 10,
      packUnit: "ขวด",
      refCostPerPackSatang: 45000,
      stockOnHand: 4, // intentionally below reorderPointPacks (1 * 10 = 10cc) to test low-stock badge
      reorderPointPacks: 1,
      isArchived: false,
      createdAt: baseTs,
    },
  ];

  const stockLayers = [
    {
      id: "layer-botox-1",
      medicationId: "med-botox-200",
      receivedAt: `${dPrev1}T09:00:00+07:00`,
      qtyReceived: 200,
      qtyRemaining: 60,
      unitCostSatang: 2700,
      createdAt: baseTs,
    },
    {
      id: "layer-botox-2",
      medicationId: "med-botox-200",
      receivedAt: `${dToday}T09:00:00+07:00`,
      qtyReceived: 200,
      qtyRemaining: 200,
      unitCostSatang: 2800,
      createdAt: baseTs,
    },
    {
      id: "layer-b12-1",
      medicationId: "med-vit-b12",
      receivedAt: `${dPrev1}T09:00:00+07:00`,
      qtyReceived: 10,
      qtyRemaining: 8,
      unitCostSatang: 12000,
      createdAt: baseTs,
    },
    {
      id: "layer-redlava-1",
      medicationId: "med-red-lava",
      receivedAt: `${dPrev1}T09:00:00+07:00`,
      qtyReceived: 10,
      qtyRemaining: 4,
      unitCostSatang: 4500,
      createdAt: baseTs,
    },
  ];

  const shifts = [
    {
      id: "shift-seed-1",
      type: "shift",
      date: dToday,
      shiftType: "morning",
      category: "black",
      status: "active",
      createdAt: baseTs,
    },
    {
      id: "shift-seed-2",
      type: "shift",
      date: dNext1,
      shiftType: "afternoon",
      category: "black",
      status: "active",
      createdAt: baseTs,
    },
    {
      id: "shift-seed-3",
      type: "shift",
      date: dNext2,
      shiftType: "night",
      category: "black",
      status: "active",
      createdAt: baseTs,
    },
    {
      id: "shift-seed-ot",
      type: "shift",
      date: dNext2,
      shiftType: "afternoon",
      category: "red",
      status: "active",
      receivedFrom: "พี่เปิ้ล",
      note: "เวร OT รับจากพี่เปิ้ล",
      createdAt: baseTs,
    },
    {
      id: "shift-seed-swap",
      type: "shift",
      date: dNext3,
      shiftType: "morning",
      category: "black",
      status: "active",
      swap: {
        id: "swap-seed-1",
        givenShiftId: "shift-seed-given",
        receivedShiftId: "shift-seed-swap",
        swappedWith: "พี่เซ",
        swapDate: dToday,
        swapReason: "แลกเวรเช้าแทนพี่เซ",
        swapHistory: [
          {
            id: "node-1",
            fromPerson: "เรา",
            toPerson: "พี่เซ",
            date: dToday,
            shiftLabel: "เช้า (เวรดำ)",
          },
        ],
      },
      swapMeta: {
        swappedWith: "พี่เซ",
        isLocked: false,
        swapDate: dToday,
        swapReason: "แลกเวรเช้าแทนพี่เซ",
      },
      createdAt: baseTs,
    },
    {
      id: "shift-seed-refer",
      type: "shift",
      date: dNext4,
      shiftType: "r1",
      category: "green",
      status: "active",
      createdAt: baseTs,
    },
  ];

  const services = [
    {
      id: "srv-seed-1",
      type: "service",
      customerId: "cust-001",
      customerName: "พี่สมหญิง",
      date: dPrev1,
      time: "18:00",
      services: ["injection"],
      medications: ["Botox", "Vitamin B12"],
      medicationUsages: [
        {
          medicationId: "med-botox-200",
          name: "Botox",
          category: "botox",
          quantity: 50,
          unit: "ยูนิต",
          unitCostSatang: 2700,
          lineCostSatang: 135000,
        },
        {
          medicationId: "med-vit-b12",
          name: "Vitamin B12",
          category: "vitamin",
          quantity: 1,
          unit: "เข็ม",
          unitCostSatang: 12000,
          lineCostSatang: 12000,
        },
      ],
      price: 3500,
      serviceFeeSatang: 350000,
      discount: 300,
      discountSatang: 30000,
      medicationCostSatang: 147000,
      durationHours: 1,
      status: "completed",
      stockConsumed: true,
      note: "ฉีดโบท็อกซ์ + วิตามิน B12",
      createdAt: baseTs,
    },
    {
      id: "srv-seed-2",
      type: "service",
      customerId: "cust-002",
      customerName: "พี่ก้อย",
      date: dToday,
      time: "18:30",
      services: ["injection"],
      medications: ["Red Lava"],
      medicationUsages: [
        {
          medicationId: "med-red-lava",
          name: "Red Lava",
          category: "meso_fat",
          quantity: 5,
          unit: "cc",
          unitCostSatang: 4500,
          lineCostSatang: 22500,
        },
      ],
      price: 1500,
      serviceFeeSatang: 150000,
      medicationCostSatang: 22500,
      durationHours: 1,
      status: "upcoming",
      stockConsumed: false,
      note: "นัดฉีดแฟตช่วงเย็น",
      createdAt: baseTs,
    },
    {
      id: "srv-seed-3",
      type: "service",
      customerId: "cust-003",
      customerName: "พี่กานดา",
      date: dNext1,
      time: "10:00",
      services: ["dressing"],
      price: 600,
      serviceFeeSatang: 60000,
      medicationCostSatang: 0,
      status: "upcoming",
      note: "ทำแผลต่อเนื่อง",
      createdAt: baseTs,
    },
  ];

  const clinicLogs = [
    {
      id: "clinic-seed-1",
      type: "clinic",
      date: dNext3,
      presetShift: "12:30 - 17:30",
      note: "ลงตรวจคลินิกช่วงบ่าย",
      createdAt: baseTs,
    },
  ];

  const personalEvents = [
    {
      id: "pevent-seed-1",
      type: "personal_event",
      title: "ทานข้าวกับครอบครัว",
      date: dNext1,
      eventDate: dNext1,
      startTime: "12:00",
      endTime: "13:30",
      isAllDay: false,
      relationshipTag: "family",
      notes: "ร้านประจำ",
      createdAt: baseTs,
    },
  ];

  return {
    vendee_disable_db_sync: disableSync,
    vendee_theme: theme,
    vendee_shifts_v3: JSON.stringify(shifts),
    vendee_services_v1: JSON.stringify(services),
    vendee_customers_v1: JSON.stringify(customers),
    vendee_medications_v1: JSON.stringify(medications),
    vendee_clinic_logs_v1: JSON.stringify(clinicLogs),
    vendee_personal_events_v1: JSON.stringify(personalEvents),
    vendee_stock_layers_v1: JSON.stringify(stockLayers),
  };
}

const payload = buildPayload();

if (emitInitJs) {
  console.log(
    `(() => {\n  const seed = ${JSON.stringify(payload)};\n  for (const [k, v] of Object.entries(seed)) {\n    window.localStorage.setItem(k, v);\n  }\n})();`
  );
} else {
  console.log(JSON.stringify(payload, null, 2));
}
