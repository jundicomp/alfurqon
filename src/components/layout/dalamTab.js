import { createContext } from 'react';

// v1.41.0: halaman yg dipakai sebagai ISI TAB (mis. Profil Yayasan di dalam Pengaturan
// Yayasan) tidak menggambar judul/kerangka sendiri -- cukup isinya (lihat HalamanBertab.jsx).
export const DalamTabContext = createContext(false);
