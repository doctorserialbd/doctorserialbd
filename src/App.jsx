
import { useEffect, useState } from "react";
import "./App.css";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { httpsCallable } from "firebase/functions";
import { auth, functions } from "./firebase";

const initialDoctors = [
  {
    id: 1,
    name: "ডা. মোহাম্মদ হাসান",
    englishName: "",
    degree: "এমবিবিএস, এমডি",
    specialty: "হৃদরোগ বিশেষজ্ঞ",
    hospitals: [
      {
        name: "সিটি হাসপাতাল",
        whatsapp: "",
        fee: 800,
        days: "রবি, মঙ্গল, বৃহস্পতি",
        times: ["সকাল ১০টা", "সকাল ১১টা", "দুপুর ১২টা"],
      },
      {
        name: "লাইফ কেয়ার হাসপাতাল",
        whatsapp: "",
        fee: 1000,
        days: "শনি, সোম, বুধ",
        times: ["বিকাল ৫টা", "সন্ধ্যা ৬টা", "রাত ৭টা"],
      },
    ],
  },
  {
    id: 2,
    name: "ডা. সুমাইয়া আক্তার",
    englishName: "",
    degree: "এমবিবিএস, এফসিপিএস",
    specialty: "গাইনি বিশেষজ্ঞ",
    hospitals: [
      {
        name: "লাইফ কেয়ার হাসপাতাল",
        whatsapp: "",
        fee: 700,
        days: "রবি, মঙ্গল, বৃহস্পতি",
        times: ["সকাল ১০টা", "দুপুর ১২টা"],
      },
      {
        name: "আধুনিক হাসপাতাল",
        whatsapp: "",
        fee: 900,
        days: "শনি, সোম, বুধ",
        times: ["বিকাল ৪টা", "সন্ধ্যা ৬টা"],
      },
    ],
  },
  {
    id: 3,
    name: "ডা. আব্দুল্লাহ",
    englishName: "",
    degree: "এমবিবিএস, এমডি",
    specialty: "শিশু বিশেষজ্ঞ",
    hospitals: [
      {
        name: "আধুনিক হাসপাতাল",
        whatsapp: "",
        fee: 600,
        days: "রবি, মঙ্গল, বৃহস্পতি",
        times: ["সকাল ৯টা", "সকাল ১১টা"],
      },
    ],
  },
];

const emptyDoctor = {
  name: "",
  englishName: "",
  degree: "",
  specialty: "",
};

const emptyHospital = {
  name: "",
  englishName: "",
  whatsapp: "",
  adminEmail: "",
  adminPassword: "",
};

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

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
        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        );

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
        <img
          src={doctor.photo}
          alt={doctor.name}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "inherit",
          }}
        />
      ) : (
        "👨‍⚕️"
      )}
    </div>
  );
}

