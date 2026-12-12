// داده‌ها و ابزارهای مشترک دو خروجی
const React = require('react');
const RDS = require('react-dom/server');
const LU = require('react-icons/lu');

const slides = [...require('./content-a'), ...require('./content-b')].map((s, i) => ({ ...s, n: i + 1 }));

const SECTIONS = {
  intro: 'آغاز', models: 'مبانی مدل‌ها', eco: 'اکوسیستم‌ها', access: 'راه‌های دسترسی', audio: 'دنیای صدا',
  voice: 'صداگذاری حرفه‌ای', tools: 'ابزارهای صوتی', clone: 'شبیه‌سازی صدا', quality: 'کیفیت و پروژه'
};

const COLORS = { bg: '080D19', bg2: '10182A', line: '22304D', cyan: '34D9FF', violet: '8A63FF', orange: 'FFA64A', text: 'F5F7FC', muted: 'A6B2C7', green: '4BE3A6', red: 'FF6B7A' };

const ICONS = {
  brain: 'LuBrain', layers: 'LuLayers', image: 'LuImage', video: 'LuVideo', speaker: 'LuVolume2', mic: 'LuMic', copy: 'LuFingerprint',
  music: 'LuMusic', vector: 'LuSpline', sort: 'LuListOrdered', code: 'LuCode', shield: 'LuShieldCheck', llama: 'LuBox', cloud: 'LuCloud',
  search: 'LuSearch', wind: 'LuWind', globe: 'LuGlobe', flask: 'LuFlaskConical', grid: 'LuLayoutGrid', check: 'LuBadgeCheck', user: 'LuUserRound',
  alert: 'LuTriangleAlert', lock: 'LuLock', info: 'LuInfo', book: 'LuBookOpen', external: 'LuExternalLink', play: 'LuPlay', pause: 'LuPause',
  home: 'LuHouse', left: 'LuChevronLeft', right: 'LuChevronRight', menu: 'LuMenu', wave: 'LuAudioWaveform', sparkles: 'LuSparkles',
  clip: 'LuCopy', tick: 'LuCheck', x: 'LuX', notes: 'LuStickyNote', full: 'LuMaximize', upload: 'LuUpload', eye: 'LuEye', reset: 'LuRotateCcw'
};

function iconSvg(name, color = '#F5F7FC', size = 24) {
  const comp = LU[ICONS[name] || 'LuSparkles'];
  return RDS.renderToStaticMarkup(React.createElement(comp, { color, size }));
}

const FA_DIG = '۰۱۲۳۴۵۶۷۸۹';
const fa = n => String(n).replace(/[0-9]/g, d => FA_DIG[d]);

module.exports = { slides, SECTIONS, COLORS, iconSvg, fa };
