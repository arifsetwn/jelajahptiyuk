// Delapan keterampilan dasar mengajar (Turney, 1973) yang dilatih saat
// microteaching. Setiap situasi melatih satu keterampilan.
export const skills = {
  membuka: "Membuka dan menutup pelajaran",
  bertanya: "Bertanya",
  penguatan: "Memberi penguatan",
  variasi: "Mengadakan variasi",
  menjelaskan: "Menjelaskan",
  diskusi: "Membimbing diskusi kelompok kecil",
  kelas: "Mengelola kelas",
  perorangan: "Mengajar kelompok kecil dan perorangan",
} as const;
export type SkillId = keyof typeof skills;

export type Mood =
  | "tenang" | "ngobrol" | "bosan" | "bingung"
  | "paham" | "senang" | "tanya" | "cemas";
export type Quality = "tepat" | "cukup" | "kurang";
export type Effect = { fokus: number; paham: number; nyaman: number };
export type Choice = {
  quality: Quality;
  text: string;
  reaction: string;
  why: string;
  effect: Effect;
};
export type Scenario = {
  id: string;
  skill: SkillId;
  stage: "awal" | "inti" | "akhir";
  title: string;
  story: string;
  // Satu suasana per kursi: Raka, Sinta, Bima (depan), Naya, Dimas, Putri (belakang).
  moods: readonly Mood[];
  choices: readonly Choice[];
};
export const students = ["Raka", "Sinta", "Bima", "Naya", "Dimas", "Putri"] as const;

const fx = (fokus: number, paham: number, nyaman: number): Effect => ({ fokus, paham, nyaman });

