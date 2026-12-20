/* ===== مسلم — التنزيل التلقائي أول مرة (بيبدأ على أي اتصال: واي فاي أو بيانات) ===== */
App.wifi = function () {
  try { if (window.Android && Android.isWifi) return !!Android.isWifi(); } catch (e) {}
  return true;
};
/* الاتصال: لا نحجب المستخدم بسبب شك. لو الجسر مش موجود أو وقع أو رجّع حاجة
   مش واضحة، نعتبرها متصلة ونسيب المحاولة نفسها تبان نتيجتها. */
App.online = function () {
  if (!(window.Android && Android.isOnline)) return true;
  try {
    var v = Android.isOnline();
    if (v === false || v === 0 || v === 'false' || v === '0') return false;
    return true;
  } catch (e) { return true; }
};
