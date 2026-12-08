const SUPABASE_URL = "https://dxajtfkjewarkcohnizt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4YWp0ZmtqZXdhcmtjb2huaXp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MjM3MjYsImV4cCI6MjExMjI5OTcyNn0.2oRM49BZNiBCwbrdikXKusqzpr4grQOqR0RGB9B1uUM";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Toggle menu mobile
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
}

// Switch tab Daftar / Login
const tabDaftar = document.getElementById("tabDaftar");
const tabLogin = document.getElementById("tabLogin");
const formRegister = document.getElementById("formRegister");
const formLogin = document.getElementById("formLogin");

function showTab(mode) {
  if (mode === "login") {
    tabLogin.classList.add("active");
    tabDaftar.classList.remove("active");
    formLogin.classList.remove("hidden");
    formRegister.classList.add("hidden");
  } else {
    tabDaftar.classList.add("active");
    tabLogin.classList.remove("active");
    formRegister.classList.remove("hidden");
    formLogin.classList.add("hidden");
  }
}

tabDaftar?.addEventListener("click", () => showTab("daftar"));
tabLogin?.addEventListener("click", () => showTab("login"));
document.getElementById("navLoginBtn")?.addEventListener("click", () => showTab("login"));
document.getElementById("navDaftarBtn")?.addEventListener("click", () => showTab("daftar"));

// Tampilkan Dashboard Sekolah jika sudah login
async function renderDashboardSekolah(user) {
  const dashboardSection = document.getElementById("dashboardSection");
  if (!user || !dashboardSection) {
    dashboardSection?.classList.add("hidden");
    return;
  }

  const { data: sekolah } = await supabaseClient
    .from("sekolah")
    .select("id, npsn, nama_sekolah, jenjang, status_akun")
    .eq("admin_user_id", user.id)
    .maybeSingle();

  if (!sekolah) return;

  document.getElementById("dashNamaSekolah").textContent = sekolah.nama_sekolah;
  document.getElementById("dashMetaSekolah").textContent =
    `NPSN: ${sekolah.npsn || "-"} • Jenjang: ${sekolah.jenjang} • Email: ${user.email}`;

  // Teruskan identitas sekolah_id & npsn ke tautan aplikasi subdomain
  const queryParams = new URLSearchParams({
    sekolah_id: sekolah.id,
    npsn: sekolah.npsn || "",
    jenjang: sekolah.jenjang
  }).toString();

  document.getElementById("linkAbsensi").href = `https://absensi.edumarket.id/?${queryParams}`;
  document.getElementById("linkCbt").href = `https://cbt.edumarket.id/?${queryParams}`;
  document.getElementById("linkNilai").href = `https://nilai.edumarket.id/?${queryParams}`;
  document.getElementById("linkPpdb").href = `https://ppdb.edumarket.id/?${queryParams}`;

  // Simpan juga ke localStorage portal
  localStorage.setItem("disekolah_active_school", JSON.stringify(sekolah));

  dashboardSection.classList.remove("hidden");
  dashboardSection.scrollIntoView({ behavior: "smooth" });
}

// Cek sesi login saat halaman dimuat
(async () => {
  const { data } = await supabaseClient.auth.getSession();
  if (data?.session?.user) {
    await renderDashboardSekolah(data.session.user);
  }
})();

// Handle Registrasi Sekolah Baru -> Langsung Login & Aktif
formRegister?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = formRegister.querySelector('button[type="submit"]');
  const statusEl = document.getElementById("regStatus");

  const npsn = document.getElementById("regNpsn").value.trim();
  const namaSekolah = document.getElementById("regNamaSekolah").value.trim();
  const jenjang = document.getElementById("regJenjang").value;
  const picInfo = document.getElementById("regPic").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;

  btn.disabled = true;
  btn.textContent = "Membuat akun sekolah...";
  statusEl.textContent = "";
  statusEl.className = "status-msg";

  try {
    // 1. Buat akun di Supabase Auth
    const { data: authData, error: authErr } = await supabaseClient.auth.signUp({
      email,
      password
    });

    if (authErr) throw authErr;
    const userId = authData?.user?.id;
    if (!userId) throw new Error("Gagal membuat sesi login. Pastikan Confirm Email dimatikan di Supabase.");

    // 2. Simpan atau hubungkan data sekolah (jika NPSN sudah ada seperti SMKN 1 Wakatobi, tautkan akunnya)
    const { error: dbErr } = await supabaseClient
      .from("sekolah")
      .upsert(
        {
          npsn,
          nama_sekolah: namaSekolah,
          jenjang,
          nama_pic: picInfo,
          no_wa_pic: picInfo,
          email_admin: email,
          admin_user_id: userId,
          status_akun: "aktif"
        },
        { onConflict: "npsn" }
      );

    if (dbErr) throw dbErr;

    statusEl.textContent = "Pendaftaran berhasil! Membuka dashboard aplikasi sekolah...";
    statusEl.className = "status-msg success";

    await renderDashboardSekolah(authData.user);
  } catch (err) {
    console.error(err);
    statusEl.textContent = err.message || "Terjadi kendala saat mendaftar.";
    statusEl.className = "status-msg error";
  } finally {
    btn.disabled = false;
    btn.textContent = "Daftar & Langsung Masuk";
  }
});

// Handle Login Sekolah
formLogin?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = formLogin.querySelector('button[type="submit"]');
  const statusEl = document.getElementById("loginStatus");

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  btn.disabled = true;
  btn.textContent = "Memeriksa akun...";
  statusEl.textContent = "";
  statusEl.className = "status-msg";

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    statusEl.textContent = "Login berhasil!";
    statusEl.className = "status-msg success";

    await renderDashboardSekolah(data.user);
  } catch (err) {
    statusEl.textContent = "Email atau password salah. Silakan coba lagi.";
    statusEl.className = "status-msg error";
  } finally {
    btn.disabled = false;
    btn.textContent = "Masuk ke Portal Aplikasi";
  }
});

// Handle Logout
document.getElementById("btnLogout")?.addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  localStorage.removeItem("disekolah_active_school");
  document.getElementById("dashboardSection")?.classList.add("hidden");
});
