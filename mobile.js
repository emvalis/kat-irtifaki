/* Mobil kart görünümü için tablo hücrelerine sütun etiketi ekler.
   app.js'e dokunmaz: tablo her yeniden çizildiğinde etiketleri günceller. */
(function () {
  var tb = document.getElementById('tb');
  if (!tb) return;
  var raf = 0;

  function label() {
    raf = 0;
    var ths = [].map.call(tb.querySelectorAll('thead th'), function (t) {
      return t.textContent.trim();
    });
    var rows = tb.querySelectorAll('tbody tr');
    for (var r = 0; r < rows.length; r++) {
      var cells = rows[r].children, i = 0;
      for (var c = 0; c < cells.length; c++) {
        var td = cells[c], l = ths[i] || '';
        if (td.getAttribute('data-label') !== l) td.setAttribute('data-label', l);
        i += td.colSpan || 1;
      }
    }
  }

  function sched() { if (!raf) raf = requestAnimationFrame(label); }

  new MutationObserver(sched).observe(tb, { childList: true, subtree: true });
  label();
})();