export const scenarios: readonly Scenario[] = [
  {
    id: "buka", skill: "membuka", stage: "awal",
    title: "Bel baru saja berbunyi",
    story: "Siswa masih asyik membahas game. Materi hari ini adalah algoritma. Bagaimana kamu membuka pelajaran?",
    moods: ["ngobrol", "tenang", "ngobrol", "tenang", "ngobrol", "tenang"],
    choices: [
      { quality: "tepat", effect: fx(12, 10, 8),
        text: "Tanya urutan mereka memasak mi instan, lalu kaitkan dengan algoritma",
        reaction: "Siswa berebut menyebutkan langkah. Algoritma langsung terasa dekat.",
        why: "Pembuka yang berangkat dari pengalaman siswa menarik perhatian sekaligus menyiapkan mereka untuk materi baru." },
      { quality: "cukup", effect: fx(4, 4, 1),
        text: "Sapa kelas, sebutkan tujuan belajar, lalu langsung masuk ke materi inti",
        reaction: "Kelas mulai tenang, tetapi sebagian masih memikirkan game tadi.",
        why: "Tujuan yang jelas itu penting. Tambahkan pertanyaan pemantik supaya siswa juga penasaran." },
      { quality: "kurang", effect: fx(-3, -5, -10),
        text: "Ketuk meja keras-keras dan minta semua siswa diam sebelum kamu mau mulai mengajar",
        reaction: "Kelas hening, tetapi suasananya tegang.",
        why: "Siswa diam karena kaget, bukan karena siap belajar. Hubungan dengan kelas ikut terganggu." },
    ],
  },
  {
    id: "tanya", skill: "bertanya", stage: "inti",
    title: "Pertanyaanmu dijawab hening",
    story: "Kamu bertanya, “Apa beda RAM dan penyimpanan?” Tidak ada yang menjawab. Apa langkahmu?",
    moods: ["bingung", "cemas", "tenang", "bingung", "cemas", "bingung"],
    choices: [
      { quality: "tepat", effect: fx(9, 13, 8),
        text: "Tunggu beberapa detik, lalu beri petunjuk: apa yang hilang saat laptop mati?",
        reaction: "Dua tangan terangkat. Jawabannya belum sempurna, tetapi arahnya benar.",
        why: "Waktu tunggu memberi siswa kesempatan berpikir, dan petunjuk kecil menuntun mereka menemukan jawaban sendiri." },
      { quality: "cukup", effect: fx(4, 4, 1),
        text: "Langsung tunjuk Raka, siswa yang biasanya paling cepat menjawab",
        reaction: "Raka menjawab benar. Siswa lain hanya mendengarkan.",
        why: "Pertanyaan terjawab, tetapi kamu belum tahu apakah siswa lain paham. Sebarkan giliran menjawab." },
      { quality: "kurang", effect: fx(-5, -9, -4),
        text: "Jawab sendiri pertanyaannya supaya waktu tidak habis dan materi selesai sesuai rencana",
        reaction: "Siswa mencatat tanpa banyak berpikir.",
        why: "Jika guru selalu menjawab sendiri, siswa belajar bahwa mereka cukup menunggu." },
    ],
  },
  {
    id: "puji", skill: "penguatan", stage: "inti",
    title: "Sinta memberanikan diri",
    story: "Sinta jarang bicara. Kali ini ia menjawab benar, tetapi suaranya pelan. Apa tanggapanmu?",
    moods: ["tenang", "tanya", "tenang", "tenang", "tenang", "bosan"],
    choices: [
      { quality: "tepat", effect: fx(9, 9, 12),
        text: "Puji alasan jawabannya secara spesifik, lalu ajak kelas melanjutkan idenya",
        reaction: "Sinta tersenyum. Putri ikut menambahkan pendapat.",
        why: "Pujian yang spesifik memberi tahu siswa apa yang sudah ia lakukan dengan baik, sehingga bisa diulangi." },
      { quality: "cukup", effect: fx(2, 2, 5),
        text: "Katakan “bagus” sambil tersenyum, kemudian lanjut ke soal berikutnya",
        reaction: "Sinta lega, tetapi teman-temannya tidak mendengar jawabannya.",
        why: "Sudah positif, hanya masih umum. Sebutkan bagian mana yang bagus dari jawabannya." },
      { quality: "kurang", effect: fx(-3, -3, -12),
        text: "Minta Sinta mengulang lebih keras karena suaranya tidak terdengar sampai ke belakang",
        reaction: "Sinta menunduk dan menggeleng pelan.",
        why: "Yang diperhatikan justru kekurangannya. Siswa yang pemalu bisa enggan mencoba lagi." },
    ],
  },
  {
    id: "variasi", skill: "variasi", stage: "inti",
    title: "Kelas mulai mengantuk",
    story: "Sudah 20 menit kamu menjelaskan jaringan komputer lewat slide. Beberapa siswa menguap. Apa langkahmu?",
    moods: ["bosan", "tenang", "bosan", "bosan", "ngobrol", "bosan"],
    choices: [
      { quality: "tepat", effect: fx(13, 9, 8),
        text: "Hentikan slide, ajak siswa memerankan paket data yang melewati router",
        reaction: "Siswa berdiri, tertawa, dan mulai berdebat soal jalur tercepat.",
        why: "Mengganti cara belajar memulihkan perhatian. Bergerak sambil memerankan konsep juga membantu mengingat." },
      { quality: "cukup", effect: fx(5, 3, 1),
        text: "Putar video singkat tentang jaringan, kemudian lanjutkan slide",
        reaction: "Perhatian kembali sebentar, lalu menurun lagi.",
        why: "Video sudah menambah variasi, tetapi siswa masih pasif. Beri mereka sesuatu untuk dikerjakan." },
      { quality: "kurang", effect: fx(-9, -7, -2),
        text: "Percepat penjelasan slide supaya materi selesai sebelum semua siswa telanjur tertidur",
        reaction: "Makin sedikit siswa yang mengikuti.",
        why: "Masalahnya cara penyampaian, bukan kecepatannya. Materi selesai belum tentu dipahami." },
    ],
  },
  {
    id: "jelas", skill: "menjelaskan", stage: "inti",
    title: "“Variabel itu apa, sih?”",
    story: "Wajah siswa bingung saat kamu menyebut variabel dalam pemrograman. Bagaimana kamu menjelaskannya?",
    moods: ["bingung", "bingung", "tanya", "bingung", "bingung", "tenang"],
    choices: [
      { quality: "tepat", effect: fx(9, 14, 7),
        text: "Ibaratkan kotak berlabel, isi bersama, lalu minta siswa memberi contoh",
        reaction: "“Oh, jadi skor game itu variabel!” seru Bima.",
        why: "Contoh yang dekat membuat konsep abstrak lebih mudah dibayangkan. Contoh dari siswa menunjukkan pemahaman mereka." },
      { quality: "cukup", effect: fx(3, 5, 1),
        text: "Ulangi definisinya lebih pelan dan tulis di papan tulis",
        reaction: "Siswa menyalin dengan rapi, tetapi masih ragu.",
        why: "Tulisan membantu, tetapi definisi yang sama belum tentu lebih jelas. Coba pakai contoh atau perumpamaan." },
      { quality: "kurang", effect: fx(-4, -9, -5),
        text: "Minta mereka menghafal definisi di buku karena akan keluar pada ujian minggu depan",
        reaction: "Siswa membuka buku dengan lesu.",
        why: "Hafal definisi berbeda dengan paham. Siswa akan kesulitan saat harus memakainya di kode." },
    ],
  },
  {
    id: "diskusi", skill: "diskusi", stage: "inti",
    title: "Satu orang menguasai diskusi",
    story: "Dalam diskusi kelompok, Bima terus bicara. Raka dan Sinta hanya diam. Apa yang kamu lakukan?",
    moods: ["bosan", "cemas", "ngobrol", "tenang", "tenang", "tenang"],
    choices: [
      { quality: "tepat", effect: fx(10, 9, 11),
        text: "Bagi peran pencatat, penanya, dan penyaji, lalu pantau gilirannya",
        reaction: "Sinta mulai bertanya, Raka mencatat, dan Bima menyiapkan presentasi.",
        why: "Peran yang jelas memberi setiap anggota alasan untuk ikut serta, tanpa mempermalukan siapa pun." },
      { quality: "cukup", effect: fx(3, 2, 4),
        text: "Ingatkan kelompok itu agar semua anggota ikut berbicara",
        reaction: "Raka bicara satu kalimat, lalu Bima kembali memimpin.",
        why: "Arahannya benar, tetapi siswa belum tahu caranya. Beri giliran atau peran yang jelas." },
      { quality: "kurang", effect: fx(-4, -6, -8),
        text: "Biarkan saja karena kelompok itu yang paling cepat menyelesaikan tugasnya",
        reaction: "Tugas selesai, tetapi hanya Bima yang memahaminya.",
        why: "Tujuan diskusi adalah semua anggota belajar, bukan sekadar cepat selesai." },
    ],
  },
  {
    id: "ramai", skill: "kelas", stage: "inti",
    title: "Obrolan di barisan belakang",
    story: "Saat kamu menulis di papan, Naya dan Dimas mengobrol makin keras. Apa langkah pertamamu?",
    moods: ["tenang", "tenang", "bingung", "ngobrol", "ngobrol", "cemas"],
    choices: [
      { quality: "tepat", effect: fx(13, 7, 10),
        text: "Dekati meja mereka sambil tetap mengajar, beri isyarat dengan tenang",
        reaction: "Keduanya kembali memperhatikan. Pelajaran tidak terputus.",
        why: "Mendekat dan memberi isyarat menghentikan gangguan kecil tanpa menyita perhatian seluruh kelas." },
      { quality: "cukup", effect: fx(5, 2, 2),
        text: "Berhenti sebentar dan sebut nama mereka dengan nada biasa",
        reaction: "Mereka diam, tetapi seluruh kelas menoleh ke belakang.",
        why: "Tegurannya sopan dan efektif, hanya saja pelajaran terhenti. Mulai dari isyarat yang lebih halus." },
      { quality: "kurang", effect: fx(-2, -5, -11),
        text: "Marahi mereka di depan kelas sampai semua siswa diam dan tidak berani bersuara",
        reaction: "Kelas sunyi. Siswa lain ikut takut bertanya.",
        why: "Gangguan kecil dibalas reaksi besar. Siswa yang takut salah akan berhenti bertanya." },
    ],
  },
  {
    id: "praktik", skill: "perorangan", stage: "inti",
    title: "Ada yang tertinggal, ada yang selesai",
    story: "Saat praktik membuat halaman web, Dimas tertinggal. Naya sudah selesai dan mulai bosan. Bagaimana kamu membaginya?",
    moods: ["tenang", "tenang", "tenang", "bosan", "bingung", "tenang"],
    choices: [
      { quality: "tepat", effect: fx(10, 12, 8),
        text: "Dampingi Dimas dengan langkah kecil, beri Naya tantangan tambahan",
        reaction: "Halaman Dimas akhirnya tampil. Naya sibuk mencoba animasi CSS.",
        why: "Setiap siswa mendapat bantuan atau tantangan yang sesuai dengan kemampuannya saat ini." },
      { quality: "cukup", effect: fx(3, 4, 2),
        text: "Minta Naya membantu Dimas sampai tugas temannya itu selesai",
        reaction: "Dimas selesai, tetapi banyak kode yang diketikkan Naya.",
        why: "Belajar dengan teman itu baik. Beri aturan agar Naya menjelaskan, bukan mengerjakan, dan tetap cek Dimas." },
      { quality: "kurang", effect: fx(-7, -4, -7),
        text: "Minta semua siswa berhenti dan menunggu sampai Dimas berhasil menyusul teman-temannya",
        reaction: "Dimas malu, dan siswa lain mulai gelisah.",
        why: "Kelas kehilangan waktu belajar, dan Dimas menjadi sorotan karena tertinggal." },
    ],
  },
  {
    id: "tutup", skill: "membuka", stage: "akhir",
    title: "Lima menit terakhir",
    story: "Materi sudah selesai dan siswa mulai berkemas. Bagaimana kamu menutup pelajaran?",
    moods: ["tenang", "tenang", "ngobrol", "ngobrol", "tenang", "bosan"],
    choices: [
      { quality: "tepat", effect: fx(8, 13, 9),
        text: "Ajak siswa merangkum, lalu tulis satu hal yang masih membingungkan",
        reaction: "Kamu pulang membawa enam catatan kecil untuk bahan pertemuan berikutnya.",
        why: "Siswa menguatkan ingatan dengan merangkum sendiri, dan kamu tahu bagian mana yang perlu diulang." },
      { quality: "cukup", effect: fx(2, 5, 2),
        text: "Rangkum sendiri poin pentingnya, lalu sebutkan tugas di rumah",
        reaction: "Siswa mencatat tugas sambil menutup tas.",
        why: "Rangkuman membantu, tetapi kamu belum tahu apa yang benar-benar dipahami siswa." },
      { quality: "kurang", effect: fx(-8, -6, -4),
        text: "Pakai lima menit terakhir untuk mengejar satu slide materi baru yang belum sempat dibahas",
        reaction: "Bel berbunyi di tengah penjelasan.",
        why: "Materi baru yang terburu-buru sulit dipahami, dan pelajaran berakhir tanpa kesimpulan." },
    ],
  },
];
