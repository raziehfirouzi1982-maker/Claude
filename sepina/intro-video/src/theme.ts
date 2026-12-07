import {Easing, interpolate, random, spring, staticFile} from 'remotion';

// ───────── Canvas ─────────
export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const INTRO_FRAMES = 390; // 13s (last ≥1s = clean hold for narration)

// ───────── Palette (assets-manifest.json) ─────────
export const C = {
  cobalt: '#121481',
  slate: '#8FA3BC',
  crimson: '#B80F24',
  cream: '#F4EBD6',
  navy: '#0D1542',
  ink: '#0B0E2A',
} as const;

// ───────── Typography ─────────
export const FONT = 'Vazirmatn';
export const fontFaces = `
@font-face{font-family:'Vazirmatn';font-weight:500;src:url('${staticFile('fonts/Vazirmatn-Medium.ttf')}') format('truetype');}
@font-face{font-family:'Vazirmatn';font-weight:800;src:url('${staticFile('fonts/Vazirmatn-ExtraBold.ttf')}') format('truetype');}
@font-face{font-family:'Vazirmatn';font-weight:900;src:url('${staticFile('fonts/Vazirmatn-Black.ttf')}') format('truetype');}
`;

// ───────── Easing (never linear) ─────────
export const E = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  outQuint: Easing.bezier(0.22, 1, 0.36, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  inBack: Easing.bezier(0.6, -0.4, 0.74, 0.05),
  in: Easing.bezier(0.55, 0, 1, 0.45),
};
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const tween = (
  f: number,
  [a, b]: [number, number],
  [from, to]: [number, number],
  easing = E.outExpo,
) => interpolate(f, [a, b], [from, to], {...clamp, easing});

export const pop = (f: number, start: number, cfg = {damping: 10, stiffness: 210, mass: 0.75}) =>
  spring({frame: f - start, fps: FPS, config: cfg});

// ───────── Stop-motion ─────────
// Posterize time to ~12fps: frames held on 3-2-3-2 (like the reference's on-twos/threes rhythm)
export const posterize = (f: number) => {
  const c = Math.floor(f / 5) * 5;
  return f - c >= 3 ? c + 3 : c;
};

// Paper jitter: deterministic per held frame
export const jitter = (seed: string | number, pf: number, amp = 3, rotAmp = 0.6) => {
  const k = `${seed}-${pf}`;
  return {
    x: (random(k + 'x') - 0.5) * 2 * amp,
    y: (random(k + 'y') - 0.5) * 2 * amp,
    r: (random(k + 'r') - 0.5) * 2 * rotAmp,
  };
};

export const fa = (n: number) =>
  Math.round(n).toLocaleString('fa-IR').replace(/[,،]/g, '٬');

