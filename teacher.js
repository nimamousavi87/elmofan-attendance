
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  "https://jwebvcsbepfvfrcpotjc.supabase.co",
  "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2"
);

const sections = {
  overview: "داشبورد معلم",
  sessions: "جلسات حضور و غیاب",
  history: "سوابق حضور و غیاب"
};

let currentUser = null;

async function initializeTeacher() {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session) {
    window.location.replace("index.html");
    return;
  }

  currentUser = data.session.user;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", currentUser.id)
    .single();

  if (
    profileError ||
    !profile ||
    profile.role !== "teacher" ||
    !profile.is_active
  ) {
    await supabase.auth.signOut();
    window.location.replace("index.html");
    return;
  }

  document.getElementById("teacherName").textContent =
    profile.full_name;

  setupNavigation();
  setupLogout();

  await loadTeacherClasses();
  await loadTeacherStats();
}

function setupNavigation() {
  document.querySelectorAll(".menu-item").forEach(button => {
    button.addEventListener("click", () => {
      showSection(button.dataset.section);
    });
  });

  document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
      showSection(button.dataset.goto);
    });
  });
}

function showSection(name) {
  if (!sections[name]) return;

  document.querySelectorAll(".dashboard-section")
    .forEach(section => section.hidden = true);

  const target = document.getElementById(name + "Section");

  if (target) target.hidden = false;

  document.querySelectorAll(".menu-item")
    .forEach(button => button.classList.remove("active"));

  const activeButton = document.querySelector(
    `.menu-item[data-section="${name}"]`
  );

  if (activeButton) activeButton.classList.add("active");

  document.getElementById("sectionTitle").textContent =
    sections[name];
}

function setupLogout() {
  document.getElementById("teacherLogout")
    .addEventListener("click", async () => {
      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("خطا در خروج: " + error.message);
        return;
      }

      window.location.replace("index.html");
    });
}

async function loadTeacherClasses() {
  const select = document.getElementById("classSelect");

  const { data, error } = await supabase
    .from("teacher_classes")
    .select(`
      class_id,
      classes (
        id,
        class_name,
        grade,
        field
      )
    `)
    .eq("teacher_id", currentUser.id);

  select.innerHTML = '<option value="">انتخاب کلاس</option>';

  if (error) {
    select.innerHTML = '<option value="">خطا در دریافت کلاس‌ها</option>';
    console.error(error);
    return;
  }

  (data || []).forEach(item => {
    if (!item.classes) return;

    const option = document.createElement("option");
    option.value = item.classes.id;
    option.textContent = item.classes.class_name;

    select.appendChild(option);
  });

  document.getElementById("myClassCount").textContent =
    (data || []).filter(item => item.classes).length;
}

async function loadTeacherStats() {
  const { count, error } = await supabase
    .from("attendance_sessions")
    .select("*", { count: "exact", head: true })
    .eq("teacher_id", currentUser.id);

  if (!error) {
    document.getElementById("myTotalSessions").textContent =
      count ?? 0;
  }
}

initializeTeacher();
