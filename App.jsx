import { useEffect, useState } from "react";
import "./App.css";

const initialDoctors = [
  {
    id: 1,
    name: "ডা. মোহাম্মদ হাসান",
    degree: "এমবিবিএস, এমডি",
    specialty: "হৃদরোগ বিশেষজ্ঞ",
    hospitals: [
      { name: "সিটি হাসপাতাল", whatsapp: "", fee: 800, days: "রবি, মঙ্গল, বৃহস্পতি", times: ["সকাল ১০টা", "সকাল ১১টা", "দুপুর ১২টা"] },
      { name: "লাইফ কেয়ার হাসপাতাল", whatsapp: "", fee: 1000, days: "শনি, সোম, বুধ", times: ["বিকাল ৫টা", "সন্ধ্যা ৬টা", "রাত ৭টা"] },
    ],
  },
  {
    id: 2,
    name: "ডা. সুমাইয়া আক্তার",
    degree: "এমবিবিএস, এফসিপিএস",
    specialty: "গাইনি বিশেষজ্ঞ",
    hospitals: [
      { name: "লাইফ কেয়ার হাসপাতাল", whatsapp: "", fee: 700, days: "রবি, মঙ্গল, বৃহস্পতি", times: ["সকাল ১০টা", "দুপুর ১২টা"] },
      { name: "আধুনিক হাসপাতাল", whatsapp: "", fee: 900, days: "শনি, সোম, বুধ", times: ["বিকাল ৪টা", "সন্ধ্যা ৬টা"] },
    ],
  },
  {
    id: 3,
    name: "ডা. আব্দুল্লাহ",
    degree: "এমবিবিএস, এমডি",
    specialty: "শিশু বিশেষজ্ঞ",
    hospitals: [
      { name: "আধুনিক হাসপাতাল", whatsapp: "", fee: 600, days: "রবি, মঙ্গল, বৃহস্পতি", times: ["সকাল ৯টা", "সকাল ১১টা"] },
    ],
  },
];

const emptyDoctor = { name: "", englishName: "", degree: "", specialty: "" };
const emptyHospital = { name: "", englishName: "", whatsapp: "", adminEmail: "", adminPassword: "" };
const emptySchedule = { hospitalName: "", fee: "", days: "", times: "" };
const emptyHospitalDoctor = { name: "", englishName: "", degree: "", specialty: "", fee: "", days: "", times: "" };

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