// ───────── Assets (paths from assets-manifest.json) ─────────
const a = (p: string) => staticFile(`assets/${p}`);
export const A = {
  logo: {
    complete: a('00_sepina_logo_layers/00_sepina_logo_complete_halftone.png'),
    letters: a('00_sepina_logo_layers/01a_wordmark_letters_only.png'),
    dots: a('00_sepina_logo_layers/01b_wordmark_dots_only.png'),
    outerArc: a('00_sepina_logo_layers/03_emblem_outer_navy_arc.png'),
    ring: a('00_sepina_logo_layers/04_emblem_main_blue_ring.png'),
    innerArc: a('00_sepina_logo_layers/05_emblem_inner_lightblue_arc.png'),
    bars: ['06a', '06b', '06c', '06d', '06e'].map((b, i) =>
      a(`00_sepina_logo_layers/${b}_emblem_bar_${i + 1}.png`),
    ),
  },
  group: {
    rahyar: a('01_group_logos/rahyar_erp.png'),
    rahyarAI: a('01_group_logos/rahyar_smart_ai.png'),
    pishran: a('01_group_logos/pishran_accounting.png'),
    zarpc: a('01_group_logos/zarpc.png'),
    kosar: a('01_group_logos/kosar_commerce.png'),
  },
  clients: {
    digikala: a('02_client_logos/digikala.png'),
    damdaran: a('02_client_logos/damdaran.png'),
    petrovostok: a('02_client_logos/petrovostok_znv.png'),
    mci: a('02_client_logos/mci_hamrahaval.png'),
    sepashahr: a('02_client_logos/sepashahr.png'),
  },
  ind: {
    crane: a('03_industries/01_construction_tower_crane.png'),
    silos: a('03_industries/02_cement_factory_silos.png'),
    furnace: a('03_industries/03_molten_steel_furnace.png'),
    refinery: a('03_industries/04_petrochemical_refinery.png'),
    boxes: a('03_industries/05_ecommerce_shipping_boxes.png'),
    tanks: a('03_industries/06_dairy_food_tanks.png'),
    lab: a('03_industries/07_laboratory_microscope_flasks.png'),
    excavator: a('03_industries/08_industrial_excavator.png'),
  },
  core: {
    van: a('04_objects_core/01_delivery_van.png'), // faces right
    truck: a('04_objects_core/02_cargo_truck.png'), // faces left
    oilRig: a('04_objects_core/03_oil_drilling_rig.png'),
    gears: a('04_objects_core/04_industrial_gears.png'),
    growth: a('04_objects_core/05_growth_bar_chart.png'),
    dashboard: a('04_objects_core/06_analytics_dashboard.png'),
    barcode: a('04_objects_core/07_industrial_barcode.png'),
    radar: a('04_objects_core/08_radar_target_eye.png'),
    server: a('04_objects_core/09_server_rack.png'),
    neural: a('04_objects_core/10_neural_network_nodes.png'),
    cloud: a('04_objects_core/11_halftone_cloud.png'),
    crowd: a('04_objects_core/12_business_crowd_silhouettes.png'),
  },
  ext: {
    calculator: a('05_objects_extended/01_finance_accounting/01_calculator_receipt.png'),
    coins: a('05_objects_extended/01_finance_accounting/02_coins_banknotes.png'),
    megaphone: a('05_objects_extended/02_erp_office_tech/07_retro_megaphone.png'),
    phone: a('05_objects_extended/02_erp_office_tech/06_notification_smartphone.png'),
    laptop: a('05_objects_extended/02_erp_office_tech/05_analytics_laptop.png'),
    ledger: a('05_objects_extended/01_finance_accounting/03_accounting_ledger.png'),
    magnifier: a('05_objects_extended/01_finance_accounting/04_audit_magnifying_glass.png'),
    train: a('05_objects_extended/03_supply_chain_logistics/11_freight_cargo_train.png'), // loco assumed on the right → drives right
    compass: a('05_objects_extended/03_supply_chain_logistics/12_compass_map_pin.png'),
    arm: a('05_objects_extended/04_ai_smart_future/15_robotic_industrial_arm.png'), // base ≈ 40% x, bottom
    ship: a('05_objects_extended/03_supply_chain_logistics/09_cargo_container_ship.png'),
    forklift: a('05_objects_extended/03_supply_chain_logistics/10_warehouse_forklift.png'), // faces left
    chip: a('05_objects_extended/04_ai_smart_future/14_cpu_microchip.png'),
    brain: a('05_objects_extended/04_ai_smart_future/13_ai_circuit_brain.png'),
    rocket: a('05_objects_extended/04_ai_smart_future/16_launching_rocket.png'),
    pie: a('05_objects_extended/05_data_charts_kpi/17_isometric_pie_chart.png'),
    kpi: a('05_objects_extended/05_data_charts_kpi/18_kpi_speedometer_gauge.png'),
    candle: a('05_objects_extended/05_data_charts_kpi/20_candlestick_wave_chart.png'),
    skyscraper: a('05_objects_extended/06_architecture_industry/21_corporate_skyscraper.png'),
    wind: a('05_objects_extended/06_architecture_industry/22_wind_turbines_solar.png'),
    smokestack: a('05_objects_extended/06_architecture_industry/23_smokestack_factory.png'),
    hand: a('05_objects_extended/07_collage_motion_accents/25_editorial_pointing_hand.png'), // points right
    eye: a('05_objects_extended/07_collage_motion_accents/26_graphic_crimson_eye.png'),
    lightning: a('05_objects_extended/07_collage_motion_accents/27_lightning_sparks.png'),
    arrow: a('05_objects_extended/08_growth_global_security/29_curved_growth_arrow.png'),
    globe: a('05_objects_extended/08_growth_global_security/30_wireframe_data_globe.png'),
  },
};

/** Pre-baked duotone variant (tools/bake_duo.py) — avoids heavy live SVG filters in Chrome. */
export const duoSrc = (src: string, duo: 'cobalt' | 'crimson') =>
  src.replace('/assets/', '/assets/_duo/').replace(/\.png$/, `_${duo}.png`);

// Logo layer geometry (measured from alpha bounds of the 1600x819 aligned canvas)
export const LOGO = {
  canvasW: 1600,
  canvasH: 819,
  bboxCenter: {x: 815, y: 410},
  emblemPivot: {x: 1156, y: 376},
  wordmark: {x0: 73, x1: 769, y0: 300, y1: 598},
  bars: [
    {cx: 1053, cy: 289},
    {cx: 1164, cy: 272},
    {cx: 1153, cy: 369},
    {cx: 1143, cy: 471},
    {cx: 1277, cy: 427},
  ],
  dots: [
    [200, 301, 242, 342],
    [266, 556, 307, 597],
    [324, 556, 366, 597],
    [406, 556, 448, 597],
    [461, 556, 502, 597],
    [515, 556, 557, 597],
  ],
};

// ───────── Section map (frames @30fps, 390 total) ─────────
export type TransitionKind = 'whipX' | 'whipY' | 'zoom' | 'cut' | 'none';
export const SECTIONS = [
  {id: 1, from: 0, to: 60, title: 'صنایع سنگین', out: 'whipX'},
  {id: 2, from: 60, to: 120, title: 'لجستیک و مقیاس', out: 'whipY'},
  {id: 3, from: 120, to: 180, title: 'داده و مالی', out: 'zoom'},
  {id: 4, from: 180, to: 246, title: 'اعتماد مشتریان', out: 'cut'},
  {id: 5, from: 246, to: 312, title: 'هوش مصنوعی', out: 'none'},
] as const;
export const FINALE = {implode: 304, logo: 318, hold: 356};

/** Continuous stop-motion spin: steps of `deg` per held frame (12fps), never a smooth linear sweep. */
export const spin = (pf: number, degPerSec: number) => Math.floor(pf / 2.5) * (degPerSec / 12);
