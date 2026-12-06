
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  "https://jwebvcsbepfvfrcpotjc.supabase.co",
  "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2"
);

async function initializeAdmin() {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !sessionData.session) {
    window.location.replace("index.html");
    return;
  }

  const user = sessionData.session.user;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", user.id)
    .single();

  if (error || !profile || !profile.is_active ||
      profile.role !== "admin") {
    await supabase.auth.signOut();
    window.location.replace("index.html");
    return;
  }

  document.getElementById("adminName").textContent =
    profile.full_name;

  setupNavigation();
  loadDashboard();
}

function setupNavigation() {
  document.querySelectorAll(".menu-item").forEach(button => {
    button.addEventListener("click", () => {
      const name = button.dataset.section;

      document.querySelectorAll(".dashboard-section")
        .forEach(section => section.hidden = true);

      const target = document.getElementById(name + "Section");

      if (target) target.hidden = false;

      document.querySelectorAll(".menu-item")
        .forEach(item => item.classList.remove("active"));

      button.classList.add("active");

      const titles = {
        overview: "داشبورد اصلی",
        classes: "مدیریت کلاس‌ها",
        teachers: "مدیریت معلمان",
        attendance: "حضور و غیاب",
        reports: "گزارش‌ها"
      };

      document.getElementById("sectionTitle").textContent =
        titles[name] || "داشبورد";
    });
  });

  document.getElementById("logoutButton")
    .addEventListener("click", async () => {
      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("خطا در خروج از حساب");
        return;
      }

      window.location.replace("index.html");
    });
}

async function loadDashboard() {
  const { count, error } = await supabase
    .from("classes")
    .select("*", { count: "exact", head: true });

  if (!error) {
    document.getElementById("classCount").textContent =
      count ?? 0;
  }
}

initializeAdmin();
