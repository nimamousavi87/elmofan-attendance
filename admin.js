
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  "https://jwebvcsbepfvfrcpotjc.supabase.co",
  "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2"
);

const sections = {
  overview: "داشبورد اصلی",
  classes: "مدیریت کلاس‌ها",
  teachers: "مدیریت معلمان",
  attendance: "حضور و غیاب",
  reports: "گزارش‌ها"
};

async function initializeAdmin() {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session) {
    window.location.replace("index.html");
    return;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", data.session.user.id)
    .single();

  if (
    profileError ||
    !profile ||
    !profile.is_active ||
    profile.role !== "admin"
  ) {
    await supabase.auth.signOut();
    window.location.replace("index.html");
    return;
  }

  document.getElementById("adminName").textContent =
    profile.full_name;

  setupNavigation();
  setupLogout();
  await loadDashboard();
}

function setupNavigation() {
  document.querySelectorAll(".menu-item").forEach(button => {
    button.addEventListener("click", () => {
      const name = button.dataset.section;

      if (!sections[name]) return;

      document.querySelectorAll(".dashboard-section")
        .forEach(section => {
          section.hidden = true;
        });

      const target = document.getElementById(name + "Section");

      if (target) target.hidden = false;

      document.querySelectorAll(".menu-item")
        .forEach(item => {
          item.classList.remove("active");
        });

      button.classList.add("active");

      document.getElementById("sectionTitle").textContent =
        sections[name];
    });
  });
}

function setupLogout() {
  document.getElementById("logoutButton")
    .addEventListener("click", async () => {
      const button = document.getElementById("logoutButton");
      button.disabled = true;

      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("خروج انجام نشد: " + error.message);
        button.disabled = false;
        return;
      }

      window.location.replace("index.html");
    });
}

async function loadDashboard() {
  const { count: classCount, error: classError } =
    await supabase
      .from("classes")
      .select("*", { count: "exact", head: true });

  if (!classError) {
    document.getElementById("classCount").textContent =
      classCount ?? 0;
  }

  const { count: teacherCount, error: teacherError } =
    await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "teacher")
      .eq("is_active", true);

  if (!teacherError) {
    document.getElementById("teacherCount").textContent =
      teacherCount ?? 0;
  }

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Tehran"
  });

  const { count: sessionCount, error: sessionError } =
    await supabase
      .from("attendance_sessions")
      .select("*", { count: "exact", head: true })
      .eq("session_date", today);

  if (!sessionError) {
    document.getElementById("sessionCount").textContent =
      sessionCount ?? 0;
  }
}

initializeAdmin();
