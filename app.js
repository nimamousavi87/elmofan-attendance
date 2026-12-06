
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jwebvcsbepfvfrcpotjc.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const loginPage = document.getElementById("loginPage");
const dashboardPage = document.getElementById("dashboardPage");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

const sections = {
  overview: "داشبورد اصلی",
  classes: "مدیریت کلاس‌ها",
  teachers: "مدیریت معلمان",
  attendance: "حضور و غیاب",
  reports: "گزارش‌ها"
};

// نمایش داشبورد
function showDashboard(profile) {
  loginPage.hidden = true;
  dashboardPage.hidden = false;

  document.getElementById("adminName").textContent =
    profile.full_name;

  // منوی مدیریت فقط برای مدیر
  document.querySelectorAll(".menu-item").forEach((button) => {
    if (profile.role !== "admin" && button.dataset.section !== "overview") {
      button.hidden = true;
    }
  });

  openSection("overview");
}

// تغییر بخش داشبورد
function openSection(sectionName) {
  if (!sections[sectionName]) return;

  document.querySelectorAll(".dashboard-section").forEach((section) => {
    section.hidden = true;
  });

  const target = document.getElementById(
    sectionName + "Section"
  );

  if (target) target.hidden = false;

  document.getElementById("sectionTitle").textContent =
    sections[sectionName];

  document.querySelectorAll(".menu-item").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.section === sectionName
    );
  });
}

// کلیک روی منوی داشبورد
document.querySelectorAll(".menu-item").forEach((button) => {
  button.addEventListener("click", () => {
    openSection(button.dataset.section);
  });
});

// دریافت اطلاعات پروفایل
async function loadProfile(user) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error("حساب کاربری شما غیرفعال است.");
  }

  showDashboard(profile);
}

// ورود
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginButton.disabled = true;
  loginMessage.style.color = "#fbbf24";
  loginMessage.textContent = "در حال بررسی اطلاعات...";

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    await loadProfile(data.user);

  } catch (error) {
    loginMessage.style.color = "#fca5a5";
    loginMessage.textContent =
      error.message || "ورود انجام نشد.";
  } finally {
    loginButton.disabled = false;
  }
});

// خروج
logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  const { error } = await supabase.auth.signOut();

  logoutButton.disabled = false;

  if (error) {
    alert("خروج انجام نشد: " + error.message);
    return;
  }

  dashboardPage.hidden = true;
  loginPage.hidden = false;
  loginForm.reset();
  loginMessage.textContent = "";
});

// بررسی ورود قبلی
async function checkExistingSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error(error);
    return;
  }

  if (data.session) {
    try {
      await loadProfile(data.session.user);
    } catch (error) {
      loginPage.hidden = false;
      dashboardPage.hidden = true;
      loginMessage.textContent = error.message;
    }
  }
}

checkExistingSession();

console.log("Elm o Fan Dashboard Ready");
