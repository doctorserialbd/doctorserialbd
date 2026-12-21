
import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabase";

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
};

async function compressImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("সঠিক ছবির ফাইল নির্বাচন করুন।");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।"));

    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("ছবিটি খোলা যায়নি।"));

      image.onload = () => {
        const maxSize = 800;
        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("ছবি প্রসেস করা যায়নি।"));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("ছবি কমপ্রেস করা যায়নি।"));
              return;
            }

            resolve(blob);
          },
          "image/jpeg",
          0.8
        );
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
          alt={doctor.name || "ডাক্তারের ছবি"}
          className="doctor-photo-full"
        />
      ) : (
        "👨‍⚕️"
      )}
    </div>
  );
}

export default function App() {
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  const [search, setSearch] = useState("");
  const [hospitalSearch, setHospitalSearch] = useState("");

  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [selectedHospital, setSelectedHospital] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");
  const [bookingSending, setBookingSending] = useState(false);
  const [bookingStats, setBookingStats] = useState({ total: 0, hospitals: [], doctors: [] });
  const [bookingStatsLoading, setBookingStatsLoading] = useState(false);
  const [bookingStatsError, setBookingStatsError] = useState("");

  const [adminPage, setAdminPage] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [adminRole, setAdminRole] = useState("");
  const [adminHospitalId, setAdminHospitalId] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [resetRequestError, setResetRequestError] = useState("");
  const [resetRequestSuccess, setResetRequestSuccess] = useState("");
  const [resetRequestLoading, setResetRequestLoading] = useState(false);

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoverySuccess, setRecoverySuccess] = useState("");

  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [adminMessage, setAdminMessage] = useState("");

  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
  const [doctorPhoto, setDoctorPhoto] = useState("");
  const [doctorPhotoBlob, setDoctorPhotoBlob] = useState(null);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [doctorSaving, setDoctorSaving] = useState(false);

  const [hospitalForm, setHospitalForm] = useState(emptyHospital);
  const [editingHospitalId, setEditingHospitalId] = useState(null);
  const [hospitalUsername, setHospitalUsername] = useState("");
  const [hospitalPassword, setHospitalPassword] = useState("");
  const [hospitalSaving, setHospitalSaving] = useState(false);

  const [scheduleHospitalName, setScheduleHospitalName] = useState("");
  const [scheduleChamber, setScheduleChamber] = useState("");
  const [scheduleFee, setScheduleFee] = useState("");
  const [scheduleDays, setScheduleDays] = useState("");
  const [scheduleTimes, setScheduleTimes] = useState("");

  // Public website-এর জন্য সব হাসপাতাল ও ডাক্তার লোড করে।
  async function loadData() {
    setDataLoading(true);
    setDataError("");

    try {
      const [hospitalResult, doctorResult, scheduleResult] =
        await Promise.all([
          supabase
            .from("hospitals")
            .select("id,name,english_name,whatsapp")
            .order("name"),

          supabase
            .from("public_doctors_v2")
            .select("id,name,english_name,degree,specialty,photo_url")
            .order("name"),

          supabase
            .from("doctor_schedules")
            .select("id,doctor_id,hospital_id,chamber,fee,days,times"),
        ]);

      if (hospitalResult.error) throw hospitalResult.error;
      if (doctorResult.error) throw doctorResult.error;
      if (scheduleResult.error) throw scheduleResult.error;

      const hospitalRows = hospitalResult.data || [];
      const doctorRows = doctorResult.data || [];
      const scheduleRows = scheduleResult.data || [];

      const hospitalMap = new Map(
        hospitalRows.map((hospital) => [
          hospital.id,
          {
            id: hospital.id,
            name: hospital.name,
            englishName: hospital.english_name || "",
            whatsapp: hospital.whatsapp || "",
          },
        ])
      );

      const doctorsWithSchedules = doctorRows.map((doctor) => {
        const schedules = scheduleRows
          .filter((schedule) => schedule.doctor_id === doctor.id)
          .map((schedule) => {
            const hospital = hospitalMap.get(schedule.hospital_id);

            if (!hospital) return null;

            return {
              ...hospital,
              scheduleId: schedule.id,
              chamber: schedule.chamber || "",
              fee: Number(schedule.fee || 0),
              days: Array.isArray(schedule.days)
                ? schedule.days.join(", ")
                : "",
              times: Array.isArray(schedule.times) ? schedule.times : [],
            };
          })
          .filter(Boolean);

        return {
          id: doctor.id,
          name: doctor.name || "",
          englishName: doctor.english_name || "",
          degree: doctor.degree || "",
          specialty: doctor.specialty || "",
          photo: doctor.photo_url || "",
          hospitals: schedules,
        };
      });

      setHospitals(
        hospitalRows.map((hospital) => ({
          id: hospital.id,
          name: hospital.name,
          englishName: hospital.english_name || "",
          whatsapp: hospital.whatsapp || "",
        }))
      );

      setDoctors(doctorsWithSchedules);
    } catch (error) {
      console.error("Public data loading error:", error);
      setDataError(error.message || "Supabase থেকে তথ্য লোড করা যায়নি।");
    } finally {
      setDataLoading(false);
    }
  }

  // Main Admin-এর জন্য শুধু মোট অনুরোধ এবং হাসপাতাল/ডাক্তারভিত্তিক সংখ্যা লোড করে।
  async function loadBookingStats() {
    setBookingStatsLoading(true);
    setBookingStatsError("");
    try {
      const { data, error } = await supabase
        .from("booking_requests")
        .select("id,hospital_name,doctor_name,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data || [];
      const hospitalCounts = new Map();
      const doctorCounts = new Map();
      rows.forEach((row) => {
        const hospitalName = row.hospital_name || "নাম নেই";
        const doctorName = `${row.doctor_name || "নাম নেই"} — ${hospitalName}`;
        hospitalCounts.set(hospitalName, (hospitalCounts.get(hospitalName) || 0) + 1);
        doctorCounts.set(doctorName, (doctorCounts.get(doctorName) || 0) + 1);
      });
      const sortCounts = (counts) =>
        Array.from(counts, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
      setBookingStats({ total: rows.length, hospitals: sortCounts(hospitalCounts), doctors: sortCounts(doctorCounts) });
    } catch (error) {
      console.error("Booking stats loading error:", error);
      setBookingStatsError(error.message || "সিরিয়ালের হিসাব লোড করা যায়নি।");
    } finally {
      setBookingStatsLoading(false);
    }
  }

  // Hospital Admin শুধু নিজের hospital_id-এর ডাক্তার ও শিডিউল পাবে।
  async function loadHospitalAdminData(hospitalId) {
    if (!hospitalId) {
      setDataError(
        "এই Hospital Admin অ্যাকাউন্টের সঙ্গে কোনো হাসপাতাল যুক্ত নেই।"
      );
      setDoctors([]);
      setHospitals([]);
      return;
    }

    setDataLoading(true);
    setDataError("");

    try {
      const [hospitalResult, doctorResult, scheduleResult] =
        await Promise.all([
          supabase
            .from("hospitals")
            .select("id,name,english_name,whatsapp")
            .eq("id", hospitalId)
            .maybeSingle(),

          supabase
            .from("doctors")
            .select(
              "id,name,english_name,degree,specialty,photo_url,hospital_id"
            )
            .eq("hospital_id", hospitalId)
            .order("name"),

          supabase
            .from("doctor_schedules")
            .select("id,doctor_id,hospital_id,chamber,fee,days,times")
            .eq("hospital_id", hospitalId),
        ]);

      if (hospitalResult.error) throw hospitalResult.error;
      if (doctorResult.error) throw doctorResult.error;
      if (scheduleResult.error) throw scheduleResult.error;

      if (!hospitalResult.data) {
        throw new Error("আপনার সঙ্গে যুক্ত হাসপাতালটি পাওয়া যায়নি।");
      }

      const hospital = {
        id: hospitalResult.data.id,
        name: hospitalResult.data.name,
        englishName: hospitalResult.data.english_name || "",
        whatsapp: hospitalResult.data.whatsapp || "",
      };

      const schedulesByDoctor = new Map();

      (scheduleResult.data || []).forEach((schedule) => {
        const existing = schedulesByDoctor.get(schedule.doctor_id) || [];

        existing.push({
          ...hospital,
          scheduleId: schedule.id,
          chamber: schedule.chamber || "",
          fee: Number(schedule.fee || 0),
          days: Array.isArray(schedule.days)
            ? schedule.days.join(", ")
            : "",
          times: Array.isArray(schedule.times) ? schedule.times : [],
        });

        schedulesByDoctor.set(schedule.doctor_id, existing);
      });

      const ownDoctors = (doctorResult.data || []).map((doctor) => ({
        id: doctor.id,
        name: doctor.name || "",
        englishName: doctor.english_name || "",
        degree: doctor.degree || "",
        specialty: doctor.specialty || "",
        photo: doctor.photo_url || "",
        hospitals: schedulesByDoctor.get(doctor.id) || [],
      }));

      setHospitals([hospital]);
      setDoctors(ownDoctors);
    } catch (error) {
      console.error("Hospital Admin data loading error:", error);
      setDataError(
        error.message || "আপনার হাসপাতালের তথ্য লোড করা যায়নি।"
      );
    } finally {
      setDataLoading(false);
    }
  }

  // আগে থেকে Login করা থাকলে role ও hospital_id যাচাই করে।
  useEffect(() => {
    let mounted = true;

    async function checkUser(user) {
      if (!user) {
        if (mounted) {
          setLoggedIn(false);
          setAdminRole("");
          setAdminHospitalId(null);
        }
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, hospital_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        console.error("Profile lookup error:", error);
        setLoggedIn(false);
        setLoginError("Profile যাচাই করা যায়নি: " + error.message);
        return;
      }

      if (
        profile?.role !== "main_admin" &&
        profile?.role !== "hospital_admin"
      ) {
        await supabase.auth.signOut();

        if (mounted) {
          setLoggedIn(false);
          setAdminRole("");
          setAdminHospitalId(null);
          setLoginError("এই অ্যাকাউন্টে Admin অনুমতি নেই।");
        }

        return;
      }

      if (profile.role === "hospital_admin" && !profile.hospital_id) {
        setLoginError(
          "এই Hospital Admin অ্যাকাউন্টের সঙ্গে হাসপাতাল যুক্ত নেই।"
        );
        setLoggedIn(false);
        return;
      }

      setAdminRole(profile.role);
      setAdminHospitalId(profile.hospital_id || null);
      setLoggedIn(true);
      setLoginError("");

      if (profile.role === "hospital_admin") {
        await loadHospitalAdminData(profile.hospital_id);
      } else {
        await loadData();
        await loadBookingStats();
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Session error:", error);
        return;
      }

      if (!mounted) return;

      if (data.session?.user) {
        checkUser(data.session.user);
      } else {
        loadData();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY") {
        setAdminPage(true);
        setRecoveryMode(true);
        setForgotPasswordMode(false);
        setRecoveryError("");
        setRecoverySuccess("");
      }

      if (event === "SIGNED_OUT") {
        setLoggedIn(false);
        setAdminRole("");
        setAdminHospitalId(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const filteredDoctors = doctors.filter((doctor) => {
    const d = search.toLowerCase().trim();
    const h = hospitalSearch.toLowerCase().trim();

    const doctorMatch =
      (doctor.name || "").toLowerCase().includes(d) ||
      (doctor.englishName || "").toLowerCase().includes(d) ||
      (doctor.specialty || "").toLowerCase().includes(d) ||
      (doctor.degree || "").toLowerCase().includes(d);

    const hospitalMatch = (doctor.hospitals || []).some(
      (item) =>
        (item.name || "").toLowerCase().includes(h) ||
        (item.englishName || "").toLowerCase().includes(h)
    );

    return doctorMatch && hospitalMatch;
  });

  const currentHospital = bookingDoctor?.hospitals?.find(
    (item) => item.id === selectedHospital
  );

  const adminHospital = hospitals.find(
    (item) => item.id === adminHospitalId
  );

  function openBooking(doctor) {
    setBookingDoctor(doctor);
    setSelectedHospital(doctor.hospitals?.[0]?.id || "");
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

  async function sendWhatsApp(event) {
    event.preventDefault();

    if (bookingSending) return;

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

    // await-এর আগে নতুন tab খুলি, যাতে browser popup block না করে।
    const whatsappWindow = window.open("about:blank", "_blank");

    if (!whatsappWindow) {
      alert("WhatsApp খোলার জন্য Browser-এর popup permission দিন, তারপর আবার চেষ্টা করুন।");
      return;
    }

    try {
      setBookingSending(true);

      // Supabase থেকে আলাদা সিরিয়াল তৈরি এবং অনুরোধ সংরক্ষণ।
      const { data: serialNumber, error } = await supabase.rpc(
        "create_booking_request",
        {
          p_doctor_id: bookingDoctor.id,
          p_hospital_id: currentHospital.id,
          p_doctor_name: bookingDoctor.name,
          p_hospital_name: currentHospital.name,
          p_appointment_date: date,
          p_appointment_time: selectedTime,
        }
      );

      if (error) throw error;

      if (!Number.isInteger(serialNumber) || serialNumber < 1) {
        throw new Error("সিরিয়াল নম্বর পাওয়া যায়নি।");
      }

      const formattedSerial = String(serialNumber)
        .padStart(2, "0")
        .replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

      const bookingMessage = `নতুন সিরিয়াল অনুরোধ - DoctorSheba

আপনার সিরিয়াল নম্বর: ${formattedSerial}

রোগীর নাম: ${patientName.trim()}
রোগীর মোবাইল: ${phone.trim()}
ডাক্তার: ${bookingDoctor.name}
হাসপাতাল: ${currentHospital.name}
তারিখ: ${date}
সময়: ${selectedTime}
সিরিয়াল ফি: ৳${currentHospital.fee}

এটি একটি সিরিয়াল অনুরোধ, এখনো নিশ্চিত নয়।
হাসপাতাল WhatsApp-এ নিশ্চিত বা বাতিলের উত্তর জানাবে।`;

      const whatsappUrl =
        `https://wa.me/${number}?text=${encodeURIComponent(bookingMessage)}`;

      whatsappWindow.location.href = whatsappUrl;

      setMessage(
        `আপনার সিরিয়াল নম্বর ${formattedSerial} সংরক্ষিত হয়েছে। WhatsApp খুলেছে—মেসেজটি দেখে Send চাপুন। হাসপাতাল নিশ্চিত না করা পর্যন্ত সিরিয়াল নিশ্চিত নয়।`
      );
    } catch (error) {
      console.error("Booking request save error:", error);
      whatsappWindow.close();

      setMessage("সিরিয়াল তৈরি করা যায়নি, তাই WhatsApp খোলা হয়নি। আবার চেষ্টা করুন।");

      alert("সিরিয়াল তৈরি করা যায়নি: " + (error.message || "অজানা সমস্যা"));
    } finally {
      setBookingSending(false);
    }
  }

  async function sendPasswordReset(event) {
    event.preventDefault();
    setResetRequestError("");
    setResetRequestSuccess("");

    const resetEmail = email.trim().toLowerCase();

    if (!resetEmail) {
      setResetRequestError("আপনার ইমেইল লিখুন।");
      return;
    }

    try {
      setResetRequestLoading(true);

      const { error } = await supabase.auth.resetPasswordForEmail(
        resetEmail,
        {
          redirectTo: `${window.location.origin}/`,
        }
      );

      if (error) throw error;

      setResetRequestSuccess(
        "Password Reset Link আপনার ইমেইলে পাঠানো হয়েছে। Inbox ও Spam Folder দেখুন।"
      );
    } catch (error) {
      console.error("Password reset request error:", error);
      setResetRequestError(
        error.message || "Reset Email পাঠানো যায়নি।"
      );
    } finally {
      setResetRequestLoading(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");

    const loginValue = email.trim().toLowerCase();

    const loginEmail = loginValue.includes("@")
      ? loginValue
      : `${loginValue}@accounts.doctorserialbd.org`;

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, hospital_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (
        profile?.role !== "main_admin" &&
        profile?.role !== "hospital_admin"
      ) {
        await supabase.auth.signOut();
        throw new Error("এই অ্যাকাউন্টের Admin অনুমতি নেই।");
      }

      if (profile.role === "hospital_admin" && !profile.hospital_id) {
        await supabase.auth.signOut();

        throw new Error(
          "এই Hospital Admin অ্যাকাউন্টের সঙ্গে হাসপাতাল যুক্ত নেই।"
        );
      }

      setAdminRole(profile.role);
      setAdminHospitalId(profile.hospital_id || null);
      setLoggedIn(true);
      setAdminPage(true);
      setActiveMenu("dashboard");
      setPassword("");
      setLoginError("");

      if (profile.role === "main_admin") {
        await loadData();
        await loadBookingStats();
      } else {
        await loadHospitalAdminData(profile.hospital_id);
      }
    } catch (error) {
      console.error("Login error:", error);
      setLoginError("Username/ইমেইল অথবা Password সঠিক নয়।");
    }
  }

  async function handlePasswordReset(event) {
    event.preventDefault();
    setRecoveryError("");
    setRecoverySuccess("");

    if (newPassword.length < 8 || newPassword.length > 128) {
      setRecoveryError("পাসওয়ার্ড ৮-১২৮ অক্ষরের হতে হবে।");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setRecoveryError("দুটি পাসওয়ার্ড মিলছে না।");
      return;
    }

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, hospital_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (
        profile?.role !== "main_admin" &&
        profile?.role !== "hospital_admin"
      ) {
        throw new Error("এই অ্যাকাউন্টে Admin অনুমতি পাওয়া যায়নি।");
      }

      if (profile.role === "hospital_admin" && !profile.hospital_id) {
        throw new Error(
          "এই Hospital Admin অ্যাকাউন্টের সঙ্গে হাসপাতাল যুক্ত নেই।"
        );
      }

      setRecoverySuccess("পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।");
      setNewPassword("");
      setConfirmNewPassword("");
      setRecoveryMode(false);
      setLoggedIn(true);
      setAdminPage(true);
      setAdminRole(profile.role);
      setAdminHospitalId(profile.hospital_id || null);
      setActiveMenu("dashboard");

      if (profile.role === "main_admin") {
        await loadData();
        await loadBookingStats();
      } else {
        await loadHospitalAdminData(profile.hospital_id);
      }
    } catch (error) {
      console.error("Password reset error:", error);
      setRecoveryError(
        error.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি।"
      );
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Logout করা যায়নি: " + error.message);
      return;
    }

    setLoggedIn(false);
    setAdminRole("");
    setAdminHospitalId(null);
    setAdminPage(false);
    setActiveMenu("dashboard");
    setEmail("");
    setPassword("");
    setLoginError("");
    setRecoveryMode(false);
    setForgotPasswordMode(false);

    await loadData();
  }

  function handleHospitalChange(event) {
    const { name, value } = event.target;

    setHospitalForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Main Admin-এর Hospital এবং Hospital Admin account তৈরি/আপডেট।
  async function saveHospital(event) {
    event.preventDefault();

    if (hospitalSaving) return;

    const name = hospitalForm.name.trim();
    const username = hospitalUsername.trim().toLowerCase();

    if (!name) {
      alert("হাসপাতালের নাম লিখুন।");
      return;
    }

    const duplicate = hospitals.some(
      (item) =>
        item.name.toLowerCase() === name.toLowerCase() &&
        item.id !== editingHospitalId
    );

    if (duplicate) {
      alert("এই হাসপাতাল আগে থেকেই রয়েছে।");
      return;
    }

    try {
      setHospitalSaving(true);
      setAdminMessage("");

      if (editingHospitalId !== null) {
        if (username && !/^[a-z0-9_.-]{3,60}$/.test(username)) {
          throw new Error("Username সঠিক নয়।");
        }

        if (
          hospitalPassword &&
          (hospitalPassword.length < 8 ||
            hospitalPassword.length > 128)
        ) {
          throw new Error("Password ৮-১২৮ অক্ষরের হতে হবে।");
        }

        if (username || hospitalPassword) {
          const { data, error } = await supabase.functions.invoke(
            "create-hospital-admin",
            {
              body: {
                action: "update",
                hospitalId: editingHospitalId,
                username,
                password: hospitalPassword,
              },
            }
          );

          if (error) throw error;

          if (!data?.success) {
            throw new Error(
              data?.error || "Admin Account আপডেট হয়নি।"
            );
          }
        }

        const { error } = await supabase
          .from("hospitals")
          .update({
            name,
            english_name: hospitalForm.englishName.trim() || null,
            whatsapp: hospitalForm.whatsapp.trim() || null,
          })
          .eq("id", editingHospitalId);

        if (error) throw error;

        setAdminMessage("হাসপাতাল ও Admin Account আপডেট হয়েছে।");
      } else {
        if (!/^[a-z0-9_.-]{3,60}$/.test(username)) {
          throw new Error("Username ৩-৬০ অক্ষরের হতে হবে।");
        }

        if (
          hospitalPassword.length < 8 ||
          hospitalPassword.length > 128
        ) {
          throw new Error("Password ৮-১২৮ অক্ষরের হতে হবে।");
        }

        const { data, error } = await supabase.functions.invoke(
          "create-hospital-admin",
          {
            body: {
              name,
              username,
              password: hospitalPassword,
            },
          }
        );

        if (error) throw error;

        if (!data?.success || !data?.hospital?.id) {
          throw new Error(
            data?.error || "Hospital Admin তৈরি করা যায়নি।"
          );
        }

        const { error: updateError } = await supabase
          .from("hospitals")
          .update({
            english_name: hospitalForm.englishName.trim() || null,
            whatsapp: hospitalForm.whatsapp.trim() || null,
          })
          .eq("id", data.hospital.id);

        if (updateError) {
          throw new Error(
            "Hospital Admin তৈরি হয়েছে, কিন্তু ইংরেজি নাম/WhatsApp সংরক্ষণ হয়নি: " +
              updateError.message
          );
        }

        setAdminMessage(
          "হাসপাতাল ও Hospital Admin Account সফলভাবে তৈরি হয়েছে।"
        );
      }

      setHospitalForm(emptyHospital);
      setHospitalUsername("");
      setHospitalPassword("");
      setEditingHospitalId(null);
      setActiveMenu("hospitalList");

      await loadData();
    } catch (error) {
      console.error("Hospital save error:", error);
      setAdminMessage(
        error.message || "হাসপাতালের তথ্য সংরক্ষণ করা যায়নি।"
      );
    } finally {
      setHospitalSaving(false);
    }
  }

  function editHospital(hospital) {
    setHospitalForm({
      name: hospital.name || "",
      englishName: hospital.englishName || "",
      whatsapp: hospital.whatsapp || "",
    });

    setHospitalUsername("");
    setHospitalPassword("");
    setEditingHospitalId(hospital.id);
    setActiveMenu("hospitalAdd");
    setAdminMessage("");
  }

  function deleteHospital() {
    alert(
      "হাসপাতাল Delete আপাতত বন্ধ রাখা হয়েছে। সংশ্লিষ্ট ডাক্তার, শিডিউল ও Hospital Admin যাচাই করে পরে এই সুবিধা চালু করা হবে।"
    );
  }

  function handleDoctorChange(event) {
    const { name, value } = event.target;

    setDoctorForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function addSchedule() {
    const chosenHospitalId =
      adminRole === "hospital_admin"
        ? adminHospitalId
        : scheduleHospitalName;

    if (!chosenHospitalId) {
      alert("হাসপাতাল নির্বাচন করুন।");
      return;
    }

    const hospital = hospitals.find(
      (item) => item.id === chosenHospitalId
    );

    if (!hospital) {
      alert("হাসপাতালের তথ্য পাওয়া যায়নি। আবার Dashboard লোড করুন।");
      return;
    }

    const newSchedule = {
      id: hospital.id,
      name: hospital.name,
      englishName: hospital.englishName || "",
      whatsapp: hospital.whatsapp || "",
      chamber: scheduleChamber.trim(),
      fee: Number(scheduleFee) || 0,
      days: scheduleDays,
      times: scheduleTimes
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    if (adminRole === "hospital_admin") {
      setDoctorSchedules((prev) => {
        const existing = prev.find(
          (item) => item.id === adminHospitalId
        );

        return [
          {
            ...newSchedule,
            scheduleId: existing?.scheduleId || null,
          },
        ];
      });
    } else {
      if (
        doctorSchedules.some(
          (item) => item.id === chosenHospitalId
        )
      ) {
        alert("এই হাসপাতালটি ইতিমধ্যে যুক্ত করা হয়েছে।");
        return;
      }

      setDoctorSchedules((prev) => [...prev, newSchedule]);
    }

    setScheduleHospitalName("");
    setScheduleChamber("");
    setScheduleFee("");
    setScheduleDays("");
    setScheduleTimes("");
  }

  function resetDoctorForm() {
    setDoctorForm(emptyDoctor);
    setDoctorPhoto("");
    setDoctorPhotoBlob(null);
    setDoctorSchedules([]);
    setEditingId(null);
    setScheduleHospitalName("");
    setScheduleChamber("");
    setScheduleFee("");
    setScheduleDays("");
    setScheduleTimes("");
  }

  async function handleDoctorPhoto(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("ছবির মূল ফাইল ৫ MB-এর কম হতে হবে।");
      event.target.value = "";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("শুধু JPG, PNG অথবা WebP ছবি নির্বাচন করুন।");
      event.target.value = "";
      return;
    }

    try {
      const blob = await compressImage(file);

      if (blob.size > 2 * 1024 * 1024) {
        alert(
          "কমপ্রেস করার পরও ছবিটি ২ MB-এর বেশি। অন্য ছবি দিন।"
        );
        event.target.value = "";
        return;
      }

      setDoctorPhotoBlob(blob);
      setDoctorPhoto(URL.createObjectURL(blob));
    } catch (error) {
      alert(error.message);
      event.target.value = "";
    }
  }

  async function uploadDoctorPhoto(doctorId) {
    if (!doctorPhotoBlob) {
      return doctorPhoto || null;
    }

    const path = `${doctorId}/${crypto.randomUUID()}.jpg`;

    const { error } = await supabase.storage
      .from("doctor-photos")
      .upload(path, doctorPhotoBlob, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from("doctor-photos")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async function saveDoctor(event) {
    event.preventDefault();

    if (doctorSaving) return;

    if (!doctorForm.name.trim()) {
      alert("ডাক্তারের নাম লিখুন।");
      return;
    }

    if (!doctorForm.specialty.trim()) {
      alert("ডাক্তারের বিশেষজ্ঞতা লিখুন।");
      return;
    }

    if (doctorSchedules.length === 0) {
      alert("কমপক্ষে একটি হাসপাতাল ও শিডিউল যুক্ত করুন।");
      return;
    }

    if (
      adminRole === "hospital_admin" &&
      (!adminHospitalId ||
        doctorSchedules.length !== 1 ||
        doctorSchedules[0].id !== adminHospitalId)
    ) {
      alert(
        "আপনি শুধু নিজের হাসপাতালের একটি শিডিউল সংরক্ষণ করতে পারবেন।"
      );
      return;
    }

    setDoctorSaving(true);
    setAdminMessage("");

    // আগে থেকে থাকা ডাক্তারের সংরক্ষিত ছবির URL ধরে রাখি।
    const existingDoctor = editingId
      ? doctors.find((doctor) => doctor.id === editingId)
      : null;

    const existingPhotoUrl = existingDoctor?.photo || (
      doctorPhotoBlob ? null : doctorPhoto || null
    );

    const doctorId = editingId || crypto.randomUUID();

    try {
      const doctorPayload = {
        name: doctorForm.name.trim(),
        english_name: doctorForm.englishName.trim() || null,
        degree: doctorForm.degree.trim() || null,
        specialty: doctorForm.specialty.trim(),
        chamber: null,
        schedule: null,
        photo_url: existingPhotoUrl,
      };

      if (adminRole === "hospital_admin") {
        doctorPayload.hospital_id = adminHospitalId;
      } else if (!editingId) {
        doctorPayload.hospital_id = null;
      }

      // ধাপ ১: আগে ডাক্তারের রেকর্ড তৈরি অথবা আপডেট।
      let doctorResult;

      if (editingId) {
        let updateQuery = supabase
          .from("doctors")
          .update(doctorPayload)
          .eq("id", doctorId);

        if (adminRole === "hospital_admin") {
          updateQuery = updateQuery.eq(
            "hospital_id",
            adminHospitalId
          );
        }

        doctorResult = await updateQuery.select("id").single();
      } else {
        doctorResult = await supabase
          .from("doctors")
          .insert({
            id: doctorId,
            ...doctorPayload,
          })
          .select("id")
          .single();
      }

      if (doctorResult.error) throw doctorResult.error;

      // নতুন রেকর্ড তৈরি হয়ে গেলে পরবর্তী ব্যর্থতায় একই রেকর্ডে
      // আবার চেষ্টা করা যাবে, নতুন ডাক্তার তৈরি হবে না।
      setEditingId(doctorId);

      // ধাপ ২: ডাক্তারের রেকর্ড তৈরি হওয়ার পর ছবি আপলোড।
      if (doctorPhotoBlob) {
        const uploadedPhotoUrl = await uploadDoctorPhoto(doctorId);

        let photoUpdateQuery = supabase
          .from("doctors")
          .update({ photo_url: uploadedPhotoUrl })
          .eq("id", doctorId);

        if (adminRole === "hospital_admin") {
          photoUpdateQuery = photoUpdateQuery.eq(
            "hospital_id",
            adminHospitalId
          );
        }

        const { error: photoUpdateError } =
          await photoUpdateQuery.select("id").single();

        if (photoUpdateError) throw photoUpdateError;
      }

      // ধাপ ৩: শিডিউল সংরক্ষণ।
      if (adminRole === "hospital_admin") {
        const schedule = doctorSchedules[0];

        const schedulePayload = {
          doctor_id: doctorId,
          hospital_id: adminHospitalId,
          chamber: schedule.chamber || null,
          fee: Number(schedule.fee) || 0,
          days: (schedule.days || "")
            .split(",")
            .map((day) => day.trim())
            .filter(Boolean),
          times: schedule.times || [],
        };

        let scheduleResult;

        if (editingId && schedule.scheduleId) {
          scheduleResult = await supabase
            .from("doctor_schedules")
            .update(schedulePayload)
            .eq("id", schedule.scheduleId)
            .eq("doctor_id", doctorId)
            .eq("hospital_id", adminHospitalId);
        } else {
          scheduleResult = await supabase
            .from("doctor_schedules")
            .insert(schedulePayload);
        }

        if (scheduleResult.error) throw scheduleResult.error;
      } else {
        const newScheduleRows = doctorSchedules.map(
          (schedule) => ({
            doctor_id: doctorId,
            hospital_id: schedule.id,
            chamber: schedule.chamber || null,
            fee: Number(schedule.fee) || 0,
            days: (schedule.days || "")
              .split(",")
              .map((day) => day.trim())
              .filter(Boolean),
            times: schedule.times || [],
          })
        );

        const { error: insertScheduleError } = await supabase
          .from("doctor_schedules")
          .insert(newScheduleRows);

        if (insertScheduleError) throw insertScheduleError;

        if (editingId) {
          const oldScheduleIds =
            doctors
              .find((doctor) => doctor.id === editingId)
              ?.hospitals?.map((item) => item.scheduleId)
              .filter(Boolean) || [];

          if (oldScheduleIds.length > 0) {
            const { error: deleteOldError } = await supabase
              .from("doctor_schedules")
              .delete()
              .in("id", oldScheduleIds);

            if (deleteOldError) {
              throw new Error(
                "নতুন শিডিউল যোগ হয়েছে, কিন্তু পুরোনো শিডিউল মুছতে সমস্যা হয়েছে: " +
                  deleteOldError.message
              );
            }
          }
        }
      }

      setAdminMessage(
        editingId
          ? "ডাক্তারের তথ্য আপডেট হয়েছে।"
          : "নতুন ডাক্তার Supabase-এ যোগ হয়েছে।"
      );

      resetDoctorForm();
      setActiveMenu("doctorList");

      if (adminRole === "hospital_admin") {
        await loadHospitalAdminData(adminHospitalId);
      } else {
        await loadData();
      }
    } catch (error) {
      console.error("Doctor save error:", error);
      setAdminMessage(
        error.message ||
          "ডাক্তারের তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"
      );

      // ব্যর্থ হলে ফর্ম ও নির্বাচিত ছবি মুছব না।
      // doctorId ইতিমধ্যে তৈরি হয়ে থাকলে editingId সেট করা আছে।
      if (doctorPhotoBlob) {
        setAdminMessage(
          "ডাক্তারের রেকর্ড তৈরি/আপডেট হয়েছে, কিন্তু ছবি বা পরবর্তী তথ্য সংরক্ষণে সমস্যা হয়েছে: " +
            (error.message || "অজানা সমস্যা") +
            "। ফর্ম ঠিক করে আবার চেষ্টা করুন।"
        );
      }
    } finally {
      setDoctorSaving(false);
    }
  }

  function editDoctor(doctor) {
    setDoctorForm({
      name: doctor.name || "",
      englishName: doctor.englishName || "",
      degree: doctor.degree || "",
      specialty: doctor.specialty || "",
    });

    setDoctorPhoto(doctor.photo || "");
    setDoctorPhotoBlob(null);

    const doctorHospitalSchedules = (
      doctor.hospitals || []
    ).map((item) => ({
      ...item,
      times: Array.isArray(item.times) ? item.times : [],
    }));

    setDoctorSchedules(doctorHospitalSchedules);

    const firstSchedule = doctorHospitalSchedules[0];

    setScheduleHospitalName(firstSchedule?.id || "");
    setScheduleChamber(firstSchedule?.chamber || "");
    setScheduleFee(
      firstSchedule?.fee !== undefined
        ? String(firstSchedule.fee)
        : ""
    );
    setScheduleDays(firstSchedule?.days || "");
    setScheduleTimes(
      (firstSchedule?.times || []).join(", ")
    );

    setEditingId(doctor.id);
    setActiveMenu("doctorAdd");
    setAdminMessage("");
  }

  async function deleteDoctor(id) {
    if (
      !window.confirm(
        "এই ডাক্তারকে Supabase থেকে মুছে ফেলতে চান?"
      )
    ) {
      return;
    }

    try {
      if (adminRole === "hospital_admin") {
        if (!adminHospitalId) {
          throw new Error("আপনার হাসপাতালের ID পাওয়া যায়নি।");
        }

        const {
          data: otherSchedules,
          error: otherScheduleError,
        } = await supabase
          .from("doctor_schedules")
          .select("id")
          .eq("doctor_id", id)
          .neq("hospital_id", adminHospitalId);

        if (otherScheduleError) throw otherScheduleError;

        if ((otherSchedules || []).length > 0) {
          throw new Error(
            "এই ডাক্তার অন্য হাসপাতালেও যুক্ত আছেন। অন্য হাসপাতালের শিডিউল অক্ষত রাখতে Main Admin-এর মাধ্যমে Delete করুন।"
          );
        }

        const { error: scheduleDeleteError } = await supabase
          .from("doctor_schedules")
          .delete()
          .eq("doctor_id", id)
          .eq("hospital_id", adminHospitalId);

        if (scheduleDeleteError) {
          throw scheduleDeleteError;
        }

        const { error: doctorDeleteError } = await supabase
          .from("doctors")
          .delete()
          .eq("id", id)
          .eq("hospital_id", adminHospitalId);

        if (doctorDeleteError) throw doctorDeleteError;
      } else {
        const { error } = await supabase
          .from("doctors")
          .delete()
          .eq("id", id);

        if (error) throw error;
      }

      setAdminMessage("ডাক্তারের তথ্য মুছে ফেলা হয়েছে।");

      if (adminRole === "hospital_admin") {
        await loadHospitalAdminData(adminHospitalId);
      } else {
        await loadData();
      }
    } catch (error) {
      console.error("Doctor delete error:", error);
      setAdminMessage(
        error.message || "ডাক্তার মুছে ফেলা যায়নি।"
      );
    }
  }

  function changeMenu(menu) {
    setActiveMenu(menu);
    setAdminMessage("");
    if (menu === "dashboard" && adminRole === "main_admin") loadBookingStats();

    if (menu === "doctorAdd") {
      resetDoctorForm();
    }

    if (menu === "hospitalAdd") {
      setHospitalForm(emptyHospital);
      setEditingHospitalId(null);
      setHospitalUsername("");
      setHospitalPassword("");
    }
  }

  async function openAdminPage() {
    setAdminPage(true);
    setAdminMessage("");

    if (loggedIn && adminRole === "hospital_admin") {
      await loadHospitalAdminData(adminHospitalId);
    } else if (loggedIn && adminRole === "main_admin") {
      await loadData();
      await loadBookingStats();
    }
  }

  async function showPublicWebsite() {
    setAdminPage(false);
    await loadData();
  }

  const totalSchedules = doctors.reduce(
    (total, doctor) =>
      total + (doctor.hospitals || []).length,
    0
  );

  const isHospitalAdmin = adminRole === "hospital_admin";

  const pageTitle =
    activeMenu === "dashboard"
      ? "Dashboard"
      : activeMenu === "hospitalAdd"
      ? "হাসপাতাল যোগ / সম্পাদনা"
      : activeMenu === "hospitalList"
      ? "হাসপাতালের তালিকা"
      : activeMenu === "doctorAdd"
      ? "ডাক্তার যোগ / সম্পাদনা"
      : "ডাক্তারের তালিকা";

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
                onClick={openAdminPage}
              >
                Admin
              </button>
            </div>

            <div className="header-search">
              <h2>সহজে ডাক্তার খুঁজুন</h2>

              <div className="search-box">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ডাক্তারের নাম বা বিশেষজ্ঞতা"
                />

                <input
                  value={hospitalSearch}
                  onChange={(e) => setHospitalSearch(e.target.value)}
                  placeholder="হাসপাতালের নাম"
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

            {dataLoading ? (
              <p>তথ্য লোড হচ্ছে...</p>
            ) : dataError ? (
              <div>
                <p className="admin-error">{dataError}</p>
                <button onClick={loadData}>
                  আবার চেষ্টা করুন
                </button>
              </div>
            ) : filteredDoctors.length === 0 ? (
              <p className="no-doctor">
                এখনো কোনো ডাক্তার যোগ করা হয়নি।
              </p>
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
                        {doctor.hospitals.map((hospital) => (
                          <p key={hospital.scheduleId}>
                            <strong>{hospital.name}</strong>
                            <br />
                            ফি: ৳{hospital.fee}
                            <br />
                            দিন: {hospital.days}
                            <br />
                            সময়: {hospital.times.join(", ")}
                          </p>
                        ))}
                      </div>

                      {doctor.hospitals.length > 0 && (
                        <button
                          className="booking-button"
                          onClick={() => openBooking(doctor)}
                        >
                          সিরিয়াল নিন
                        </button>
                      )}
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
                    {bookingDoctor.hospitals.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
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

                    {(currentHospital?.times || []).map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    className="booking-button"
                    disabled={bookingSending}
                  >
                    {bookingSending ? "অনুরোধ সংরক্ষণ হচ্ছে..." : "WhatsApp-এ সিরিয়াল অনুরোধ পাঠান"}
                  </button>
                </form>

                {message && (
                  <p className="status-message">{message}</p>
                )}

                <p className="demo-note">
                  হাসপাতাল নিশ্চিত না করা পর্যন্ত সিরিয়াল নিশ্চিত নয়। হিসাবের জন্য হাসপাতাল, ডাক্তার, তারিখ ও সময় সংরক্ষণ হবে; রোগীর নাম ও ফোন নম্বর সংরক্ষণ করা হবে না।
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
          {recoveryMode ? (
            <div className="admin-login-wrap">
              <form
                className="admin-login"
                onSubmit={handlePasswordReset}
              >
                <div className="admin-logo">🩺 ডাক্তারসেবা</div>
                <h2>নতুন পাসওয়ার্ড সেট করুন</h2>

                <label>নতুন পাসওয়ার্ড</label>

                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="নতুন পাসওয়ার্ড"
                />

                <label>পাসওয়ার্ড আবার লিখুন</label>

                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) =>
                    setConfirmNewPassword(e.target.value)
                  }
                  placeholder="পাসওয়ার্ড নিশ্চিত করুন"
                />

                {recoveryError && (
                  <p className="admin-error">{recoveryError}</p>
                )}

                {recoverySuccess && (
                  <p className="admin-success">{recoverySuccess}</p>
                )}

                <button
                  className="admin-primary-button"
                  type="submit"
                >
                  পাসওয়ার্ড পরিবর্তন করুন
                </button>
              </form>
            </div>
          ) : !loggedIn ? (
            <div className="admin-login-wrap">
              {forgotPasswordMode ? (
                <form
                  className="admin-login"
                  onSubmit={sendPasswordReset}
                >
                  <div className="admin-logo">🩺 ডাক্তারসেবা</div>
                  <h2>পাসওয়ার্ড রিসেট</h2>

                  <label>ইমেইল</label>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Admin Email"
                  />

                  {resetRequestError && (
                    <p className="admin-error">
                      {resetRequestError}
                    </p>
                  )}

                  {resetRequestSuccess && (
                    <p className="admin-success">
                      {resetRequestSuccess}
                    </p>
                  )}

                  <button
                    className="admin-primary-button"
                    type="submit"
                    disabled={resetRequestLoading}
                  >
                    {resetRequestLoading
                      ? "অপেক্ষা করুন..."
                      : "Reset Link পাঠান"}
                  </button>

                  <button
                    type="button"
                    className="admin-back-button"
                    onClick={() => {
                      setForgotPasswordMode(false);
                      setResetRequestError("");
                      setResetRequestSuccess("");
                    }}
                  >
                    Login-এ ফিরে যান
                  </button>
                </form>
              ) : (
                <form
                  className="admin-login"
                  onSubmit={handleLogin}
                >
                  <div className="admin-logo">🩺 ডাক্তারসেবা</div>
                  <h2>Admin Login</h2>

                  <label>ইমেইল অথবা Username</label>

                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email অথবা Hospital Username"
                    autoComplete="username"
                  />

                  <label>পাসওয়ার্ড</label>

                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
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
                    onClick={() => {
                      setForgotPasswordMode(true);
                      setResetRequestError("");
                      setResetRequestSuccess("");
                      setLoginError("");
                    }}
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>

                  <button
                    type="button"
                    className="admin-back-button"
                    onClick={() => setAdminPage(false)}
                  >
                    ওয়েবসাইটে ফিরে যান
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="admin-layout">
              <aside className="admin-sidebar">
                <h2>🩺 ডাক্তারসেবা</h2>

                <p>
                  {isHospitalAdmin ? "Hospital Admin" : "Main Admin"}
                </p>

                {isHospitalAdmin && adminHospital && (
                  <p>{adminHospital.name}</p>
                )}

                <button
                  onClick={() => changeMenu("dashboard")}
                >
                  Dashboard
                </button>

                {isHospitalAdmin ? (
                  <>
                    <button
                      onClick={() => changeMenu("doctorAdd")}
                    >
                      ডাক্তার যোগ করুন
                    </button>

                    <button
                      onClick={() => changeMenu("doctorList")}
                    >
                      ডাক্তারের তালিকা
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => changeMenu("hospitalAdd")}
                    >
                      হাসপাতাল যোগ করুন
                    </button>

                    <button
                      onClick={() => changeMenu("hospitalList")}
                    >
                      হাসপাতালের তালিকা
                    </button>

                    <button
                      onClick={() => changeMenu("doctorAdd")}
                    >
                      ডাক্তার যোগ করুন
                    </button>

                    <button
                      onClick={() => changeMenu("doctorList")}
                    >
                      ডাক্তারের তালিকা
                    </button>
                  </>
                )}

                <button
                  className="admin-sidebar-logout"
                  onClick={logout}
                >
                  Logout
                </button>
              </aside>

              <main className="admin-main">
                <div className="admin-topbar">
                  <h2>{pageTitle}</h2>

                  <button onClick={showPublicWebsite}>
                    ওয়েবসাইট দেখুন
                  </button>
                </div>

                {adminMessage && (
                  <p className="admin-success">{adminMessage}</p>
                )}

                {dataLoading && (
                  <div className="admin-panel-card">
                    <p>তথ্য লোড হচ্ছে...</p>
                  </div>
                )}

                {dataError && (
                  <div className="admin-panel-card">
                    <p className="admin-error">{dataError}</p>

                    <button
                      onClick={() =>
                        isHospitalAdmin
                          ? loadHospitalAdminData(adminHospitalId)
                          : loadData()
                      }
                    >
                      আবার লোড করুন
                    </button>
                  </div>
                )}

                {activeMenu === "dashboard" && (
                  <>
                    <div className="admin-stats">
                      <div className="admin-stat-card">
                        <h3>মোট ডাক্তার</h3>
                        <h2>{doctors.length}</h2>
                      </div>

                      <div className="admin-stat-card">
                        <h3>
                          {isHospitalAdmin
                            ? "হাসপাতাল"
                            : "মোট হাসপাতাল"}
                        </h3>

                        <h2>
                          {isHospitalAdmin
                            ? adminHospital?.name || "লোড হচ্ছে"
                            : hospitals.length}
                        </h2>
                      </div>

                      <div className="admin-stat-card">
                        <h3>মোট হাসপাতাল শিডিউল</h3>
                        <h2>{totalSchedules}</h2>
                      </div>
                    </div>

                    {!isHospitalAdmin && (
                      <>
                        <div className="admin-stats">
                          <div className="admin-stat-card">
                            <h3>মোট সিরিয়াল অনুরোধ</h3>
                            <h2>{bookingStatsLoading ? "..." : bookingStats.total}</h2>
                          </div>
                        </div>
                        <div className="admin-panel-card">
                          <div className="admin-form-actions">
                            <h3>সিরিয়ালের হিসাব</h3>
                            <button type="button" onClick={loadBookingStats} disabled={bookingStatsLoading}>
                              {bookingStatsLoading ? "লোড হচ্ছে..." : "হিসাব রিফ্রেশ"}
                            </button>
                          </div>
                          {bookingStatsError && <p className="admin-error">{bookingStatsError}</p>}
                          <div className="admin-form-grid">
                            <div>
                              <h4>হাসপাতালভিত্তিক অনুরোধ</h4>
                              {bookingStats.hospitals.length ? bookingStats.hospitals.map((item) => (
                                <p key={item.name}>{item.name}: <strong>{item.count}</strong></p>
                              )) : <p>এখনো কোনো অনুরোধ নেই।</p>}
                            </div>
                            <div>
                              <h4>ডাক্তারভিত্তিক অনুরোধ</h4>
                              {bookingStats.doctors.length ? bookingStats.doctors.map((item) => (
                                <p key={item.name}>{item.name}: <strong>{item.count}</strong></p>
                              )) : <p>এখনো কোনো অনুরোধ নেই।</p>}
                            </div>
                          </div>
                          <p className="booking-reply-footnote">এখানে শুধু অনুরোধের সংখ্যা রাখা হয়। রোগীর নাম ও ফোন নম্বর সংরক্ষণ করা হয় না।</p>
                        </div>
                      </>
                    )}

                    <div className="admin-panel-card">
                      <h3>
                        স্বাগতম,{" "}
                        {isHospitalAdmin
                          ? "Hospital Admin"
                          : "Main Admin"}
                      </h3>

                      {!isHospitalAdmin && (
                        <>
                          <p>
                            ডাক্তার, হাসপাতাল, ছবি ও শিডিউলের তথ্য
                            Supabase থেকে লোড হচ্ছে।
                          </p>

                          <p>
                            পুরোনো Local Storage-এর তথ্য এখনো
                            মুছে ফেলা হয়নি। সেগুলো পরে যাচাই করে
                            আমদানি করতে হবে।
                          </p>
                        </>
                      )}
                    </div>
                  </>
                )}

                {!isHospitalAdmin &&
                  activeMenu === "hospitalAdd" && (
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

                          <label>
                            Hospital Admin Username

                            <input
                              required={editingHospitalId === null}
                              value={hospitalUsername}
                              onChange={(e) =>
                                setHospitalUsername(e.target.value)
                              }
                              placeholder={
                                editingHospitalId === null
                                  ? "hospital_admin"
                                  : "নতুন Username (পরিবর্তন করতে চাইলে)"
                              }
                              autoComplete="username"
                            />
                          </label>

                          <label>
                            Hospital Admin Password

                            <input
                              required={editingHospitalId === null}
                              type="password"
                              minLength={8}
                              maxLength={128}
                              value={hospitalPassword}
                              onChange={(e) =>
                                setHospitalPassword(e.target.value)
                              }
                              placeholder={
                                editingHospitalId === null
                                  ? "নতুন Password"
                                  : "নতুন Password (পরিবর্তন করতে চাইলে)"
                              }
                              autoComplete="new-password"
                            />
                          </label>
                        </div>

                        <div className="admin-form-actions">
                          <button
                            className="admin-primary-button"
                            type="submit"
                            disabled={hospitalSaving}
                          >
                            {hospitalSaving
                              ? "অপেক্ষা করুন..."
                              : editingHospitalId !== null
                              ? "আপডেট করুন"
                              : "হাসপাতাল ও Admin তৈরি করুন"}
                          </button>

                          <button
                            type="button"
                            className="admin-cancel-button"
                            disabled={hospitalSaving}
                            onClick={() => {
                              setHospitalForm(emptyHospital);
                              setHospitalUsername("");
                              setHospitalPassword("");
                              setEditingHospitalId(null);
                            }}
                          >
                            বাতিল
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                {!isHospitalAdmin &&
                  activeMenu === "hospitalList" && (
                    <div className="admin-panel-card">
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>হাসপাতালের নাম</th>
                              <th>ইংরেজি নাম</th>
                              <th>WhatsApp</th>
                              <th>কাজ</th>
                            </tr>
                          </thead>

                          <tbody>
                            {hospitals.map((hospital) => (
                              <tr key={hospital.id}>
                                <td>{hospital.name}</td>
                                <td>{hospital.englishName}</td>
                                <td>{hospital.whatsapp}</td>

                                <td>
                                  <div className="admin-row-actions">
                                    <button
                                      onClick={() =>
                                        editHospital(hospital)
                                      }
                                    >
                                      Edit
                                    </button>

                                    <button
                                      className="admin-delete-button"
                                      onClick={deleteHospital}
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
                          <p>
                            এখনো কোনো হাসপাতাল যোগ করা হয়নি।
                          </p>
                        )}
                      </div>
                    </div>
                  )}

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
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleDoctorPhoto}
                          />
                        </label>
                      </div>

                      {doctorPhoto && (
                        <div className="doctor-preview">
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

                      {isHospitalAdmin && (
                        <p>
                          হাসপাতাল:{" "}
                          <strong>
                            {adminHospital?.name || "লোড হচ্ছে..."}
                          </strong>
                        </p>
                      )}

                      <div className="admin-form-grid">
                        {!isHospitalAdmin && (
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
                                  value={hospital.id}
                                >
                                  {hospital.name}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}

                        <label>
                          চেম্বার

                          <input
                            value={scheduleChamber}
                            onChange={(e) =>
                              setScheduleChamber(e.target.value)
                            }
                            placeholder="চেম্বারের নাম/ঠিকানা"
                          />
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
                        disabled={
                          isHospitalAdmin && !adminHospitalId
                        }
                      >
                        {isHospitalAdmin
                          ? "শিডিউল যোগ / আপডেট করুন"
                          : "হাসপাতাল যুক্ত করুন"}
                      </button>

                      <div>
                        {doctorSchedules.map((schedule) => (
                          <div key={schedule.id}>
                            <p>
                              {schedule.name} — ৳{schedule.fee} —{" "}
                              {schedule.days} —{" "}
                              {schedule.times.join(", ")}
                            </p>

                            {!isHospitalAdmin && (
                              <button
                                type="button"
                                className="admin-delete-button"
                                onClick={() =>
                                  setDoctorSchedules((prev) =>
                                    prev.filter(
                                      (item) =>
                                        item.id !== schedule.id
                                    )
                                  )
                                }
                              >
                                বাদ দিন
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="admin-form-actions">
                        <button
                          className="admin-primary-button"
                          type="submit"
                          disabled={doctorSaving || dataLoading}
                        >
                          {doctorSaving
                            ? "সংরক্ষণ হচ্ছে..."
                            : editingId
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
                                {doctor.hospitals
                                  .map((item) => item.name)
                                  .join(", ")}
                              </td>

                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    onClick={() =>
                                      editDoctor(doctor)
                                    }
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
                        <p>
                          এখনো কোনো ডাক্তার যোগ করা হয়নি।
                        </p>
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
