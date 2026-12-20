// Tabel rapat (v1.40.2): berlaku untuk SEMUA tabel yang punya judul kolom (<thead>).
// - Lebar tabel mengikuti isinya (tidak dipaksa 100%), jadi kolom tidak melebar kosong.
// - Judul kolom yang panjang otomatis turun ke 2-3 baris (lihat CSS "Tabel rapat" di theme.css).
// - Isi sel yang pendek (angka, rupiah, tanggal, nama singkat) diberi tanda data-pendek supaya
//   tetap satu baris; isi panjang (keterangan, alamat, pesan) tetap boleh terlipat, dan judul
//   kolomnya diberi data-lebar supaya kolom itu tidak dipersempit.
// Memakai atribut, bukan class, supaya tidak tertimpa saat React memperbarui className.
const BATAS = 32;

function tandai() {
  document.querySelectorAll('table:has(> thead)').forEach(tabel => {
    const panjang = new Set(); // nomor kolom yg punya isi panjang
    tabel.querySelectorAll(':scope > tbody > tr > td, :scope > tfoot > tr > td').forEach(td => {
      const pendek = td.textContent.trim().length <= BATAS;
      if (pendek !== td.hasAttribute('data-pendek')) td.toggleAttribute('data-pendek', pendek);
      if (!pendek && td.colSpan === 1) panjang.add(td.cellIndex);
    });
    // Kolom berisi teks panjang (keterangan, alamat, pesan) dibiarkan selebar yg dibutuhkan.
    const judul = tabel.querySelectorAll(':scope > thead > tr:last-child > th');
    judul.forEach((th, i) => {
      const lebar = panjang.has(i);
      if (lebar !== th.hasAttribute('data-lebar')) th.toggleAttribute('data-lebar', lebar);
    });
  });
}

export function pasangRapikanTabel() {
  let antre = false;
  const jadwal = () => {
    if (antre) return;
    antre = true;
    requestAnimationFrame(() => { antre = false; tandai(); });
  };
  new MutationObserver(jadwal).observe(document.body, { childList: true, subtree: true, characterData: true });
  jadwal();
}