// ছবি ছোট করে রাখা হয়, যাতে browser storage দ্রুত পূর্ণ না হয়।
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("সঠিক ছবির ফাইল নির্বাচন করুন।"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("ছবিটি খোলা যায়নি।"));
      image.onload = () => {
        const maxSize = 500;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function DoctorPhoto({ doctor, className = "doctor-image" }) {
  return (
    <div className={className}>
      {doctor.photo ? (
        <img src={doctor.photo} alt={doctor.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
      ) : "👨‍⚕️"}
    </div>
  );
}

function App() {
  const [doctors, setDoctors] = useState(() => readStorage("doctorsheba_doctors", initialDoctors));
  const [hospitals, setHospitals] = useState(() => {
    const saved = readStorage("doctorsheba_hospitals", null);
    if (saved) return saved;
    const oldDoctors = readStorage("doctorsheba_doctors", initialDoctors);
    const unique = new Map();
    oldDoctors.forEach((doctor) => (doctor.hospitals || []).forEach((hospital) => {
      if (!unique.has(hospital.name)) unique.set(hospital.name, {
        id: Date.now() + unique.size, name: hospital.name, englishName: hospital.englishName || "",
        whatsapp: hospital.whatsapp || "", adminEmail: "", adminPassword: "",
      });
    }));
    return Array.from(unique.values());
  });

  const [search, setSearch] = useState("");
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [selectedHospital, setSelectedHospital] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");

  const [adminPage, setAdminPage] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [activeHospital, setActiveHospital] = useState(null);
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
  const [doctorPhoto, setDoctorPhoto] = useState("");
  const [scheduleForm, setScheduleForm] = useState(emptySchedule);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [hospitalForm, setHospitalForm] = useState(emptyHospital);
  const [editingHospitalId, setEditingHospitalId] = useState(null);
  const [adminMessage, setAdminMessage] = useState("");
  const [hospitalDoctorForm, setHospitalDoctorForm] = useState(emptyHospitalDoctor);
  const [hospitalDoctorPhoto, setHospitalDoctorPhoto] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("doctorsheba_doctors", JSON.stringify(doctors));
    } catch {
      alert("ছবির কারণে ব্রাউজারের স্টোরেজ পূর্ণ হয়েছে। ছোট ছবি ব্যবহার করুন।");
    }
  }, [doctors]);

  useEffect(() => {
    try {
      localStorage.setItem("doctorsheba_hospitals", JSON.stringify(hospitals));
    } catch {
      alert("হাসপাতালের তথ্য সংরক্ষণ করা যায়নি।");
    }
  }, [hospitals]);

  const filteredDoctors = doctors.filter((doctor) => {
    const d = search.toLowerCase().trim();
    const h = hospitalSearch.toLowerCase().trim();
    return (
      (doctor.name.toLowerCase().includes(d) ||
        (doctor.englishName || "").toLowerCase().includes(d) ||
        doctor.specialty.toLowerCase().includes(d) ||
        doctor.degree.toLowerCase().includes(d)) &&
      (doctor.hospitals || []).some((hospital) =>
        hospital.name.toLowerCase().includes(h) ||
        (hospital.englishName || "").toLowerCase().includes(h)
      )
    );
  });

  const currentHospital = bookingDoctor?.hospitals.find((hospital) => hospital.name === selectedHospital);
  const ownDoctors = doctors.filter((doctor) =>
    (doctor.hospitals || []).some((hospital) => hospital.name === activeHospital?.name)
  );

  function openBooking(doctor) {
    setBookingDoctor(doctor);
    setSelectedHospital(doctor.hospitals[0]?.name || "");
    setSelectedTime("");
    setPatientName("");
    setPhone("");
    setDate("");
    setMessage("");
  }

  function closeBooking() {
    setBookingDoctor(null);
    setMessage("");
  }

  function sendWhatsApp(e) {
    e.preventDefault();
    if (!currentHospital || !selectedTime) return alert("হাসপাতাল ও সময় নির্বাচন করুন।");
    const number = (currentHospital.whatsapp || "").replace(/\D/g, "");
    if (!/^8801[3-9]\d{8}$/.test(number)) return alert("এই হাসপাতালের সঠিক WhatsApp নম্বর এখনো যোগ করা হয়নি।");

    const bookingMessage = `নতুন সিরিয়াল অনুরোধ - DoctorSheba

রোগীর নাম: ${patientName}
রোগীর মোবাইল: ${phone}
ডাক্তার: ${bookingDoctor.name}${bookingDoctor.englishName ? ` (${bookingDoctor.englishName})` : ""}
হাসপাতাল: ${currentHospital.name}${currentHospital.englishName ? ` (${currentHospital.englishName})` : ""}
তারিখ: ${date}
সময়: ${selectedTime}
সিরিয়াল ফি: ৳${currentHospital.fee}

এটি একটি সিরিয়াল অনুরোধ, এখনো নিশ্চিত নয়।`;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(bookingMessage)}`, "_blank", "noopener,noreferrer");
    setMessage("WhatsApp খুলেছে। মেসেজটি দেখে Send চাপুন। হাসপাতাল গ্রহণ না করা পর্যন্ত সিরিয়াল নিশ্চিত নয়।");
  }

  function handleLogin(e) {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail === "admin@doctorsheba.com" && password === "123456") {
      setLoggedIn(true);
      setUserRole("main");
      setActiveHospital(null);
      setActiveMenu("dashboard");
      setLoginError("");
      setPassword("");
      return;
    }

    const matchedHospital = hospitals.find((hospital) =>
      (hospital.adminEmail || "").trim().toLowerCase() === normalizedEmail &&
      hospital.adminPassword === password
    );

    if (matchedHospital) {
      setLoggedIn(true);
      setUserRole("hospital");
      setActiveHospital(matchedHospital);
      setActiveMenu("dashboard");
      setLoginError("");
      setPassword("");
    } else {
      setLoginError("ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।");
    }
  }

  function updateDoctorField(e) {
    setDoctorForm({ ...doctorForm, [e.target.name]: e.target.value });
  }

  function updateScheduleField(e) {
    setScheduleForm({ ...scheduleForm, [e.target.name]: e.target.value });
  }

  async function handleMainDoctorPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setDoctorPhoto(await compressImage(file));
    } catch (error) {
      alert(error.message);
    }
    e.target.value = "";
  }

  async function handleHospitalDoctorPhoto(e, doctorId) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const photo = await compressImage(file);
      setDoctors((old) => old.map((doctor) => doctor.id === doctorId ? { ...doctor, photo } : doctor));
      setAdminMessage("ডাক্তারের ছবি আপডেট হয়েছে।");
    } catch (error) {
      alert(error.message);
    }
    e.target.value = "";
  }

  async function handleOwnNewDoctorPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setHospitalDoctorPhoto(await compressImage(file));
    } catch (error) {
      alert(error.message);
    }
    e.target.value = "";
  }

  function addDoctorSchedule() {
    if (!scheduleForm.hospitalName) return alert("হাসপাতাল নির্বাচন করুন।");
    if (doctorSchedules.some((item) => item.name === scheduleForm.hospitalName)) return alert("এই হাসপাতালটি ইতিমধ্যে যোগ করা হয়েছে।");
    const selected = hospitals.find((hospital) => hospital.name === scheduleForm.hospitalName);
    if (!selected) return alert("হাসপাতাল পাওয়া যায়নি।");

    setDoctorSchedules((old) => [...old, {
      name: selected.name, englishName: selected.englishName || "", whatsapp: selected.whatsapp || "",
      fee: Number(scheduleForm.fee) || 0, days: scheduleForm.days.trim(),
      times: scheduleForm.times.split(",").map((time) => time.trim()).filter(Boolean),
    }]);
    setScheduleForm(emptySchedule);
  }

  function removeDoctorSchedule(name) {
    setDoctorSchedules((old) => old.filter((hospital) => hospital.name !== name));
  }

  function saveDoctor(e) {
    e.preventDefault();
    if (!doctorSchedules.length) return alert("অন্তত একটি হাসপাতাল যোগ করুন।");
    const data = {
      ...doctorForm,
      name: doctorForm.name.trim(),
      englishName: doctorForm.englishName.trim(),
      degree: doctorForm.degree.trim(),
      specialty: doctorForm.specialty.trim(),
      photo: doctorPhoto,
      hospitals: doctorSchedules,
    };
    if (editingId !== null) {
      setDoctors((old) => old.map((doctor) =>
        doctor.id === editingId ? { ...doctor, ...data, photo: doctorPhoto || doctor.photo || "" } : doctor
      ));
      setAdminMessage("ডাক্তারের তথ্য আপডেট হয়েছে।");
    } else {
      setDoctors((old) => [...old, { id: Date.now(), ...data }]);
      setAdminMessage("নতুন ডাক্তার যোগ হয়েছে।");
    }
    resetDoctorForm();
  }

  function resetDoctorForm() {
    setDoctorForm(emptyDoctor);
    setDoctorPhoto("");
    setScheduleForm(emptySchedule);
    setDoctorSchedules([]);
    setEditingId(null);
  }

  function editDoctor(doctor) {
    setDoctorForm({
      name: doctor.name, englishName: doctor.englishName || "",
      degree: doctor.degree, specialty: doctor.specialty,
    });
    setDoctorPhoto(doctor.photo || "");
    setDoctorSchedules((doctor.hospitals || []).map((hospital) => {
      const registry = hospitals.find((item) => item.name === hospital.name);
      return { ...hospital, whatsapp: registry?.whatsapp || hospital.whatsapp || "", times: hospital.times || [] };
    }));
    setScheduleForm(emptySchedule);
    setEditingId(doctor.id);
    setAdminMessage("");
    setActiveMenu("doctorAdd");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteDoctor(id) {
    if (window.confirm("এই ডাক্তারকে মুছে ফেলতে চান?")) {
      setDoctors((old) => old.filter((doctor) => doctor.id !== id));
      if (editingId === id) resetDoctorForm();
      setAdminMessage("ডাক্তারের তথ্য মুছে ফেলা হয়েছে।");
    }
  }

  function saveHospital(e) {
    e.preventDefault();
    const name = hospitalForm.name.trim();
    const englishName = hospitalForm.englishName.trim();
    const whatsapp = hospitalForm.whatsapp.trim();
    const adminEmail = hospitalForm.adminEmail.trim();
    const adminPassword = hospitalForm.adminPassword;

    if (!name) return alert("হাসপাতালের নাম লিখুন।");
    if (adminEmail && !adminPassword) return alert("হাসপাতাল অ্যাডমিনের পাসওয়ার্ড দিন।");
    if (adminPassword && !adminEmail) return alert("হাসপাতাল অ্যাডমিনের ইমেইল দিন।");

    const duplicate = hospitals.some((hospital) =>
      hospital.name.toLowerCase() === name.toLowerCase() && hospital.id !== editingHospitalId
    );
    if (duplicate) return alert("এই হাসপাতালটি আগে থেকেই যোগ করা আছে।");

    const duplicateEmail = adminEmail && hospitals.some((hospital) =>
      (hospital.adminEmail || "").toLowerCase() === adminEmail.toLowerCase() && hospital.id !== editingHospitalId
    );
    if (duplicateEmail) return alert("এই অ্যাডমিন ইমেইলটি অন্য হাসপাতালে ব্যবহার করা হয়েছে।");

    if (editingHospitalId !== null) {
      const oldHospital = hospitals.find((hospital) => hospital.id === editingHospitalId);
      const updated = {
        ...oldHospital, name, englishName, whatsapp, adminEmail,
        adminPassword: adminPassword || oldHospital.adminPassword || "",
      };
      setHospitals((old) => old.map((hospital) => hospital.id === editingHospitalId ? updated : hospital));
      if (oldHospital) {
        setDoctors((old) => old.map((doctor) => ({
          ...doctor,
          hospitals: (doctor.hospitals || []).map((item) =>
            item.name === oldHospital.name ? { ...item, name, englishName, whatsapp } : item
          ),
        })));
      }
      setAdminMessage("হাসপাতালের তথ্য ও অ্যাডমিন অ্যাকাউন্ট আপডেট হয়েছে।");
    } else {
      setHospitals((old) => [...old, { id: Date.now(), name, englishName, whatsapp, adminEmail, adminPassword }]);
      setAdminMessage("নতুন হাসপাতাল ও অ্যাডমিন অ্যাকাউন্ট যোগ হয়েছে।");
    }
    setHospitalForm(emptyHospital);
    setEditingHospitalId(null);
  }

  function editHospital(hospital) {
    setHospitalForm({
      name: hospital.name, englishName: hospital.englishName || "", whatsapp: hospital.whatsapp || "",
      adminEmail: hospital.adminEmail || "", adminPassword: hospital.adminPassword || "",
    });
    setEditingHospitalId(hospital.id);
    setAdminMessage("");
    setActiveMenu("hospitalAdd");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteHospital(hospital) {
    if (!window.confirm(`আপনি কি "${hospital.name}" মুছে ফেলতে চান? এই হাসপাতালের ডাক্তারদের তালিকা থেকেও হাসপাতালটি বাদ যাবে।`)) return;
    setHospitals((old) => old.filter((item) => item.id !== hospital.id));
    setDoctors((old) => old.map((doctor) => ({
      ...doctor, hospitals: (doctor.hospitals || []).filter((item) => item.name !== hospital.name),
    })));
    if (selectedHospital === hospital.name) setSelectedHospital("");
    setHospitalForm(emptyHospital);
    setEditingHospitalId(null);
    setAdminMessage("হাসপাতাল মুছে ফেলা হয়েছে।");
  }

  function updateHospitalDoctorField(e) {
    setHospitalDoctorForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  }

  function addDoctorFromHospitalAdmin(e) {
    e.preventDefault();
    if (!activeHospital) return;
    const form = hospitalDoctorForm;
    if (!form.name.trim() || !form.degree.trim() || !form.specialty.trim()) {
      return alert("ডাক্তারের নাম, ডিগ্রি ও বিশেষজ্ঞ লিখুন।");
    }

    const alreadyExists = doctors.some((doctor) =>
      doctor.name.trim().toLowerCase() === form.name.trim().toLowerCase() &&
      (doctor.hospitals || []).some((hospital) => hospital.name === activeHospital.name)
    );
    if (alreadyExists) return alert("এই ডাক্তার ইতিমধ্যে আপনার হাসপাতালে যোগ করা আছে।");

    const hospitalSchedule = {
      name: activeHospital.name,
      englishName: activeHospital.englishName || "",
      whatsapp: activeHospital.whatsapp || "",
      fee: Number(form.fee) || 0,
      days: form.days.trim(),
      times: form.times.split(",").map((time) => time.trim()).filter(Boolean),
    };

    setDoctors((old) => [...old, {
      id: Date.now(),
      name: form.name.trim(),
      englishName: form.englishName.trim(),
      degree: form.degree.trim(),
      specialty: form.specialty.trim(),
      photo: hospitalDoctorPhoto,
      hospitals: [hospitalSchedule],
    }]);
    setHospitalDoctorForm(emptyHospitalDoctor);
    setHospitalDoctorPhoto("");
    setAdminMessage("আপনার হাসপাতালে নতুন ডাক্তার যোগ হয়েছে।");
  }

  function removeDoctorFromOwnHospital(doctor) {
    if (!activeHospital) return;
    if (!window.confirm(`${doctor.name}-কে ${activeHospital.name} থেকে বাদ দিতে চান?`)) return;
    setDoctors((old) => old.map((item) => item.id === doctor.id
      ? { ...item, hospitals: (item.hospitals || []).filter((hospital) => hospital.name !== activeHospital.name) }
      : item
    ));
    setAdminMessage("ডাক্তারকে হাসপাতাল থেকে বাদ দেওয়া হয়েছে।");
  }

  function updateOwnHospital(e) {
    e.preventDefault();
    const name = activeHospital.name;
    const whatsapp = activeHospital.whatsapp || "";
    setHospitals((old) => old.map((hospital) => hospital.id === activeHospital.id ? { ...hospital, whatsapp } : hospital));
    setDoctors((old) => old.map((doctor) => ({
      ...doctor,
      hospitals: (doctor.hospitals || []).map((hospital) => hospital.name === name ? { ...hospital, whatsapp } : hospital),
    })));
    setAdminMessage("হাসপাতালের WhatsApp নম্বর আপডেট হয়েছে।");
  }

  function logout() {
    setLoggedIn(false);
    setUserRole("");
    setActiveHospital(null);
    setAdminPage(false);
    setActiveMenu("dashboard");
    setEmail("");
    setPassword("");
    resetDoctorForm();
    setHospitalForm(emptyHospital);
    setEditingHospitalId(null);
    setAdminMessage("");
    setHospitalDoctorForm(emptyHospitalDoctor);
    setHospitalDoctorPhoto("");
  }

  const menuButton = (key, label) => (
    <button className={activeMenu === key ? "active" : ""} onClick={() => { setActiveMenu(key); setAdminMessage(""); }}>
      {label}
    </button>
  );

  if (adminPage) {
    return (
      <div className="admin-app">
        {!loggedIn ? (
          <div className="admin-login-wrap">
            <form className="admin-login" onSubmit={handleLogin}>
              <div className="admin-logo">🩺</div>
              <h1>DoctorSheba Admin</h1>
              <p>অ্যাডমিন প্যানেলে প্রবেশ করুন</p>
              <label>ইমেইল</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Admin email" required />
              <label>পাসওয়ার্ড</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
              {loginError && <p className="admin-error">{loginError}</p>}
              <button type="submit" className="admin-primary-button">লগইন করুন</button>
              <button type="button" className="admin-back-button" onClick={() => setAdminPage(false)}>ওয়েবসাইটে ফিরে যান</button>
            </form>
          </div>
        ) : userRole === "hospital" && activeHospital ? (
          <div className="admin-layout">
            <aside className="admin-sidebar" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
              <h2>🏥 {activeHospital.name}</h2>
              <p>Hospital Admin</p>
              {menuButton("dashboard", "Dashboard")}
              {menuButton("ownDoctorAdd", "ডাক্তার যোগ করুন")}
              {menuButton("ownDoctorList", "আমাদের ডাক্তার")}
              {menuButton("ownSettings", "হাসপাতালের তথ্য")}
              <button onClick={() => setAdminPage(false)}>ওয়েবসাইট দেখুন</button>
              <button type="button" className="admin-sidebar-logout" onClick={logout} style={{ marginTop: "auto", background: "rgba(220, 60, 75, 0.18)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff" }}>Logout</button>
            </aside>
            <main className="admin-main">
              <div className="admin-topbar">
                <div><h1>Hospital Dashboard</h1><p>{activeHospital.name} পরিচালনা করুন</p></div>
              </div>

              {activeMenu === "dashboard" && (
                <>
                  <div className="admin-stats">
                    <div className="admin-stat-card"><span>🏥</span><h2>১</h2><p>আপনার হাসপাতাল</p></div>
                    <div className="admin-stat-card"><span>👨‍⚕️</span><h2>{ownDoctors.length}</h2><p>হাসপাতালের ডাক্তার</p></div>
                    <div className="admin-stat-card"><span>📅</span><h2>০</h2><p>অনলাইন সিরিয়াল অনুরোধ</p></div>
                  </div>
                  <section className="admin-panel-card">
                    <h2>Dashboard</h2>
                    <p>এখানে আপনার হাসপাতালের সারসংক্ষেপ দেখা যাবে। রোগীর সিরিয়াল অনুরোধ সংরক্ষণ ও দেখাতে Firebase ব্যাকএন্ড যুক্ত করতে হবে।</p>
                  </section>
                </>
              )}

              {activeMenu === "ownSettings" && (
                <section className="admin-panel-card">
                  <h2>হাসপাতালের তথ্য</h2>
                  <form className="admin-doctor-form" onSubmit={updateOwnHospital}>
                    <div className="admin-form-grid">
                      <div><label>হাসপাতালের নাম</label><input value={activeHospital.name} readOnly /></div>
                      <div><label>WhatsApp নম্বর</label><input value={activeHospital.whatsapp || ""} onChange={(e) => setActiveHospital({ ...activeHospital, whatsapp: e.target.value })} placeholder="8801XXXXXXXXX" /></div>
                    </div>
                    <button className="admin-primary-button" type="submit">তথ্য আপডেট করুন</button>
                    {adminMessage && <p className="admin-success">{adminMessage}</p>}
                  </form>
                </section>
              )}

              {activeMenu === "ownDoctorAdd" && (
                <section className="admin-panel-card">
                  <h2>নতুন ডাক্তার যোগ করুন</h2>
                  <form className="admin-doctor-form" onSubmit={addDoctorFromHospitalAdmin}>
                    <div className="admin-form-grid">
                      <div><label>ডাক্তারের নাম (বাংলা)</label><input name="name" value={hospitalDoctorForm.name} onChange={updateHospitalDoctorField} placeholder="ডাক্তারের নাম" required /></div>
                      <div><label>ডাক্তারের নাম (English)</label><input name="englishName" value={hospitalDoctorForm.englishName} onChange={updateHospitalDoctorField} placeholder="Dr. Mohammad Hasan" /></div>
                      <div><label>ডিগ্রি</label><input name="degree" value={hospitalDoctorForm.degree} onChange={updateHospitalDoctorField} placeholder="এমবিবিএস, এমডি" required /></div>
                      <div><label>বিশেষজ্ঞ</label><input name="specialty" value={hospitalDoctorForm.specialty} onChange={updateHospitalDoctorField} placeholder="যেমন: হৃদরোগ বিশেষজ্ঞ" required /></div>
                      <div><label>সিরিয়াল ফি</label><input type="number" min="0" name="fee" value={hospitalDoctorForm.fee} onChange={updateHospitalDoctorField} placeholder="যেমন: 800" /></div>
                      <div><label>চেম্বারের দিন</label><input name="days" value={hospitalDoctorForm.days} onChange={updateHospitalDoctorField} placeholder="রবি, মঙ্গল, বৃহস্পতি" /></div>
                      <div><label>সময় (কমা দিয়ে আলাদা করুন)</label><input name="times" value={hospitalDoctorForm.times} onChange={updateHospitalDoctorField} placeholder="সকাল ১০টা, সকাল ১১টা" /></div>
                    </div>
                    <div style={{ marginTop: 15 }}>
                      <label>ডাক্তারের ছবি আপলোড</label>
                      <input type="file" accept="image/*" onChange={handleOwnNewDoctorPhoto} />
                      {hospitalDoctorPhoto && <img src={hospitalDoctorPhoto} alt="Doctor preview" style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 12, marginTop: 10 }} />}
                    </div>
                    <p style={{ color: "#667788", marginTop: 10 }}>এই ডাক্তার স্বয়ংক্রিয়ভাবে শুধু {activeHospital.name}-এ যুক্ত হবে।</p>
                    <button type="submit" className="admin-primary-button">ডাক্তার যোগ করুন</button>
                    {adminMessage && <p className="admin-success">{adminMessage}</p>}
                  </form>
                </section>
              )}

              {activeMenu === "ownDoctorList" && (
                <section className="admin-panel-card">
                  <h2>আমাদের হাসপাতালের ডাক্তারগণ</h2>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>ছবি</th><th>ডাক্তারের নাম</th><th>বিশেষজ্ঞ</th><th>সিরিয়াল ফি</th><th>ছবি পরিবর্তন / কাজ</th></tr></thead>
                      <tbody>
                        {ownDoctors.map((doctor) => {
                          const schedule = doctor.hospitals.find((hospital) => hospital.name === activeHospital.name);
                          return <tr key={doctor.id}>
                            <td><DoctorPhoto doctor={doctor} className="admin-doctor-thumb" /></td>
                            <td>{doctor.name}</td><td>{doctor.specialty}</td><td>৳{schedule?.fee ?? 0}</td>
                            <td>
                              <label className="admin-cancel-button" style={{ display: "inline-block", cursor: "pointer" }}>
                                ছবি দিন
                                <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleHospitalDoctorPhoto(e, doctor.id)} />
                              </label>
                              <button className="admin-delete-button" onClick={() => removeDoctorFromOwnHospital(doctor)}>হাসপাতাল থেকে বাদ দিন</button>
                            </td>
                          </tr>;
                        })}
                        {!ownDoctors.length && <tr><td colSpan="5">এই হাসপাতালে এখনো কোনো ডাক্তার যোগ করা হয়নি।</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  {adminMessage && <p className="admin-success">{adminMessage}</p>}
                </section>
              )}
            </main>
          </div>
        ) : (
          <div className="admin-layout">
            <aside className="admin-sidebar" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
              <h2>🩺 DoctorSheba</h2><p>Admin Panel</p>
              {menuButton("dashboard", "Dashboard")}
              {menuButton("hospitalAdd", "হাসপাতাল যোগ করুন")}
              {menuButton("hospitalList", "হাসপাতাল তালিকা")}
              {menuButton("doctorAdd", "ডাক্তার যোগ করুন")}
              {menuButton("doctorList", "ডাক্তার তালিকা")}
              <button onClick={() => setAdminPage(false)}>ওয়েবসাইট দেখুন</button>
              <button type="button" className="admin-sidebar-logout" onClick={logout} style={{ marginTop: "auto", background: "rgba(220, 60, 75, 0.18)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff" }}>Logout</button>
            </aside>
            <main className="admin-main">
              <div className="admin-topbar"><div><h1>Admin Dashboard</h1><p>DoctorSheba পরিচালনা করুন</p></div></div>

              {activeMenu === "dashboard" && (
                <>
                  <div className="admin-stats">
                    <div className="admin-stat-card"><span>👨‍⚕️</span><h2>{doctors.length}</h2><p>মোট ডাক্তার</p></div>
                    <div className="admin-stat-card"><span>🏥</span><h2>{hospitals.length}</h2><p>মোট হাসপাতাল</p></div>
                    <div className="admin-stat-card"><span>📅</span><h2>০</h2><p>ডেমো সিরিয়াল</p></div>
                  </div>
                  <section className="admin-panel-card">
                    <h2>Dashboard</h2>
                    <p>DoctorSheba-এর হাসপাতাল ও ডাক্তার ব্যবস্থাপনার সারসংক্ষেপ। রোগীর সিরিয়াল অনুরোধ ড্যাশবোর্ডে সংরক্ষণ করতে Firebase ব্যাকএন্ড প্রয়োজন।</p>
                  </section>
                </>
              )}

              {activeMenu === "hospitalAdd" && (
                <section className="admin-panel-card">
                  <h2>{editingHospitalId !== null ? "হাসপাতালের তথ্য সম্পাদনা" : "নতুন হাসপাতাল যোগ করুন"}</h2>
                  <form className="admin-doctor-form" onSubmit={saveHospital}>
                    <div className="admin-form-grid">
                      <div><label>হাসপাতালের নাম (বাংলা)</label><input value={hospitalForm.name} onChange={(e) => setHospitalForm({ ...hospitalForm, name: e.target.value })} placeholder="হাসপাতালের নাম লিখুন" required /></div>
                      <div><label>হাসপাতালের নাম (English)</label><input value={hospitalForm.englishName} onChange={(e) => setHospitalForm({ ...hospitalForm, englishName: e.target.value })} placeholder="City Hospital" /></div>
                      <div><label>হাসপাতালের WhatsApp নম্বর</label><input value={hospitalForm.whatsapp} onChange={(e) => setHospitalForm({ ...hospitalForm, whatsapp: e.target.value })} placeholder="8801XXXXXXXXX" /></div>
                      <div><label>হাসপাতাল অ্যাডমিন ইমেইল</label><input type="email" value={hospitalForm.adminEmail} onChange={(e) => setHospitalForm({ ...hospitalForm, adminEmail: e.target.value })} placeholder="hospital@example.com" /></div>
                      <div><label>হাসপাতাল অ্যাডমিন পাসওয়ার্ড</label><input type="password" value={hospitalForm.adminPassword} onChange={(e) => setHospitalForm({ ...hospitalForm, adminPassword: e.target.value })} placeholder="অ্যাডমিন পাসওয়ার্ড" /></div>
                    </div>
                    <p style={{ color: "#9a5b00", marginTop: 10 }}>ডেমো সতর্কতা: এই সংস্করণে অ্যাকাউন্টের তথ্য ব্রাউজারের localStorage-এ থাকে। বাস্তব ব্যবহারের জন্য নিরাপদ Firebase Authentication লাগবে।</p>
                    <div className="admin-form-actions">
                      <button type="submit" className="admin-primary-button">{editingHospitalId !== null ? "হাসপাতাল আপডেট করুন" : "হাসপাতাল যোগ করুন"}</button>
                      {editingHospitalId !== null && <button type="button" className="admin-cancel-button" onClick={() => { setEditingHospitalId(null); setHospitalForm(emptyHospital); }}>বাতিল</button>}
                    </div>
                  </form>
                  {adminMessage && <p className="admin-success">{adminMessage}</p>}
                </section>
              )}

              {activeMenu === "hospitalList" && (
                <section className="admin-panel-card">
                  <h2>সব হাসপাতাল</h2>
                  <div className="admin-table-wrap"><table className="admin-table">
                    <thead><tr><th>হাসপাতালের নাম</th><th>WhatsApp</th><th>অ্যাডমিন ইমেইল</th><th>কাজ</th></tr></thead>
                    <tbody>{hospitals.length ? hospitals.map((hospital) => <tr key={hospital.id}>
                      <td>{hospital.name}{hospital.englishName && <small style={{ display: "block", color: "#667788" }}>{hospital.englishName}</small>}</td>
                      <td>{hospital.whatsapp || "যোগ করা হয়নি"}</td><td>{hospital.adminEmail || "তৈরি হয়নি"}</td>
                      <td><div className="admin-row-actions"><button onClick={() => editHospital(hospital)}>সম্পাদনা</button><button className="admin-delete-button" onClick={() => deleteHospital(hospital)}>মুছুন</button></div></td>
                    </tr>) : <tr><td colSpan="4">এখনো কোনো হাসপাতাল যোগ করা হয়নি।</td></tr>}</tbody>
                  </table></div>
                </section>
              )}

              {activeMenu === "doctorAdd" && (
                <section className="admin-panel-card">
                  <h2>{editingId !== null ? "ডাক্তারের তথ্য সম্পাদনা" : "নতুন ডাক্তার যোগ করুন"}</h2>
                  <form className="admin-doctor-form" onSubmit={saveDoctor}>
                    <div className="admin-form-grid">
                      <div><label>ডাক্তারের নাম (বাংলা)</label><input name="name" value={doctorForm.name} onChange={updateDoctorField} placeholder="ডাক্তারের নাম" required /></div>
                      <div><label>ডাক্তারের নাম (English)</label><input name="englishName" value={doctorForm.englishName} onChange={updateDoctorField} placeholder="Dr. Mohammad Hasan" /></div>
                      <div><label>ডিগ্রি</label><input name="degree" value={doctorForm.degree} onChange={updateDoctorField} placeholder="এমবিবিএস, এমডি" required /></div>
                      <div><label>বিশেষজ্ঞ</label><input name="specialty" value={doctorForm.specialty} onChange={updateDoctorField} placeholder="যেমন: হৃদরোগ বিশেষজ্ঞ" required /></div>
                    </div>
                    <div style={{ marginTop: 15 }}>
                      <label>ডাক্তারের ছবি আপলোড</label>
                      <input type="file" accept="image/*" onChange={handleMainDoctorPhoto} />
                      {doctorPhoto && <div style={{ marginTop: 10 }}>
                        <img src={doctorPhoto} alt="Doctor preview" style={{ width: 110, height: 110, objectFit: "cover", borderRadius: 12 }} />
                        <button type="button" className="admin-cancel-button" onClick={() => setDoctorPhoto("")}>ছবি সরান</button>
                      </div>}
                    </div>
                    <h3 style={{ marginTop: 22, color: "#102c4a" }}>হাসপাতাল ও সিরিয়াল তথ্য</h3>
                    <div className="admin-form-grid" style={{ marginTop: 15 }}>
                      <div><label>হাসপাতাল নির্বাচন করুন</label><select name="hospitalName" value={scheduleForm.hospitalName} onChange={updateScheduleField} style={{ width: "100%", padding: 12, border: "1px solid #ccd8e3", borderRadius: 8, background: "white", color: "#20334a" }}><option value="">হাসপাতাল নির্বাচন করুন</option>{hospitals.map((hospital) => <option key={hospital.id} value={hospital.name}>{hospital.name}{hospital.englishName ? ` (${hospital.englishName})` : ""}</option>)}</select></div>
                      <div><label>সিরিয়াল ফি</label><input type="number" min="0" name="fee" value={scheduleForm.fee} onChange={updateScheduleField} placeholder="যেমন: 800" /></div>
                      <div><label>চেম্বারের দিন</label><input name="days" value={scheduleForm.days} onChange={updateScheduleField} placeholder="রবি, মঙ্গল, বৃহস্পতি" /></div>
                      <div><label>সময় (কমা দিয়ে আলাদা করুন)</label><input name="times" value={scheduleForm.times} onChange={updateScheduleField} placeholder="সকাল ১০টা, সকাল ১১টা" /></div>
                    </div>
                    <button type="button" className="admin-primary-button" style={{ marginTop: 15 }} onClick={addDoctorSchedule} disabled={!hospitals.length}>+ এই হাসপাতাল যোগ করুন</button>
                    {!hospitals.length && <p style={{ color: "#d9534f", marginTop: 10 }}>প্রথমে হাসপাতাল যোগ করুন। তারপর ডাক্তার যোগ করতে পারবেন।</p>}
                    {doctorSchedules.map((hospital) => <div key={hospital.name} style={{ border: "1px solid #d5e2ec", padding: 12, borderRadius: 8, marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <div><strong>{hospital.name}</strong>{hospital.englishName && <p style={{ fontSize: 13 }}>{hospital.englishName}</p>}<p style={{ fontSize: 13, marginTop: 5 }}>ফি: ৳{hospital.fee} | দিন: {hospital.days}</p><p style={{ fontSize: 13 }}>সময়: {(hospital.times || []).join(", ")}</p></div>
                      <button type="button" className="admin-delete-button" onClick={() => removeDoctorSchedule(hospital.name)}>বাদ দিন</button>
                    </div>)}
                    <div className="admin-form-actions">
                      <button type="submit" className="admin-primary-button">{editingId !== null ? "তথ্য আপডেট করুন" : "ডাক্তার যোগ করুন"}</button>
                      {editingId !== null && <button type="button" className="admin-cancel-button" onClick={resetDoctorForm}>বাতিল</button>}
                    </div>
                    {adminMessage && <p className="admin-success">{adminMessage}</p>}
                  </form>
                </section>
              )}

              {activeMenu === "doctorList" && (
                <section className="admin-panel-card">
                  <h2>সব ডাক্তারগণ</h2>
                  <div className="admin-table-wrap"><table className="admin-table">
                    <thead><tr><th>ছবি</th><th>ডাক্তারের নাম</th><th>বিশেষজ্ঞ</th><th>হাসপাতাল</th><th>কাজ</th></tr></thead>
                    <tbody>{doctors.map((doctor) => <tr key={doctor.id}>
                      <td><DoctorPhoto doctor={doctor} className="admin-doctor-thumb" /></td>
                      <td>{doctor.name}{doctor.englishName && <small style={{ display: "block", color: "#667788" }}>{doctor.englishName}</small>}</td>
                      <td>{doctor.specialty}</td><td>{(doctor.hospitals || []).map((hospital) => hospital.name).join(", ")}</td>
                      <td><div className="admin-row-actions"><button onClick={() => editDoctor(doctor)}>সম্পাদনা</button><button className="admin-delete-button" onClick={() => deleteDoctor(doctor.id)}>মুছুন</button></div></td>
                    </tr>)}</tbody>
                  </table></div>
                </section>
              )}
            </main>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="top-line">
          <h2>🩺 ডাক্তারসেবা</h2>
          <div className="header-features"><span>👨‍⚕️ অভিজ্ঞ ডাক্তার</span><span>📅 সহজ সিরিয়াল</span><button className="admin-open-button" onClick={() => setAdminPage(true)}>Admin</button></div>
        </div>
        <div className="header-search">
          <h1>সহজে ডাক্তার খুঁজুন</h1>
          <p>আপনার পছন্দের ডাক্তার ও হাসপাতাল খুঁজে নিন</p>
          <div className="search-box">
            <input type="text" placeholder="ডাক্তারের নাম বা বিশেষজ্ঞ লিখুন" value={search} onChange={(e) => setSearch(e.target.value)} />
            <input type="text" placeholder="হাসপাতালের নাম লিখুন" value={hospitalSearch} onChange={(e) => setHospitalSearch(e.target.value)} />
            <button onClick={() => { setSearch(""); setHospitalSearch(""); }}>সব দেখুন</button>
          </div>
        </div>
      </header>

      <main className="container">
        <h2>👨‍⚕️ সব ডাক্তারগণ</h2>
        <div className="doctor-list">
          {filteredDoctors.length ? filteredDoctors.map((doctor) => (
            <div className="doctor-card" key={doctor.id}>
              <DoctorPhoto doctor={doctor} />
              <h3>{doctor.name}</h3>
              {doctor.englishName && <p className="doctor-english-name">{doctor.englishName}</p>}
              <p>{doctor.degree}</p><p>বিশেষজ্ঞ: {doctor.specialty}</p>
              <button className="booking-button" onClick={() => openBooking(doctor)}>সিরিয়াল নিন</button>
            </div>
          )) : <p className="no-doctor">কোনো ডাক্তার পাওয়া যায়নি।</p>}
        </div>
      </main>

      {bookingDoctor && <div className="modal-overlay"><div className="booking-modal">
        <button className="close-button" type="button" onClick={closeBooking}>✕</button>
        <h2>সিরিয়াল নেওয়ার ফর্ম</h2>
        <p className="selected-doctor">{bookingDoctor.name}{bookingDoctor.englishName && <small style={{ display: "block" }}>{bookingDoctor.englishName}</small>}</p>
        <form onSubmit={sendWhatsApp}>
          <label>হাসপাতাল নির্বাচন করুন</label>
          <select value={selectedHospital} onChange={(e) => { setSelectedHospital(e.target.value); setSelectedTime(""); setMessage(""); }} required>
            {bookingDoctor.hospitals.map((hospital) => <option key={hospital.name} value={hospital.name}>{hospital.name}{hospital.englishName ? ` (${hospital.englishName})` : ""}</option>)}
          </select>
          {currentHospital && <div className="schedule-info"><p>চেম্বারের দিন: {currentHospital.days}</p><p>সিরিয়াল ফি: ৳{currentHospital.fee}</p></div>}
          <label>রোগীর নাম</label><input type="text" value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="রোগীর নাম লিখুন" required />
          <label>রোগীর মোবাইল নম্বর</label><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="১১ সংখ্যার মোবাইল নম্বর" pattern="[0-9]{11}" required />
          <label>সিরিয়ালের তারিখ</label><input type="date" value={date} min={new Date().toLocaleDateString("en-CA")} onChange={(e) => setDate(e.target.value)} required />
          <label>সিরিয়ালের সময়</label>
          <select value={selectedTime} onChange={(e) => { setSelectedTime(e.target.value); setMessage(""); }} required>
            <option value="">সময় নির্বাচন করুন</option>
            {currentHospital?.times.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
          <button type="submit" className="whatsapp-button">WhatsApp-এ সিরিয়াল পাঠান</button>
          {message && <p className="status-message">{message}</p>}
        </form>
        <p className="demo-note">হাসপাতাল সিরিয়াল গ্রহণ না করা পর্যন্ত এটি নিশ্চিত সিরিয়াল নয়।</p>
      </div></div>}

      <footer>
        <p>© ২০২৬ ডাক্তারসেবা | সর্বস্বত্ব সংরক্ষিত</p>
      </footer>
    </div>
  );
}

export default App;
