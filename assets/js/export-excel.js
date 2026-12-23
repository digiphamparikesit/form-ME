// Ekspor tabel #matrixTable ke file Excel (.xlsx). Membutuhkan library ExcelJS.
async function exportExcel() {
  const table = document.getElementById('matrixTable');
  const barisBody = document.querySelectorAll('#matrixBody tr');

  if (!barisBody.length) {
    alert('Belum ada data. Klik "Tampilkan" terlebih dahulu.');
    return;
  }
  if (typeof ExcelJS === 'undefined') {
    alert('Library Excel gagal dimuat. Periksa koneksi internet.');
    return;
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Laporan Bulanan');

  const jumlahHeader = table.tHead.rows.length;
  const BARIS_JUDUL = 4; // 3 baris judul + 1 baris kosong
  const terisi = {};     // sel yang sudah dipakai (untuk colspan/rowspan)
  const lebar = [];
  const garis = { style: 'thin', color: { argb: 'FF000000' } };
  let jumlahKolom = 1;

  // Salin isi tabel
  Array.from(table.rows).forEach((tr, r) => {
    const baris = BARIS_JUDUL + r + 1;
    let kolom = 1;

    Array.from(tr.cells).forEach(td => {
      while (terisi[baris + ':' + kolom]) kolom++;

      const colspan = td.colSpan || 1;
      const rowspan = td.rowSpan || 1;
      const teks = (td.innerText || td.textContent || '').trim();
      const header = td.tagName === 'TH';
      // Angka dijadikan angka, kecuali yang diawali 0 (mis. nomor rekam medis)
      const nilai = /^(0|[1-9]\d{0,9})$/.test(teks) ? Number(teks) : teks;

      for (let i = 0; i < rowspan; i++) {
        for (let j = 0; j < colspan; j++) {
          terisi[(baris + i) + ':' + (kolom + j)] = true;
          const sel = sheet.getCell(baris + i, kolom + j);
          sel.border = { top: garis, left: garis, bottom: garis, right: garis };
          sel.alignment = {
            vertical: 'middle',
            horizontal: !header && (kolom === 2 || td.classList.contains('text-left')) ? 'left' : 'center',
            wrapText: true
          };
          if (header) {
            sel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBBF24' } };
            sel.font = { bold: true, color: { argb: 'FF78350F' } };
          }
        }
      }

      sheet.getCell(baris, kolom).value = nilai;
      if (colspan > 1 || rowspan > 1) {
        sheet.mergeCells(baris, kolom, baris + rowspan - 1, kolom + colspan - 1);
      }
      if (colspan === 1) {
        lebar[kolom] = Math.max(lebar[kolom] || 0, teks.length);
      }

      kolom += colspan;
      jumlahKolom = Math.max(jumlahKolom, kolom - 1);
    });
  });

  // Lebar kolom
  for (let k = 1; k <= jumlahKolom; k++) {
    sheet.getColumn(k).width = Math.min(Math.max((lebar[k] || 0) + 2, 5), 30);
  }

  // Judul laporan
  const periode = document.getElementById('printPeriode').textContent.trim();
  ['LAPORAN BULANAN MEDICATION ERROR', 'RSUD AM PARIKESIT', periode].forEach((teks, i) => {
    sheet.mergeCells(i + 1, 1, i + 1, jumlahKolom);
    const sel = sheet.getCell(i + 1, 1);
    sel.value = teks;
    sel.alignment = { horizontal: 'center' };
    sel.font = { bold: i < 2, size: i === 0 ? 14 : 11 };
  });

  // Bekukan header + 2 kolom pertama, atur cetak A4 landscape
  sheet.views = [{ state: 'frozen', xSplit: 2, ySplit: BARIS_JUDUL + jumlahHeader }];
  sheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: (BARIS_JUDUL + 1) + ':' + (BARIS_JUDUL + jumlahHeader)
  };

  // Unduh file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const dari = document.getElementById('filterDari').value;
  const sampai = document.getElementById('filterSampai').value;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = ['Laporan_ME', dari, sampai].filter(Boolean).join('_') + '.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
