const SUPABASE_URL = "https://dxajtfkjewarkcohnizt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4YWp0ZmtqZXdhcmtjb2huaXp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MjM3MjYsImV4cCI6MjExMjI5OTcyNn0.2oRM49BZNiBCwbrdikXKusqzpr4grQOqR0RGB9B1uUM";

const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Toggle menu mobile
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("open"));
  });
}

// Submit pendaftaran sekolah ke Supabase + konfirmasi WhatsApp
const formPendaftaran = document.getElementById("formPendaftaran");
const statusMsg = document.getElementById("statusMsg");

if (formPendaftaran) {
  formPendaftaran.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = formPendaftaran.querySelector('button[type="submit"]');
    const npsn = document.getElementById("npsnSekolah").value.trim() || null;
    const namaSekolah = document.getElementById("namaSekolah").value.trim();
    const jenjang = document.getElementById("jenjangSekolah").value;
    const modulAwal = document.getElementById("modulAwal").value;
    const namaPic = document.getElementById("namaPic").value.trim();
    const noWaPic = document.getElementById("noWaPic").value.trim();

    if (!namaSekolah || !jenjang || !namaPic || !noWaPic) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan data sekolah...";
    }

    if (statusMsg) {
      statusMsg.textContent = "";
      statusMsg.className = "status-msg";
    }

    let sekolahIdBaru = null;

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("sekolah")
        .insert([
          {
            npsn: npsn,
            nama_sekolah: namaSekolah,
            jenjang: jenjang,
            nama_pic: namaPic,
            no_wa_pic: noWaPic,
            status_akun: "trial"
          }
        ])
        .select("id")
        .single();

      if (!error && data) {
        sekolahIdBaru = data.id;
        if (statusMsg) {
          statusMsg.textContent =
            "Data sekolah berhasil tersimpan! Mengarahkan ke WhatsApp untuk aktivasi...";
          statusMsg.className = "status-msg success";
        }
      } else {
        console.error("Supabase insert error:", error);
        if (statusMsg) {
          statusMsg.textContent =
            error?.code === "23505"
              ? "NPSN sudah terdaftar. Mengarahkan konfirmasi ke WhatsApp..."
              : "Data diteruskan ke WhatsApp (periksa tabel/policy Supabase jika belum masuk).";
          statusMsg.className = "status-msg error";
        }
      }
    }

    const pesan = [
      "Halo Pak Ajiardin, saya mendaftarkan akun sekolah melalui *sekolah.edumarket.id*:",
      npsn ? `- NPSN: ${npsn}` : null,
      `- Nama Sekolah: ${namaSekolah}`,
      `- Jenjang: ${jenjang}`,
      `- Modul Awal: ${modulAwal}`,
      `- Penanggung Jawab: ${namaPic} (${noWaPic})`,
      sekolahIdBaru ? `- ID Sekolah: ${sekolahIdBaru}` : null
    ]
      .filter(Boolean)
      .join("\n");

    const waUrl = `https://wa.me/6285298875399?text=${encodeURIComponent(pesan)}`;
    window.open(waUrl, "_blank", "noopener");

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Daftar & Konfirmasi via WhatsApp";
    }
  });
}
