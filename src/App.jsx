import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Users,
  Receipt,
  Database,
  Plus,
  CheckCircle2,
  Clock,
  Home,
  Package,
  Search,
  Printer,
  X,
  ArrowRight,
  Sparkles,
  Terminal,
  Edit3,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { supabase } from './supabaseClient';

export default function App() {
  // State Database Real-Time dari Supabase
  const [pengguna, setPengguna] = useState([]);
  const [konsol, setKonsol] = useState([]);
  const [transaksi, setTransaksi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');

  // Navigasi & Filter
  const [activeTab, setActiveTab] = useState('denah'); // 'denah' | 'riwayat' | 'database'
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPendapatan, setFilterPendapatan] = useState('hari_ini'); // 'hari_ini' | 'semua'

  // State Slide-Over Drawer Kasir
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedKonsolId, setSelectedKonsolId] = useState('');
  const [customerMode, setCustomerMode] = useState('existing'); // 'existing' | 'new'
  const [selectedUserId, setSelectedUserId] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [jenisTrx, setJenisTrx] = useState('Main di Tempat');
  const [durasi, setDurasi] = useState(2);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Modal Struk Nota & Modal Tambah/Edit Konsol
  const [receiptData, setReceiptData] = useState(null);
  const [isAddKonsolOpen, setIsAddKonsolOpen] = useState(false);
  const [newKonsolId, setNewKonsolId] = useState('');
  const [newKonsolTipe, setNewKonsolTipe] = useState('PS5');
  const [newKonsolTarifJam, setNewKonsolTarifJam] = useState(15000);
  const [newKonsolTarifHari, setNewKonsolTarifHari] = useState(150000);
  const [editingKonsol, setEditingKonsol] = useState(null);

  // Log SQL Live untuk Presentasi SBD
  const [sqlLogs, setSqlLogs] = useState([
    {
      id: 1,
      time: new Date().toLocaleTimeString('id-ID'),
      action: 'CONNECT SUPABASE',
      query: 'SELECT * FROM pengguna, konsol, transaksi; -- Sinkronisasi Cloud 3NF'
    }
  ]);

  const addSqlLog = (action, query) => {
    setSqlLogs((prev) => [
      {
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString('id-ID'),
        action,
        query
      },
      ...prev.slice(0, 14)
    ]);
  };

  // Fetch Semua Data dari Supabase
  const fetchAllData = async () => {
    setLoading(true);
    setDbError('');
    try {
      const [resUser, resKonsol, resTrx] = await Promise.all([
        supabase.from('pengguna').select('*').order('id_user', { ascending: true }),
        supabase.from('konsol').select('*').order('id_konsol', { ascending: true }),
        supabase.from('transaksi').select('*').order('tgl_trx', { ascending: false })
      ]);

      if (resUser.error) throw resUser.error;
      if (resKonsol.error) throw resKonsol.error;
      if (resTrx.error) throw resTrx.error;

      setPengguna(resUser.data || []);
      setKonsol(resKonsol.data || []);
      setTransaksi(resTrx.data || []);

      if (resUser.data?.length > 0 && !selectedUserId) {
        setSelectedUserId(resUser.data[0].id_user);
      }
    } catch (err) {
      console.error('Supabase Error:', err);
      setDbError(
        err.message || 'Gagal terhubung ke Supabase. Periksa URL & Anon Key di supabaseClient.js'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Format Rupiah
  const formatRp = (angka) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(angka || 0);

  // Buka Drawer Kasir
  const openRentDrawer = (konsolObj = null) => {
    const tersediaList = konsol.filter((k) => k.status_konsol === 'Tersedia');
    if (konsolObj) {
      setSelectedKonsolId(konsolObj.id_konsol);
    } else if (tersediaList.length > 0) {
      setSelectedKonsolId(tersediaList[0].id_konsol);
    } else {
      setSelectedKonsolId('');
    }
    setCustomerMode('existing');
    if (pengguna.length > 0) setSelectedUserId(pengguna[0].id_user);
    setNewUserName('');
    setNewUserPhone('');
    setJenisTrx('Main di Tempat');
    setDurasi(2);
    setIsDrawerOpen(true);
  };

  // Hitung Total Bayar Otomatis
  const activeKonsolObj = konsol.find((k) => k.id_konsol === selectedKonsolId);
  const tarifSatuan = activeKonsolObj
    ? jenisTrx === 'Main di Tempat'
      ? activeKonsolObj.tarif_per_jam
      : activeKonsolObj.tarif_per_hari
    : 0;
  const totalBayar = tarifSatuan * (Number(durasi) || 0);

  // Helper membuat ID unik berikutnya agar tidak pernah bentrok PK
  const generateNextUserId = () => {
    const maxNum = pengguna.reduce((max, u) => {
      const num = parseInt(u.id_user.replace(/\D/g, ''), 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    return `USR-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const generateNextTrxId = () => {
    const year = new Date().getFullYear();
    const maxNum = transaksi.reduce((max, t) => {
      const parts = t.id_trx.split('-');
      const num = parseInt(parts[parts.length - 1], 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    return `TRX-${year}-${String(maxNum + 1).padStart(3, '0')}`;
  };

  // PROSEDUR 1 - 4: Terbitkan Transaksi Baru ke Supabase
  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    if (!activeKonsolObj || durasi < 1 || isSubmitting) return;

    setIsSubmitting(true);
    try {
      let finalUserId = selectedUserId;
      let finalUserName = '';
      let finalUserPhone = '';

      // Prosedur 1: Pendataan Pelanggan Baru jika dipilih
      if (customerMode === 'new') {
        if (!newUserName.trim() || !newUserPhone.trim()) {
          alert('Harap isi nama dan nomor telepon pelanggan baru!');
          setIsSubmitting(false);
          return;
        }
        finalUserId = generateNextUserId();
        finalUserName = newUserName.trim();
        finalUserPhone = newUserPhone.trim();

        const { error: errUser } = await supabase
          .from('pengguna')
          .insert([{ id_user: finalUserId, nama: finalUserName, no_tlp: finalUserPhone }]);
        if (errUser) throw errUser;

        addSqlLog(
          'INSERT PENGGUNA',
          `INSERT INTO pengguna (id_user, nama, no_tlp) VALUES ('${finalUserId}', '${finalUserName}', '${finalUserPhone}');`
        );
      } else {
        const existingUser = pengguna.find((u) => u.id_user === selectedUserId);
        finalUserName = existingUser?.nama || '-';
        finalUserPhone = existingUser?.no_tlp || '-';
      }

      // Prosedur 3: Penerbitan Rekam Transaksi Baru
      const newTrxId = generateNextTrxId();
      const nowIso = new Date().toISOString();

      const { error: errTrx } = await supabase.from('transaksi').insert([
        {
          id_trx: newTrxId,
          id_user: finalUserId,
          id_konsol: activeKonsolObj.id_konsol,
          tgl_trx: nowIso,
          jenis_trx: jenisTrx,
          durasi: Number(durasi),
          total_bayar: totalBayar,
          status_trx: 'Aktif'
        }
      ]);
      if (errTrx) throw errTrx;

      addSqlLog(
        'INSERT TRANSAKSI',
        `INSERT INTO transaksi (id_trx, id_user, id_konsol, jenis_trx, durasi, total_bayar, status_trx) VALUES ('${newTrxId}', '${finalUserId}', '${activeKonsolObj.id_konsol}', '${jenisTrx}', ${durasi}, ${totalBayar}, 'Aktif');`
      );

      // Prosedur 4: Pembaruan Status Konsol Otomatis (Mencegah Double Booking)
      const { error: errKonsol } = await supabase
        .from('konsol')
        .update({ status_konsol: jenisTrx })
        .eq('id_konsol', activeKonsolObj.id_konsol);
      if (errKonsol) throw errKonsol;

      addSqlLog(
        'UPDATE KONSOL',
        `UPDATE konsol SET status_konsol = '${jenisTrx}' WHERE id_konsol = '${activeKonsolObj.id_konsol}';`
      );

      // Refresh data dari Supabase & Tampilkan Struk Nota
      await fetchAllData();
      setIsDrawerOpen(false);
      setReceiptData({
        id_trx: newTrxId,
        tgl_trx: new Date(nowIso).toLocaleString('id-ID'),
        id_user: finalUserId,
        nama_user: finalUserName,
        no_tlp: finalUserPhone,
        id_konsol: activeKonsolObj.id_konsol,
        tipe_konsol: activeKonsolObj.tipe_konsol,
        jenis_trx: jenisTrx,
        durasi: Number(durasi),
        tarif_satuan: tarifSatuan,
        total_bayar: totalBayar
      });
    } catch (err) {
      alert('Gagal menyimpan transaksi ke Supabase: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // PROSEDUR 5: Penyelesaian Sesi & Pengembalian Unit (Sinkron Penuh ke Supabase)
  const handleCompleteSession = async (idKonsol) => {
    try {
      // 1. Update semua transaksi 'Aktif' untuk unit konsol ini menjadi 'Selesai'
      const { data: updatedTrx, error: errTrx } = await supabase
        .from('transaksi')
        .update({ status_trx: 'Selesai' })
        .eq('id_konsol', idKonsol)
        .eq('status_trx', 'Aktif')
        .select();

      if (errTrx) throw errTrx;

      if (!updatedTrx || updatedTrx.length === 0) {
        console.warn(
          'Tidak ada baris transaksi Aktif yang ter-update. Pastikan RLS pada tabel transaksi sudah di-DISABLE di Supabase.'
        );
      } else {
        addSqlLog(
          'UPDATE TRANSAKSI',
          `UPDATE transaksi SET status_trx = 'Selesai' WHERE id_konsol = '${idKonsol}' AND status_trx = 'Aktif'; (${updatedTrx.length} baris diperbarui)`
        );
      }

      // 2. Kembalikan status_konsol menjadi 'Tersedia'
      const { error: errKonsol } = await supabase
        .from('konsol')
        .update({ status_konsol: 'Tersedia' })
        .eq('id_konsol', idKonsol);

      if (errKonsol) throw errKonsol;

      addSqlLog(
        'UPDATE KONSOL',
        `UPDATE konsol SET status_konsol = 'Tersedia' WHERE id_konsol = '${idKonsol}';`
      );

      // 3. Ambil ulang data terbaru dari Supabase
      await fetchAllData();
    } catch (err) {
      alert('Gagal menyelesaikan sesi: ' + err.message);
    }
  };

  // Tambah Unit Konsol Baru ke Supabase
  const handleAddKonsol = async (e) => {
    e.preventDefault();
    if (!newKonsolId.trim()) return;
    const cleanId = newKonsolId.trim().toUpperCase();
    try {
      const { error } = await supabase.from('konsol').insert([
        {
          id_konsol: cleanId,
          tipe_konsol: newKonsolTipe,
          status_konsol: 'Tersedia',
          tarif_per_jam: Number(newKonsolTarifJam),
          tarif_per_hari: Number(newKonsolTarifHari)
        }
      ]);
      if (error) throw error;

      addSqlLog(
        'INSERT KONSOL',
        `INSERT INTO konsol VALUES ('${cleanId}', '${newKonsolTipe}', 'Tersedia', ${newKonsolTarifJam}, ${newKonsolTarifHari});`
      );
      setNewKonsolId('');
      setIsAddKonsolOpen(false);
      await fetchAllData();
    } catch (err) {
      alert('Gagal menambah unit konsol: ' + err.message);
    }
  };

  // Simpan Edit Tarif Konsol
  const handleUpdateTarif = async (e) => {
    e.preventDefault();
    if (!editingKonsol) return;
    try {
      const { error } = await supabase
        .from('konsol')
        .update({
          tarif_per_jam: Number(editingKonsol.tarif_per_jam),
          tarif_per_hari: Number(editingKonsol.tarif_per_hari)
        })
        .eq('id_konsol', editingKonsol.id_konsol);
      if (error) throw error;

      addSqlLog(
        'UPDATE TARIF',
        `UPDATE konsol SET tarif_per_jam = ${editingKonsol.tarif_per_jam}, tarif_per_hari = ${editingKonsol.tarif_per_hari} WHERE id_konsol = '${editingKonsol.id_konsol}';`
      );
      setEditingKonsol(null);
      await fetchAllData();
    } catch (err) {
      alert('Gagal memperbarui tarif: ' + err.message);
    }
  };

  // Statistik Ringkas & Filter Pendapatan (Hari Ini vs Semua)
  const totalTersedia = konsol.filter((k) => k.status_konsol === 'Tersedia').length;
  const totalMain = konsol.filter((k) => k.status_konsol === 'Main di Tempat').length;
  const totalDisewa = konsol.filter((k) => k.status_konsol === 'Disewa').length;

  const todayStr = new Date().toLocaleDateString('en-CA'); // Format YYYY-MM-DD sesuai waktu lokal
  const totalOmzet = transaksi
    .filter((item) => {
      if (filterPendapatan === 'semua') return true;
      if (!item.tgl_trx) return false;
      const trxDate = new Date(item.tgl_trx).toLocaleDateString('en-CA');
      return trxDate === todayStr;
    })
    .reduce((acc, item) => acc + (Number(item.total_bayar) || 0), 0);

  // Filter Konsol untuk Denah
  const filteredKonsol = konsol.filter((k) => {
    const matchStatus = filterStatus === 'Semua' || k.status_konsol === filterStatus;
    const matchSearch =
      k.id_konsol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.tipe_konsol.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div
      className="min-h-screen text-[#111318] font-sans selection:bg-[#2D31FA] selection:text-white"
      style={{
        backgroundColor: '#FAF8F5',
        backgroundImage: 'radial-gradient(#D5D0C5 1.25px, transparent 1.25px)',
        backgroundSize: '20px 20px'
      }}
    >
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-30 bg-white border-b-2 border-[#111318] px-4 md:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#2D31FA] border-2 border-[#111318] shadow-[3px_3px_0px_#111318] flex items-center justify-center text-white">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-lg md:text-xl tracking-tight uppercase">
                  PLAYZONE RENTAL POS
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-[#00B37E] text-white border border-[#111318] rounded-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  SUPABASE LIVE
                </span>
              </div>
              <p className="text-xs font-semibold text-neutral-600">
                Kelompok 6 • Sistem Basis Data (ERD 3NF)
              </p>
            </div>
          </div>

          {/* Menu Tab */}
          <nav className="flex items-center bg-[#FAF8F5] p-1 rounded-xl border-2 border-[#111318]">
            {[
              { id: 'denah', label: 'Denah & Kasir', icon: Home },
              { id: 'riwayat', label: 'Riwayat Transaksi', icon: Receipt },
              { id: 'database', label: 'Database & ERD 3NF', icon: Database }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-extrabold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#111318] text-white shadow-[2px_2px_0px_#2D31FA]'
                      : 'text-[#111318] hover:bg-black/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* CTA Buat Transaksi & Refresh */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchAllData}
              title="Sinkronkan ulang dengan Supabase"
              className="p-2.5 bg-white hover:bg-neutral-100 border-2 border-[#111318] rounded-xl shadow-[3px_3px_0px_#111318] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#2D31FA]' : ''}`} />
            </button>
            <button
              onClick={() => openRentDrawer(null)}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#FF5A1F] hover:bg-[#ff6d38] text-white font-black text-xs md:text-sm rounded-xl border-2 border-[#111318] shadow-[4px_4px_0px_#111318] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Transaksi Baru</span>
            </button>
          </div>
        </div>
      </header>

      {/* ALERT ERROR KONEKSI JIKA ADA */}
      {dbError && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 mt-5">
          <div className="bg-red-100 border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-black text-red-900 text-sm">Koneksi Supabase Belum Terhubung</h3>
              <p className="text-xs font-medium text-red-800 mt-1">{dbError}</p>
            </div>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* KPI SUMMARY BAR */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase text-neutral-500">Unit Tersedia</p>
              <p className="text-2xl md:text-3xl font-black text-[#00B37E] mt-1">
                {totalTersedia}{' '}
                <span className="text-sm font-bold text-neutral-500">/ {konsol.length}</span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#00B37E]/15 border-2 border-[#111318] flex items-center justify-center text-[#00B37E]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase text-neutral-500">Main di Tempat</p>
              <p className="text-2xl md:text-3xl font-black text-[#D97706] mt-1">{totalMain} Unit</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/20 border-2 border-[#111318] flex items-center justify-center text-[#D97706]">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase text-neutral-500">
                Disewa Bawa Pulang
              </p>
              <p className="text-2xl md:text-3xl font-black text-[#FF5A1F] mt-1">
                {totalDisewa} Unit
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#FF5A1F]/15 border-2 border-[#111318] flex items-center justify-center text-[#FF5A1F]">
              <Package className="w-6 h-6" />
            </div>
          </div>

          {/* KARTU TOTAL PENDAPATAN DENGAN FILTER HARI INI / SEMUA */}
          <div className="bg-[#2D31FA] text-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase text-blue-200">Total Pendapatan</p>
              <div className="flex items-center bg-[#111318]/40 p-0.5 rounded-lg border border-white/20 text-[10px] font-black">
                <button
                  type="button"
                  onClick={() => setFilterPendapatan('hari_ini')}
                  className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                    filterPendapatan === 'hari_ini'
                      ? 'bg-white text-[#2D31FA]'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => setFilterPendapatan('semua')}
                  className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                    filterPendapatan === 'semua'
                      ? 'bg-white text-[#2D31FA]'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  Semua
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <p className="text-xl md:text-2xl font-black">{formatRp(totalOmzet)}</p>
              <div className="w-9 h-9 rounded-xl bg-white/15 border-2 border-[#111318] flex items-center justify-center text-white shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>
        </section>

        {/* ================= TAB 1: DENAH UNIT & KASIR ================= */}
        {activeTab === 'denah' && (
          <section className="space-y-5">
            {/* Filter & Search Bar */}
            <div className="bg-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {['Semua', 'Tersedia', 'Main di Tempat', 'Disewa'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#111318] transition-all cursor-pointer ${
                      filterStatus === status
                        ? 'bg-[#111318] text-white shadow-[2px_2px_0px_#FF5A1F]'
                        : 'bg-[#FAF8F5] text-[#111318] hover:bg-neutral-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
                <input
                  type="text"
                  placeholder="Cari ID Konsol (PS5-01)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs font-bold bg-[#FAF8F5] border-2 border-[#111318] rounded-xl focus:outline-none focus:bg-white"
                />
              </div>
            </div>

            {/* Grid Kartu Unit Konsol */}
            {loading ? (
              <div className="bg-white border-2 border-[#111318] rounded-2xl p-12 text-center font-extrabold text-neutral-500">
                Memuat data unit konsol dari Supabase...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredKonsol.map((unit) => {
                  const isAvailable = unit.status_konsol === 'Tersedia';
                  const isMain = unit.status_konsol === 'Main di Tempat';
                  const activeTrx = transaksi.find(
                    (t) => t.id_konsol === unit.id_konsol && t.status_trx === 'Aktif'
                  );
                  const activeCustomer = activeTrx
                    ? pengguna.find((u) => u.id_user === activeTrx.id_user)
                    : null;

                  return (
                    <div
                      key={unit.id_konsol}
                      className="bg-white border-2 border-[#111318] shadow-[5px_5px_0px_#111318] rounded-2xl overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                    >
                      {/* Header Kartu */}
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-xs font-black border-2 border-[#111318] text-white ${
                                unit.tipe_konsol === 'PS5' ? 'bg-[#FF5A1F]' : 'bg-[#2D31FA]'
                              }`}
                            >
                              {unit.tipe_konsol}
                            </span>
                            <h3 className="text-xl font-black tracking-tight">{unit.id_konsol}</h3>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-black border-2 border-[#111318] ${
                              isAvailable
                                ? 'bg-[#00B37E] text-white'
                                : isMain
                                ? 'bg-[#FBBF24] text-[#111318]'
                                : 'bg-[#FF5A1F] text-white'
                            }`}
                          >
                            {unit.status_konsol}
                          </span>
                        </div>

                        {/* Tarif */}
                        <div className="grid grid-cols-2 gap-2.5 mt-4 bg-[#FAF8F5] p-3 rounded-xl border-2 border-[#111318]">
                          <div>
                            <p className="text-[11px] font-bold text-neutral-500 uppercase">
                              Main di Tempat
                            </p>
                            <p className="text-sm font-black text-[#111318]">
                              {formatRp(unit.tarif_per_jam)}
                              <span className="text-xs font-semibold text-neutral-500">/jam</span>
                            </p>
                          </div>
                          <div className="border-l-2 border-[#111318] pl-2.5">
                            <p className="text-[11px] font-bold text-neutral-500 uppercase">
                              Sewa Pulang
                            </p>
                            <p className="text-sm font-black text-[#111318]">
                              {formatRp(unit.tarif_per_hari)}
                              <span className="text-xs font-semibold text-neutral-500">/hari</span>
                            </p>
                          </div>
                        </div>

                        {/* Info Penyewa Aktif jika sedang dipakai */}
                        {!isAvailable && activeTrx && (
                          <div className="mt-3.5 p-3 rounded-xl bg-amber-50 border-2 border-[#111318] space-y-1">
                            <div className="flex items-center justify-between text-xs font-black">
                              <span className="text-[#2D31FA]">{activeTrx.id_trx}</span>
                              <span>
                                {activeTrx.durasi}{' '}
                                {activeTrx.jenis_trx === 'Main di Tempat' ? 'Jam' : 'Hari'}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-[#111318]">
                              Penyewa: {activeCustomer?.nama || activeTrx.id_user}
                            </p>
                            <p className="text-xs font-extrabold text-[#00B37E]">
                              Tagihan: {formatRp(activeTrx.total_bayar)}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Footer Aksi Kartu */}
                      <div className="px-5 pb-5 pt-1">
                        {isAvailable ? (
                          <button
                            onClick={() => openRentDrawer(unit)}
                            className="w-full py-2.5 px-4 bg-[#2D31FA] hover:bg-[#1e22d9] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#111318] shadow-[3px_3px_0px_#111318] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Sewa Unit Ini</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleCompleteSession(unit.id_konsol)}
                            className="w-full py-2.5 px-4 bg-[#00B37E] hover:bg-[#009b6d] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#111318] shadow-[3px_3px_0px_#111318] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Selesaikan Sesi</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: RIWAYAT TRANSAKSI ================= */}
        {activeTab === 'riwayat' && (
          <section className="bg-white border-2 border-[#111318] shadow-[5px_5px_0px_#111318] rounded-2xl overflow-hidden">
            <div className="p-5 border-b-2 border-[#111318] flex flex-wrap items-center justify-between gap-4 bg-[#FAF8F5]">
              <div>
                <h2 className="font-black text-lg uppercase">Riwayat Transaksi Penyewaan</h2>
                <p className="text-xs font-semibold text-neutral-600">
                  Hasil relasi JOIN tabel Transaksi, Pengguna, dan Konsol dari Supabase
                </p>
              </div>
              <span className="px-3 py-1 bg-[#111318] text-white text-xs font-black rounded-lg">
                Total: {transaksi.length} Transaksi
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-[#111318] bg-[#FAF8F5] text-[11px] font-black uppercase text-neutral-600">
                    <th className="py-3.5 px-4">ID Trx (PK)</th>
                    <th className="py-3.5 px-4">Pelanggan (FK)</th>
                    <th className="py-3.5 px-4">Unit Konsol (FK)</th>
                    <th className="py-3.5 px-4">Layanan & Durasi</th>
                    <th className="py-3.5 px-4">Total Bayar</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-neutral-200 text-xs font-bold">
                  {transaksi.map((trx) => {
                    const userObj = pengguna.find((u) => u.id_user === trx.id_user);
                    const konsolObj = konsol.find((k) => k.id_konsol === trx.id_konsol);
                    return (
                      <tr key={trx.id_trx} className="hover:bg-[#FAF8F5]">
                        <td className="py-3.5 px-4 font-black text-[#2D31FA]">{trx.id_trx}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-black text-[#111318]">
                            {userObj?.nama || trx.id_user}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {trx.id_user} • {userObj?.no_tlp || '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-neutral-100 border border-[#111318] font-black">
                            {trx.id_konsol} ({konsolObj?.tipe_konsol || '-'})
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>{trx.jenis_trx}</div>
                          <div className="text-[11px] text-neutral-500">
                            {trx.durasi} {trx.jenis_trx === 'Main di Tempat' ? 'Jam' : 'Hari'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-black text-[#111318]">
                          {formatRp(trx.total_bayar)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-black border border-[#111318] ${
                              trx.status_trx === 'Aktif'
                                ? 'bg-[#FBBF24] text-[#111318]'
                                : 'bg-[#00B37E] text-white'
                            }`}
                          >
                            {trx.status_trx}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() =>
                              setReceiptData({
                                id_trx: trx.id_trx,
                                tgl_trx: new Date(trx.tgl_trx).toLocaleString('id-ID'),
                                id_user: trx.id_user,
                                nama_user: userObj?.nama || trx.id_user,
                                no_tlp: userObj?.no_tlp || '-',
                                id_konsol: trx.id_konsol,
                                tipe_konsol: konsolObj?.tipe_konsol || 'PS',
                                jenis_trx: trx.jenis_trx,
                                durasi: trx.durasi,
                                tarif_satuan: Math.round(trx.total_bayar / trx.durasi),
                                total_bayar: trx.total_bayar
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-neutral-100 border-2 border-[#111318] rounded-lg font-black text-[11px] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Struk</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ================= TAB 3: DATABASE & ERD 3NF EXPLORER ================= */}
        {activeTab === 'database' && (
          <section className="space-y-6">
            {/* Live SQL Execution Console */}
            <div className="bg-[#111318] text-white border-2 border-[#111318] shadow-[5px_5px_0px_#2D31FA] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-[#00B37E]" />
                  <h3 className="font-black text-sm uppercase tracking-wider">
                    Live SQL Execution Log (PostgreSQL / Supabase)
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-neutral-400">
                  Real-time DML Monitor
                </span>
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto font-mono text-xs">
                {sqlLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white/5 border border-white/10 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center gap-2"
                  >
                    <span className="px-2 py-0.5 rounded bg-[#2D31FA] text-white font-bold text-[10px] w-fit shrink-0">
                      {log.time} • {log.action}
                    </span>
                    <code className="text-emerald-300 break-all">{log.query}</code>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Tabel Entitas 3NF */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tabel PENGGUNA */}
              <div className="bg-white border-2 border-[#111318] shadow-[5px_5px_0px_#111318] rounded-2xl overflow-hidden">
                <div className="p-4 bg-[#FAF8F5] border-b-2 border-[#111318] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#2D31FA]" />
                    <h3 className="font-black text-sm uppercase">Tabel 1: PENGGUNA (1)</h3>
                  </div>
                  <span className="text-[11px] font-black px-2 py-0.5 bg-blue-100 text-[#2D31FA] border border-[#111318] rounded">
                    PK: id_user
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-bold">
                    <thead className="bg-neutral-100 border-b-2 border-[#111318] text-[11px] uppercase">
                      <tr>
                        <th className="py-2.5 px-4">id_user (PK)</th>
                        <th className="py-2.5 px-4">nama</th>
                        <th className="py-2.5 px-4">no_tlp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {pengguna.map((u) => (
                        <tr key={u.id_user}>
                          <td className="py-2.5 px-4 font-black text-[#2D31FA]">{u.id_user}</td>
                          <td className="py-2.5 px-4">{u.nama}</td>
                          <td className="py-2.5 px-4 text-neutral-600">{u.no_tlp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabel KONSOL */}
              <div className="bg-white border-2 border-[#111318] shadow-[5px_5px_0px_#111318] rounded-2xl overflow-hidden">
                <div className="p-4 bg-[#FAF8F5] border-b-2 border-[#111318] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-[#FF5A1F]" />
                    <h3 className="font-black text-sm uppercase">Tabel 2: KONSOL (1)</h3>
                  </div>
                  <button
                    onClick={() => setIsAddKonsolOpen(true)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-[#111318] text-white text-[11px] font-black rounded-lg cursor-pointer hover:bg-neutral-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Unit</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-bold">
                    <thead className="bg-neutral-100 border-b-2 border-[#111318] text-[11px] uppercase">
                      <tr>
                        <th className="py-2.5 px-3">id_konsol (PK)</th>
                        <th className="py-2.5 px-3">tipe</th>
                        <th className="py-2.5 px-3">tarif/jam</th>
                        <th className="py-2.5 px-3">tarif/hari</th>
                        <th className="py-2.5 px-3 text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {konsol.map((k) => (
                        <tr key={k.id_konsol}>
                          <td className="py-2.5 px-3 font-black text-[#FF5A1F]">{k.id_konsol}</td>
                          <td className="py-2.5 px-3">{k.tipe_konsol}</td>
                          <td className="py-2.5 px-3">{formatRp(k.tarif_per_jam)}</td>
                          <td className="py-2.5 px-3">{formatRp(k.tarif_per_hari)}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => setEditingKonsol({ ...k })}
                              className="p-1.5 hover:bg-neutral-100 border border-[#111318] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ================= SLIDE-OVER DRAWER KASIR ================= */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white h-full border-l-4 border-[#111318] flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="p-5 bg-[#2D31FA] text-white border-b-2 border-[#111318] flex items-center justify-between">
                <div>
                  <h2 className="font-black text-lg uppercase">Terminal Kasir Sewa</h2>
                  <p className="text-xs text-blue-100 font-semibold">
                    Prosedur 1–4 • Simpan Langsung ke Supabase
                  </p>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 bg-white text-[#111318] rounded-xl border-2 border-[#111318] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form id="trx-form" onSubmit={handleCreateTransaction} className="p-5 space-y-5">
                {/* Step 1: Pilih Unit Konsol */}
                <div>
                  <label className="block text-xs font-black uppercase mb-1.5">
                    1. Unit Konsol Tersedia (FK: id_konsol)
                  </label>
                  <select
                    value={selectedKonsolId}
                    onChange={(e) => setSelectedKonsolId(e.target.value)}
                    required
                    className="w-full p-3 bg-[#FAF8F5] border-2 border-[#111318] rounded-xl text-sm font-extrabold focus:outline-none"
                  >
                    <option value="">-- Pilih Konsol Tersedia --</option>
                    {konsol
                      .filter((k) => k.status_konsol === 'Tersedia')
                      .map((k) => (
                        <option key={k.id_konsol} value={k.id_konsol}>
                          {k.id_konsol} ({k.tipe_konsol}) — {formatRp(k.tarif_per_jam)}/jam
                        </option>
                      ))}
                  </select>
                </div>

                {/* Step 2: Pendataan Pelanggan */}
                <div className="space-y-3">
                  <label className="block text-xs font-black uppercase">
                    2. Data Pelanggan (FK: id_user)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomerMode('existing')}
                      className={`py-2 px-3 rounded-xl text-xs font-black border-2 border-[#111318] cursor-pointer ${
                        customerMode === 'existing'
                          ? 'bg-[#111318] text-white'
                          : 'bg-[#FAF8F5] text-[#111318]'
                      }`}
                    >
                      Pelanggan Lama
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerMode('new')}
                      className={`py-2 px-3 rounded-xl text-xs font-black border-2 border-[#111318] cursor-pointer ${
                        customerMode === 'new'
                          ? 'bg-[#111318] text-white'
                          : 'bg-[#FAF8F5] text-[#111318]'
                      }`}
                    >
                      + Pelanggan Baru
                    </button>
                  </div>

                  {customerMode === 'existing' ? (
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full p-3 bg-[#FAF8F5] border-2 border-[#111318] rounded-xl text-sm font-extrabold"
                    >
                      {pengguna.map((u) => (
                        <option key={u.id_user} value={u.id_user}>
                          {u.id_user} — {u.nama} ({u.no_tlp})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-2.5 p-3.5 bg-[#FAF8F5] border-2 border-[#111318] rounded-xl">
                      <input
                        type="text"
                        placeholder="Nama Lengkap Pelanggan"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        className="w-full p-2.5 bg-white border-2 border-[#111318] rounded-lg text-xs font-bold"
                      />
                      <input
                        type="text"
                        placeholder="Nomor WhatsApp / Telepon (08xx...)"
                        value={newUserPhone}
                        onChange={(e) => setNewUserPhone(e.target.value)}
                        className="w-full p-2.5 bg-white border-2 border-[#111318] rounded-lg text-xs font-bold"
                      />
                    </div>
                  )}
                </div>

                {/* Step 3: Jenis Layanan & Durasi */}
                <div className="space-y-3">
                  <label className="block text-xs font-black uppercase">
                    3. Jenis Layanan & Durasi
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {['Main di Tempat', 'Disewa'].map((jenis) => (
                      <button
                        key={jenis}
                        type="button"
                        onClick={() => setJenisTrx(jenis)}
                        className={`p-3 rounded-xl border-2 border-[#111318] text-left cursor-pointer transition-all ${
                          jenisTrx === jenis
                            ? 'bg-[#FBBF24] shadow-[3px_3px_0px_#111318]'
                            : 'bg-[#FAF8F5]'
                        }`}
                      >
                        <div className="text-xs font-black">{jenis}</div>
                        <div className="text-[11px] font-bold text-neutral-700 mt-0.5">
                          {jenis === 'Main di Tempat' ? 'Tarif Per Jam' : 'Bawa Pulang / Hari'}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-600 mb-1">
                      Lama Durasi ({jenisTrx === 'Main di Tempat' ? 'Jam' : 'Hari'})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={durasi}
                      onChange={(e) => setDurasi(e.target.value)}
                      className="w-full p-3 bg-[#FAF8F5] border-2 border-[#111318] rounded-xl text-base font-black"
                    />
                  </div>
                </div>

                {/* Ringkasan Kalkulasi Total Bayar */}
                <div className="p-4 bg-[#111318] text-white rounded-2xl border-2 border-[#111318] space-y-1.5">
                  <div className="flex justify-between text-xs text-neutral-400 font-bold">
                    <span>Tarif Satuan</span>
                    <span>
                      {formatRp(tarifSatuan)} / {jenisTrx === 'Main di Tempat' ? 'jam' : 'hari'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/15">
                    <span className="text-xs font-black uppercase">Total Bayar</span>
                    <span className="text-2xl font-black text-[#00B37E]">
                      {formatRp(totalBayar)}
                    </span>
                  </div>
                </div>
              </form>
            </div>

            <div className="p-5 border-t-2 border-[#111318] bg-[#FAF8F5]">
              <button
                type="submit"
                form="trx-form"
                disabled={!activeKonsolObj || isSubmitting}
                className="w-full py-3.5 px-5 bg-[#FF5A1F] hover:bg-[#ff6d38] disabled:opacity-50 text-white font-black text-sm uppercase tracking-wider rounded-xl border-2 border-[#111318] shadow-[4px_4px_0px_#111318] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                {isSubmitting ? 'Menyimpan ke Supabase...' : 'Terbitkan Transaksi & Cetak Nota'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL STRUK NOTA TRANSAKSI ================= */}
      {receiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white w-full max-w-sm border-4 border-[#111318] shadow-[8px_8px_0px_#00B37E] rounded-2xl p-6 space-y-4">
            <div className="text-center border-b-2 border-dashed border-[#111318] pb-4">
              <div className="w-12 h-12 mx-auto bg-[#00B37E] text-white rounded-xl border-2 border-[#111318] flex items-center justify-center mb-2">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="font-black text-lg uppercase">PLAYZONE RENTAL POS</h3>
              <p className="text-xs font-bold text-neutral-500">Bukti Transaksi Resmi • Kelompok 6</p>
            </div>

            <div className="space-y-2 text-xs font-bold">
              <div className="flex justify-between">
                <span className="text-neutral-500">No. Transaksi</span>
                <span className="font-black text-[#2D31FA]">{receiptData.id_trx}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Waktu</span>
                <span>{receiptData.tgl_trx}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Pelanggan</span>
                <span>
                  {receiptData.nama_user} ({receiptData.id_user})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Unit Konsol</span>
                <span className="font-black">
                  {receiptData.id_konsol} ({receiptData.tipe_konsol})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Layanan</span>
                <span>
                  {receiptData.jenis_trx} ({receiptData.durasi}{' '}
                  {receiptData.jenis_trx === 'Main di Tempat' ? 'Jam' : 'Hari'})
                </span>
              </div>
            </div>

            <div className="border-t-2 border-dashed border-[#111318] pt-3 flex justify-between items-center">
              <span className="text-xs font-black uppercase">Total Lunas</span>
              <span className="text-xl font-black text-[#00B37E]">
                {formatRp(receiptData.total_bayar)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => window.print()}
                className="py-2.5 px-3 bg-[#FAF8F5] hover:bg-neutral-200 font-black text-xs rounded-xl border-2 border-[#111318] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Struk</span>
              </button>
              <button
                onClick={() => setReceiptData(null)}
                className="py-2.5 px-3 bg-[#111318] text-white font-black text-xs rounded-xl border-2 border-[#111318] cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TAMBAH UNIT KONSOL ================= */}
      {isAddKonsolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleAddKonsol}
            className="bg-white w-full max-w-sm border-4 border-[#111318] shadow-[8px_8px_0px_#2D31FA] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base uppercase">Tambah Unit Konsol Baru</h3>
              <button
                type="button"
                onClick={() => setIsAddKonsolOpen(false)}
                className="p-1.5 border-2 border-[#111318] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs font-bold">
              <div>
                <label className="block mb-1 uppercase">ID Konsol (PK)</label>
                <input
                  type="text"
                  placeholder="Contoh: PS5-04"
                  value={newKonsolId}
                  onChange={(e) => setNewKonsolId(e.target.value)}
                  required
                  className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block mb-1 uppercase">Tipe Konsol</label>
                <select
                  value={newKonsolTipe}
                  onChange={(e) => setNewKonsolTipe(e.target.value)}
                  className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                >
                  <option value="PS5">PS5</option>
                  <option value="PS4">PS4</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block mb-1 uppercase">Tarif / Jam</label>
                  <input
                    type="number"
                    value={newKonsolTarifJam}
                    onChange={(e) => setNewKonsolTarifJam(e.target.value)}
                    required
                    className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block mb-1 uppercase">Tarif / Hari</label>
                  <input
                    type="number"
                    value={newKonsolTarifHari}
                    onChange={(e) => setNewKonsolTarifHari(e.target.value)}
                    required
                    className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#2D31FA] text-white font-black text-xs uppercase rounded-xl border-2 border-[#111318] shadow-[3px_3px_0px_#111318] cursor-pointer"
            >
              Simpan ke Supabase
            </button>
          </form>
        </div>
      )}

      {/* ================= MODAL EDIT TARIF KONSOL ================= */}
      {editingKonsol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleUpdateTarif}
            className="bg-white w-full max-w-sm border-4 border-[#111318] shadow-[8px_8px_0px_#FF5A1F] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base uppercase">
                Edit Tarif {editingKonsol.id_konsol}
              </h3>
              <button
                type="button"
                onClick={() => setEditingKonsol(null)}
                className="p-1.5 border-2 border-[#111318] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs font-bold">
              <div>
                <label className="block mb-1 uppercase">Tarif Per Jam (Rp)</label>
                <input
                  type="number"
                  value={editingKonsol.tarif_per_jam}
                  onChange={(e) =>
                    setEditingKonsol({ ...editingKonsol, tarif_per_jam: e.target.value })
                  }
                  required
                  className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block mb-1 uppercase">Tarif Per Hari (Rp)</label>
                <input
                  type="number"
                  value={editingKonsol.tarif_per_hari}
                  onChange={(e) =>
                    setEditingKonsol({ ...editingKonsol, tarif_per_hari: e.target.value })
                  }
                  required
                  className="w-full p-2.5 border-2 border-[#111318] rounded-xl bg-[#FAF8F5]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#00B37E] text-white font-black text-xs uppercase rounded-xl border-2 border-[#111318] shadow-[3px_3px_0px_#111318] cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </form>
        </div>
      )}
    </div>
  );
}