function App() {
  const [doctors, setDoctors] = useState(() =>
    readStorage("doctorsheba_doctors", initialDoctors)
  );

  const [hospitals, setHospitals] = useState(() => {
    const saved = readStorage("doctorsheba_hospitals", null);

    if (saved) return saved;

    const oldDoctors = readStorage(
      "doctorsheba_doctors",
      initialDoctors
    );

    const unique = new Map();

    oldDoctors.forEach((doctor) => {
      (doctor.hospitals || []).forEach((hospital) => {
        if (!unique.has(hospital.name)) {
          unique.set(hospital.name, {
            id: Date.now() + unique.size,
            name: hospital.name,
            englishName: hospital.englishName || "",
            whatsapp: hospital.whatsapp || "",
            adminEmail: "",
          });
        }
      });
    });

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
  const [activeMenu, setActiveMenu] = useState("dashboard");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
  const [doctorPhoto, setDoctorPhoto] = useState("");
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [hospitalForm, setHospitalForm] = useState(emptyHospital);
  const [editingHospitalId, setEditingHospitalId] = useState(null);

  const [scheduleHospitalName, setScheduleHospitalName] = useState("");
  const [scheduleFee, setScheduleFee] = useState("");
  const [scheduleDays, setScheduleDays] = useState("");
  const [scheduleTimes, setScheduleTimes] = useState("");

  const [adminMessage, setAdminMessage] = useState("");

  // Firebase Login Session যাচাই
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoggedIn(false);
        setUserRole("");
        return;
      }

      try {
        const tokenResult = await user.getIdTokenResult();

        if (tokenResult.claims.role === "mainAdmin") {
          setLoggedIn(true);
          setUserRole("main");
        } else {
          setLoggedIn(false);
          setUserRole("");
          await signOut(auth);
        }
      } catch (error) {
        console.error("Auth check error:", error);
        setLoggedIn(false);
        setUserRole("");
      }
    });

    return () => unsubscribe();
  }, []);

  // Local Storage-এ ডাক্তার সংরক্ষণ
  useEffect(() => {
    try {
      localStorage.setItem(
        "doctorsheba_doctors",
        JSON.stringify(doctors)
      );
    } catch {
      alert("ছবির কারণে ব্রাউজারের স্টোরেজ পূর্ণ হয়েছে। ছোট ছবি ব্যবহার করুন।");
    }
  }, [doctors]);

  // Local Storage-এ হাসপাতাল সংরক্ষণ
  useEffect(() => {
    try {
      const safeHospitals = hospitals.map(
        ({ adminPassword, ...hospital }) => hospital
      );

      localStorage.setItem(
        "doctorsheba_hospitals",
        JSON.stringify(safeHospitals)
      );
    } catch {
      alert("হাসপাতালের তথ্য সংরক্ষণ করা যায়নি।");
    }
  }, [hospitals]);

  const filteredDoctors = doctors.filter((doctor) => {
    const d = search.toLowerCase().trim();
    const h = hospitalSearch.toLowerCase().trim();

    return (
      (
        (doctor.name || "").toLowerCase().includes(d) ||
        (doctor.englishName || "").toLowerCase().includes(d) ||
        (doctor.specialty || "").toLowerCase().includes(d) ||
        (doctor.degree || "").toLowerCase().includes(d)
      ) &&
      (doctor.hospitals || []).some(
        (hospital) =>
          (hospital.name || "").toLowerCase().includes(h) ||
          (hospital.englishName || "").toLowerCase().includes(h)
      )
    );
  });

  const currentHospital = bookingDoctor?.hospitals.find(
    (hospital) => hospital.name === selectedHospital
  );

  // Booking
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

    if (!patientName.trim() || !phone.trim() || !date) {
      alert("রোগীর নাম, মোবাইল ও তারিখ পূরণ করুন।");
      return;
    }

    if (!currentHospital || !selectedTime) {
      alert("হাসপাতাল ও সময় নির্বাচন করুন।");
      return;
    }

    const number = (currentHospital.whatsapp || "").replace(/\D/g, "");

    if (!/^8801[3-9]\d{8}$/.test(number)) {
      alert("এই হাসপাতালের সঠিক WhatsApp নম্বর এখনো যোগ করা হয়নি।");
      return;
    }

    const bookingMessage = `নতুন সিরিয়াল অনুরোধ - DoctorSheba

রোগীর নাম: ${patientName}
রোগীর মোবাইল: ${phone}
ডাক্তার: ${bookingDoctor.name}
হাসপাতাল: ${currentHospital.name}
তারিখ: ${date}
সময়: ${selectedTime}
সিরিয়াল ফি: ৳${currentHospital.fee}

এটি একটি সিরিয়াল অনুরোধ, এখনো নিশ্চিত নয়।`;

    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(bookingMessage)}`,
      "_blank",
      "noopener,noreferrer"
    );

    setMessage(
      "WhatsApp খুলেছে। মেসেজটি দেখে Send চাপুন। হাসপাতাল গ্রহণ না করা পর্যন্ত সিরিয়াল নিশ্চিত নয়।"
    );
  }

  // Main Admin Login
  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const userCredential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );

      const user = userCredential.user;
      const tokenResult = await user.getIdTokenResult(true);
      const role = tokenResult.claims.role;

      if (role === "mainAdmin") {
        setLoggedIn(true);
        setUserRole("main");
        setActiveMenu("dashboard");
        setPassword("");
      } else {
        await signOut(auth);
        setLoginError("এই অ্যাকাউন্টে Main Admin অনুমতি নেই।");
      }
    } catch (error) {
      console.error("Login error:", error);
      setLoginError("ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।");
    }
  }

  async function logout() {
    try {
      await signOut(auth);
      setLoggedIn(false);
      setUserRole("");
      setAdminPage(false);
      setActiveMenu("dashboard");
      setEmail("");
      setPassword("");
      setLoginError("");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout করা যায়নি। আবার চেষ্টা করুন।");
    }
  }

  // Hospital Form
  function handleHospitalChange(e) {
    const { name, value } = e.target;

    setHospitalForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function saveHospital(e) {
    e.preventDefault();

    const name = hospitalForm.name.trim();

    if (!name) {
      alert("হাসপাতালের নাম লিখুন।");
      return;
    }

    const duplicate = hospitals.some(
      (hospital) =>
        hospital.name.toLowerCase() === name.toLowerCase() &&
        hospital.id !== editingHospitalId
    );

    if (duplicate) {
      alert("এই হাসপাতাল আগে থেকেই রয়েছে।");
      return;
    }

    // পুরোনো হাসপাতালের তথ্য আপডেট
    if (editingHospitalId !== null) {
      const oldHospital = hospitals.find(
        (hospital) => hospital.id === editingHospitalId
      );

      const updatedHospital = {
        id: editingHospitalId,
        name,
        englishName: hospitalForm.englishName || "",
        whatsapp: hospitalForm.whatsapp || "",
        adminEmail: oldHospital?.adminEmail || "",
      };

      setHospitals((prev) =>
        prev.map((hospital) =>
          hospital.id === editingHospitalId
            ? updatedHospital
            : hospital
        )
      );

      if (oldHospital) {
        setDoctors((prev) =>
          prev.map((doctor) => ({
            ...doctor,
            hospitals: (doctor.hospitals || []).map((schedule) =>
              schedule.name === oldHospital.name
                ? {
                    ...schedule,
                    name,
                    englishName: hospitalForm.englishName || "",
                    whatsapp: hospitalForm.whatsapp || "",
                  }
                : schedule
            ),
          }))
        );
      }

      setAdminMessage("হাসপাতালের তথ্য আপডেট হয়েছে।");
    } else {
      const adminEmail = (hospitalForm.adminEmail || "")
        .trim()
        .toLowerCase();

      const adminPassword = hospitalForm.adminPassword || "";

      if (!adminEmail || !adminPassword) {
        alert("Hospital Admin Email ও Password দিন।");
        return;
      }

      if (adminPassword.length < 6) {
        alert("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
        return;
      }

      try {
        const createHospitalAdmin = httpsCallable(
          functions,
          "createHospitalAdmin"
        );

        const result = await createHospitalAdmin({
          name,
          englishName: hospitalForm.englishName || "",
          whatsapp: hospitalForm.whatsapp || "",
          adminEmail,
          adminPassword,
        });

        const hospitalId = result.data.hospitalId;

        // Password Local Storage-এ রাখা হচ্ছে না
        setHospitals((prev) => [
          ...prev,
          {
            id: hospitalId,
            name,
            englishName: hospitalForm.englishName || "",
            whatsapp: hospitalForm.whatsapp || "",
            adminEmail,
          },
        ]);

        setAdminMessage(
          "নতুন হাসপাতাল ও Hospital Admin অ্যাকাউন্ট তৈরি হয়েছে।"
        );
      } catch (error) {
        console.error("Hospital creation error:", error);
        alert(
          error.message || "হাসপাতাল তৈরি করা যায়নি। আবার চেষ্টা করুন।"
        );
        return;
      }
    }

    setHospitalForm(emptyHospital);
    setEditingHospitalId(null);
    setActiveMenu("hospitalList");
  }

  function editHospital(hospital) {
    setHospitalForm({
      name: hospital.name || "",
      englishName: hospital.englishName || "",
      whatsapp: hospital.whatsapp || "",
      adminEmail: "",
      adminPassword: "",
    });

    setEditingHospitalId(hospital.id);
    setActiveMenu("hospitalAdd");
    setAdminMessage("");
  }

  function deleteHospital(id) {
    const hospital = hospitals.find((item) => item.id === id);

    if (!hospital) return;

    if (!window.confirm(`"${hospital.name}" মুছে ফেলতে চান?`)) {
      return;
    }

    setHospitals((prev) => prev.filter((item) => item.id !== id));

    setDoctors((prev) =>
      prev.map((doctor) => ({
        ...doctor,
        hospitals: (doctor.hospitals || []).filter(
          (item) => item.name !== hospital.name
        ),
      }))
    );

    setAdminMessage("হাসপাতাল মুছে ফেলা হয়েছে।");
  }

  // Doctor Form
  function handleDoctorChange(e) {
    const { name, value } = e.target;

    setDoctorForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function addSchedule() {
    if (!scheduleHospitalName) {
      alert("হাসপাতাল নির্বাচন করুন।");
      return;
    }

    if (
      doctorSchedules.some(
        (item) => item.name === scheduleHospitalName
      )
    ) {
      alert("এই হাসপাতালটি ইতিমধ্যে যুক্ত করা হয়েছে।");
      return;
    }

    const hospital = hospitals.find(
      (item) => item.name === scheduleHospitalName
    );

    if (!hospital) return;

    setDoctorSchedules((prev) => [
      ...prev,
      {
        name: hospital.name,
        englishName: hospital.englishName || "",
        whatsapp: hospital.whatsapp || "",
        fee: Number(scheduleFee) || 0,
        days: scheduleDays,
        times: scheduleTimes
          .split(",")
          .map((time) => time.trim())
          .filter(Boolean),
      },
    ]);

    setScheduleHospitalName("");
    setScheduleFee("");
    setScheduleDays("");
    setScheduleTimes("");
  }

  function removeSchedule(index) {
    setDoctorSchedules((prev) =>
      prev.filter((_, i) => i !== index)
    );
  }

  async function handleDoctorPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const photo = await compressImage(file);
      setDoctorPhoto(photo);
    } catch (error) {
      alert(error.message);
    }
  }

  function resetDoctorForm() {
    setDoctorForm(emptyDoctor);
    setDoctorPhoto("");
    setDoctorSchedules([]);
    setEditingId(null);

    setScheduleHospitalName("");
    setScheduleFee("");
    setScheduleDays("");
    setScheduleTimes("");
  }

  function saveDoctor(e) {
    e.preventDefault();

    if (!doctorForm.name.trim()) {
      alert("ডাক্তারের নাম লিখুন।");
      return;
    }

    if (!doctorForm.specialty.trim()) {
      alert("ডাক্তারের বিশেষজ্ঞতা লিখুন।");
      return;
    }

    if (doctorSchedules.length === 0) {
      alert("কমপক্ষে একটি হাসপাতাল যুক্ত করুন।");
      return;
    }

    const doctorData = {
      ...doctorForm,
      id: editingId ?? Date.now(),
      photo: doctorPhoto,
      hospitals: doctorSchedules,
    };

    if (editingId !== null) {
      setDoctors((prev) =>
        prev.map((doctor) =>
          doctor.id === editingId ? doctorData : doctor
        )
      );

      setAdminMessage("ডাক্তারের তথ্য আপডেট হয়েছে।");
    } else {
      setDoctors((prev) => [...prev, doctorData]);
      setAdminMessage("নতুন ডাক্তার যোগ হয়েছে।");
    }

    resetDoctorForm();
    setActiveMenu("doctorList");
  }

  function editDoctor(doctor) {
    setDoctorForm({
      name: doctor.name || "",
      englishName: doctor.englishName || "",
      degree: doctor.degree || "",
      specialty: doctor.specialty || "",
    });

    setDoctorPhoto(doctor.photo || "");

    setDoctorSchedules(
      (doctor.hospitals || []).map((hospital) => ({
        ...hospital,
        times: Array.isArray(hospital.times)
          ? hospital.times
          : [],
      }))
    );

    setEditingId(doctor.id);
    setActiveMenu("doctorAdd");
    setAdminMessage("");
  }

  function deleteDoctor(id) {
    if (!window.confirm("এই ডাক্তারকে মুছে ফেলতে চান?")) return;

    setDoctors((prev) =>
      prev.filter((doctor) => doctor.id !== id)
    );

    setAdminMessage("ডাক্তারের তথ্য মুছে ফেলা হয়েছে।");
  }

  function changeMenu(menu) {
    setActiveMenu(menu);
    setAdminMessage("");

    if (menu === "doctorAdd") {
      resetDoctorForm();
    }

    if (menu === "hospitalAdd") {
      setHospitalForm(emptyHospital);
      setEditingHospitalId(null);
    }
  }

  const totalSchedules = doctors.reduce(
    (total, doctor) =>
      total + (doctor.hospitals || []).length,
    0
  );

  return (
    <div className="app">
      {!adminPage ? (
        <>
          <header className="navbar">
            <div className="top-line">
              <h2>🩺 ডাক্তারসেবা</h2>

              <div className="header-features">
                <span>অভিজ্ঞ ডাক্তার</span>
                <span>সহজ সিরিয়াল</span>
              </div>

              <button
                className="admin-open-button"
                onClick={() => {
                  setAdminPage(true);
                  setAdminMessage("");
                }}
              >
                Admin
              </button>
            </div>

            <div className="header-search">
              <h2>সহজে ডাক্তার খুঁজুন</h2>

              <div className="search-box">
                <input
                  type="text"
                  placeholder="ডাক্তারের নাম বা বিশেষজ্ঞতা"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <input
                  type="text"
                  placeholder="হাসপাতালের নাম"
                  value={hospitalSearch}
                  onChange={(e) => setHospitalSearch(e.target.value)}
                />

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setHospitalSearch("");
                  }}
                >
                  সব দেখুন
                </button>
              </div>
            </div>
          </header>

          <main className="container">
            <h2>👨‍⚕️ সব ডাক্তারগণ</h2>

            {filteredDoctors.length === 0 ? (
              <p>কোনো ডাক্তার পাওয়া যায়নি।</p>
            ) : (
              <div className="doctor-list">
                {filteredDoctors.map((doctor) => (
                  <div className="doctor-card" key={doctor.id}>
                    <DoctorPhoto doctor={doctor} />

                    <div>
                      <h3>{doctor.name}</h3>

                      {doctor.englishName && (
                        <p>{doctor.englishName}</p>
                      )}

                      <p>{doctor.degree}</p>
                      <p>{doctor.specialty}</p>

                      <div className="schedule-info">
                        {(doctor.hospitals || []).map(
                          (hospital, index) => (
                            <p key={index}>
                              <strong>{hospital.name}</strong>
                              <br />
                              ফি: ৳{hospital.fee}
                              <br />
                              দিন: {hospital.days}
                              <br />
                              সময়: {(hospital.times || []).join(", ")}
                            </p>
                          )
                        )}
                      </div>

                      <button
                        className="booking-button"
                        onClick={() => openBooking(doctor)}
                      >
                        সিরিয়াল নিন
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>

          {bookingDoctor && (
            <div className="modal-overlay">
              <div className="booking-modal">
                <button
                  className="close-button"
                  onClick={closeBooking}
                >
                  ✕
                </button>

                <h2>সিরিয়াল অনুরোধ</h2>

                <div className="selected-doctor">
                  <h3>{bookingDoctor.name}</h3>
                  <p>{bookingDoctor.specialty}</p>
                </div>

                <form onSubmit={sendWhatsApp}>
                  <label>রোগীর নাম</label>
                  <input
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="আপনার নাম"
                  />

                  <label>মোবাইল নম্বর</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                  />

                  <label>হাসপাতাল</label>
                  <select
                    value={selectedHospital}
                    onChange={(e) => {
                      setSelectedHospital(e.target.value);
                      setSelectedTime("");
                    }}
                  >
                    {(bookingDoctor.hospitals || []).map(
                      (hospital, index) => (
                        <option key={index} value={hospital.name}>
                          {hospital.name}
                        </option>
                      )
                    )}
                  </select>

                  <p>
                    সিরিয়াল ফি: ৳{currentHospital?.fee || 0}
                  </p>

                  <p>দিন: {currentHospital?.days || ""}</p>

                  <label>তারিখ</label>
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />

                  <label>সময় নির্বাচন করুন</label>
                  <select
                    required
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                  >
                    <option value="">সময় নির্বাচন করুন</option>

                    {(currentHospital?.times || []).map(
                      (time, index) => (
                        <option key={index} value={time}>
                          {time}
                        </option>
                      )
                    )}
                  </select>

                  <button type="submit" className="booking-button">
                    WhatsApp-এ সিরিয়াল অনুরোধ পাঠান
                  </button>
                </form>

                {message && (
                  <p className="status-message">{message}</p>
                )}

                <p className="demo-note">
                  হাসপাতাল নিশ্চিত না করা পর্যন্ত সিরিয়াল নিশ্চিত নয়।
                </p>
              </div>
            </div>
          )}

          <footer>
            <p>© {new Date().getFullYear()} ডাক্তারসেবা</p>
            <p>সহজে ডাক্তার খুঁজুন, সহজে সিরিয়াল নিন।</p>
          </footer>
        </>
      ) : (
        <div className="admin-app">
          {!loggedIn ? (
            <div className="admin-login-wrap">
              <form className="admin-login" onSubmit={handleLogin}>
                <div className="admin-logo">🩺 ডাক্তারসেবা</div>

                <h2>Admin Login</h2>

                <label>ইমেইল</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Admin Email"
                />

                <label>পাসওয়ার্ড</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                />

                {loginError && (
                  <p className="admin-error">{loginError}</p>
                )}

                <button
                  className="admin-primary-button"
                  type="submit"
                >
                  Login
                </button>

                <button
                  type="button"
                  className="admin-back-button"
                  onClick={() => setAdminPage(false)}
                >
                  ওয়েবসাইটে ফিরে যান
                </button>
              </form>
            </div>
          ) : (
            <div className="admin-layout">
              <aside className="admin-sidebar">
                <h2>🩺 ডাক্তারসেবা</h2>
                <p>Main Admin</p>

                <button onClick={() => changeMenu("dashboard")}>
                  Dashboard
                </button>

                <button onClick={() => changeMenu("hospitalAdd")}>
                  হাসপাতাল যোগ করুন
                </button>

                <button onClick={() => changeMenu("hospitalList")}>
                  হাসপাতালের তালিকা
                </button>

                <button onClick={() => changeMenu("doctorAdd")}>
                  ডাক্তার যোগ করুন
                </button>

                <button onClick={() => changeMenu("doctorList")}>
                  ডাক্তারের তালিকা
                </button>

                <button
                  className="admin-sidebar-logout"
                  onClick={logout}
                >
                  Logout
                </button>
              </aside>

              <main className="admin-main">
                <div className="admin-topbar">
                  <h2>
                    {activeMenu === "dashboard"
                      ? "Dashboard"
                      : activeMenu === "hospitalAdd"
                      ? "হাসপাতাল যোগ / সম্পাদনা"
                      : activeMenu === "hospitalList"
                      ? "হাসপাতালের তালিকা"
                      : activeMenu === "doctorAdd"
                      ? "ডাক্তার যোগ / সম্পাদনা"
                      : "ডাক্তারের তালিকা"}
                  </h2>

                  <button onClick={() => setAdminPage(false)}>
                    ওয়েবসাইট দেখুন
                  </button>
                </div>

                {adminMessage && (
                  <p className="admin-success">{adminMessage}</p>
                )}

                {/* Dashboard */}
                {activeMenu === "dashboard" && (
                  <>
                    <div className="admin-stats">
                      <div className="admin-stat-card">
                        <h3>মোট ডাক্তার</h3>
                        <h2>{doctors.length}</h2>
                      </div>

                      <div className="admin-stat-card">
                        <h3>মোট হাসপাতাল</h3>
                        <h2>{hospitals.length}</h2>
                      </div>

                      <div className="admin-stat-card">
                        <h3>মোট হাসপাতাল শিডিউল</h3>
                        <h2>{totalSchedules}</h2>
                      </div>
                    </div>

                    <div className="admin-panel-card">
                      <h3>স্বাগতম, Main Admin</h3>
                      <p>
                        এখান থেকে ডাক্তার ও হাসপাতালের তথ্য পরিচালনা করতে পারবেন।
                      </p>
                      <p>
                        ডাক্তারদের তথ্য এখনো এই ব্রাউজারের Local Storage-এ সংরক্ষিত হচ্ছে।
                      </p>
                    </div>
                  </>
                )}

                {/* Hospital Add Form */}
                {activeMenu === "hospitalAdd" && (
                  <div className="admin-panel-card">
                    <form onSubmit={saveHospital}>
                      <div className="admin-form-grid">
                        <label>
                          হাসপাতালের বাংলা নাম
                          <input
                            required
                            name="name"
                            value={hospitalForm.name}
                            onChange={handleHospitalChange}
                            placeholder="হাসপাতালের নাম"
                          />
                        </label>

                        <label>
                          হাসপাতালের ইংরেজি নাম
                          <input
                            name="englishName"
                            value={hospitalForm.englishName}
                            onChange={handleHospitalChange}
                            placeholder="Hospital Name"
                          />
                        </label>

                        <label>
                          WhatsApp নম্বর
                          <input
                            name="whatsapp"
                            value={hospitalForm.whatsapp}
                            onChange={handleHospitalChange}
                            placeholder="8801XXXXXXXXX"
                          />
                        </label>

                        {editingHospitalId === null && (
                          <>
                            <label>
                              Hospital Admin Email
                              <input
                                required
                                type="email"
                                name="adminEmail"
                                value={hospitalForm.adminEmail}
                                onChange={handleHospitalChange}
                                placeholder="admin@example.com"
                                autoComplete="off"
                              />
                            </label>

                            <label>
                              Hospital Admin Password
                              <input
                                required
                                type="password"
                                name="adminPassword"
                                value={hospitalForm.adminPassword}
                                onChange={handleHospitalChange}
                                placeholder="কমপক্ষে ৬ অক্ষর"
                                minLength={6}
                                autoComplete="new-password"
                              />
                            </label>
                          </>
                        )}
                      </div>

                      <div className="admin-form-actions">
                        <button
                          className="admin-primary-button"
                          type="submit"
                        >
                          {editingHospitalId !== null
                            ? "আপডেট করুন"
                            : "হাসপাতাল যোগ করুন"}
                        </button>

                        <button
                          type="button"
                          className="admin-cancel-button"
                          onClick={() => {
                            setHospitalForm(emptyHospital);
                            setEditingHospitalId(null);
                          }}
                        >
                          বাতিল
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Hospital List */}
                {activeMenu === "hospitalList" && (
                  <div className="admin-panel-card">
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>হাসপাতালের নাম</th>
                            <th>ইংরেজি নাম</th>
                            <th>WhatsApp</th>
                            <th>Admin Email</th>
                            <th>কাজ</th>
                          </tr>
                        </thead>

                        <tbody>
                          {hospitals.map((hospital) => (
                            <tr key={hospital.id}>
                              <td>{hospital.name}</td>
                              <td>{hospital.englishName}</td>
                              <td>{hospital.whatsapp}</td>
                              <td>{hospital.adminEmail}</td>
                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    onClick={() => editHospital(hospital)}
                                  >
                                    Edit
                                  </button>

                                  <button
                                    className="admin-delete-button"
                                    onClick={() =>
                                      deleteHospital(hospital.id)
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {hospitals.length === 0 && (
                        <p>এখনো কোনো হাসপাতাল যোগ করা হয়নি।</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Doctor Add Form */}
                {activeMenu === "doctorAdd" && (
                  <div className="admin-panel-card">
                    <form onSubmit={saveDoctor}>
                      <div className="admin-form-grid">
                        <label>
                          ডাক্তারের বাংলা নাম
                          <input
                            required
                            name="name"
                            value={doctorForm.name}
                            onChange={handleDoctorChange}
                            placeholder="ডাক্তারের নাম"
                          />
                        </label>

                        <label>
                          ডাক্তারের ইংরেজি নাম
                          <input
                            name="englishName"
                            value={doctorForm.englishName}
                            onChange={handleDoctorChange}
                            placeholder="Doctor Name"
                          />
                        </label>

                        <label>
                          ডিগ্রি
                          <input
                            name="degree"
                            value={doctorForm.degree}
                            onChange={handleDoctorChange}
                            placeholder="এমবিবিএস, এমডি"
                          />
                        </label>

                        <label>
                          বিশেষজ্ঞতা
                          <input
                            required
                            name="specialty"
                            value={doctorForm.specialty}
                            onChange={handleDoctorChange}
                            placeholder="হৃদরোগ বিশেষজ্ঞ"
                          />
                        </label>

                        <label>
                          ডাক্তারের ছবি
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleDoctorPhoto}
                          />
                        </label>
                      </div>

                      {doctorPhoto && (
                        <div style={{ marginTop: 15 }}>
                          <DoctorPhoto
                            doctor={{
                              name: doctorForm.name,
                              photo: doctorPhoto,
                            }}
                          />
                        </div>
                      )}

                      <hr />

                      <h3>হাসপাতাল ও চেম্বারের সময়</h3>

                      <div className="admin-form-grid">
                        <label>
                          হাসপাতাল নির্বাচন
                          <select
                            value={scheduleHospitalName}
                            onChange={(e) =>
                              setScheduleHospitalName(e.target.value)
                            }
                          >
                            <option value="">
                              হাসপাতাল নির্বাচন করুন
                            </option>

                            {hospitals.map((hospital) => (
                              <option
                                key={hospital.id}
                                value={hospital.name}
                              >
                                {hospital.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          সিরিয়াল ফি
                          <input
                            type="number"
                            min="0"
                            value={scheduleFee}
                            onChange={(e) =>
                              setScheduleFee(e.target.value)
                            }
                            placeholder="800"
                          />
                        </label>

                        <label>
                          চেম্বারের দিন
                          <input
                            value={scheduleDays}
                            onChange={(e) =>
                              setScheduleDays(e.target.value)
                            }
                            placeholder="রবি, মঙ্গল, বৃহস্পতি"
                          />
                        </label>

                        <label>
                          সময়
                          <input
                            value={scheduleTimes}
                            onChange={(e) =>
                              setScheduleTimes(e.target.value)
                            }
                            placeholder="সকাল ১০টা, দুপুর ১২টা"
                          />
                        </label>
                      </div>

                      <button
                        type="button"
                        className="admin-primary-button"
                        onClick={addSchedule}
                      >
                        হাসপাতাল যুক্ত করুন
                      </button>

                      <div>
                        {doctorSchedules.map((schedule, index) => (
                          <div key={index}>
                            <p>
                              {schedule.name} — ৳{schedule.fee} —{" "}
                              {schedule.days} —{" "}
                              {(schedule.times || []).join(", ")}
                            </p>

                            <button
                              type="button"
                              className="admin-delete-button"
                              onClick={() => removeSchedule(index)}
                            >
                              বাদ দিন
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="admin-form-actions">
                        <button
                          className="admin-primary-button"
                          type="submit"
                        >
                          {editingId !== null
                            ? "ডাক্তারের তথ্য আপডেট করুন"
                            : "ডাক্তার যোগ করুন"}
                        </button>

                        <button
                          type="button"
                          className="admin-cancel-button"
                          onClick={resetDoctorForm}
                        >
                          বাতিল
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Doctor List */}
                {activeMenu === "doctorList" && (
                  <div className="admin-panel-card">
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>ডাক্তারের নাম</th>
                            <th>বিশেষজ্ঞতা</th>
                            <th>হাসপাতাল</th>
                            <th>কাজ</th>
                          </tr>
                        </thead>

                        <tbody>
                          {doctors.map((doctor) => (
                            <tr key={doctor.id}>
                              <td>{doctor.name}</td>
                              <td>{doctor.specialty}</td>
                              <td>
                                {(doctor.hospitals || [])
                                  .map((hospital) => hospital.name)
                                  .join(", ")}
                              </td>
                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    onClick={() => editDoctor(doctor)}
                                  >
                                    Edit
                                  </button>

                                  <button
                                    className="admin-delete-button"
                                    onClick={() =>
                                      deleteDoctor(doctor.id)
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {doctors.length === 0 && (
                        <p>এখনো কোনো ডাক্তার যোগ করা হয়নি।</p>
                      )}
                    </div>
                  </div>
                )}
              </main>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
