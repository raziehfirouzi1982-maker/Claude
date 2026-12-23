# نقشهٔ سه‌بعدی ایرانشهر، نسخهٔ ۲
زمین، ساختمان‌ها، پادگان‌ها و حرکت نیروها. لایهٔ اتصال به بازی: `map3dui.js` و `patch-v2.js`؛ روش ادغام: `map3d/INTEGRATE.md`، مجوزها: `map3d/LICENSES.md`.
صفحهٔ `map3d/demo.html` به `map.js`، `countries.js` و فونت وزیرمتن از پوشهٔ `v3/web` بازی نیاز دارد.
آزمون بدون مرورگر: `ROOT=<پوشهٔ web> node build/test/t1.js` (نیاز به بستهٔ sharp).
آزمون با خود بازی: `ROOT=<پوشهٔ web> node build/test/game/long.js e84 30` (نیاز به jsdom، gl، @napi-rs/canvas و sharp).
