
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
  setupTeacherForm();
  await loadDashboard();
}

function setupNavigation() {
  document.querySelectorAll(".menu-item").forEach(button => {
    button.addEventListener("click", async () => {
      const name = button.dataset.section;

      if (!sections[name]) return;

      document.querySelectorAll(".dashboard-section").forEach(section => {
        section.hidden = true;
      });

      const target = document.getElementById(name + "Section");
      if (target) target.hidden = false;

      document.querySelectorAll(".menu-item").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      document.getElementById("sectionTitle").textContent =
        sections[name];

      if (name === "teachers") {
        await loadTeacherClasses();
        await loadTeachersList();
      }

      if (name === "classes") {
        await loadClassesList();
      }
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
  const { count: classCount } = await supabase
    .from("classes")
    .select("*", { count: "exact", head: true });

  document.getElementById("classCount").textContent =
    classCount ?? 0;

  const { count: teacherCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "teacher")
    .eq("is_active", true);

  document.getElementById("teacherCount").textContent =
    teacherCount ?? 0;

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Tehran"
  });

  const { count: sessionCount } = await supabase
    .from("attendance_sessions")
    .select("*", { count: "exact", head: true })
    .eq("session_date", today);

  document.getElementById("sessionCount").textContent =
    sessionCount ?? 0;
}

// نمایش فرم ساخت معلم
function setupTeacherForm() {
  const showButton = document.getElementById("showTeacherForm");
  const container = document.getElementById("teacherFormContainer");
  const form = document.getElementById("teacherForm");

  showButton.addEventListener("click", async () => {
    container.hidden = !container.hidden;

    if (!container.hidden) {
      await loadTeacherClasses();
    }
  });

  form.addEventListener("submit", createTeacher);
}

// دریافت کلاس‌ها برای انتخاب
async function loadTeacherClasses() {
  const container = document.getElementById("teacherClasses");

  container.textContent = "در حال دریافت کلاس‌ها...";

  const { data, error } = await supabase
    .from("classes")
    .select("id, class_name")
    .order("class_name");

  if (error) {
    container.textContent = "خطا در دریافت کلاس‌ها";
    console.error(error);
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "هنوز کلاسی ساخته نشده است.";
    return;
  }

  container.replaceChildren();

  data.forEach(item => {
    const label = document.createElement("label");
    label.className = "teacher-class-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "teacherClass";
    checkbox.value = item.id;

    const span = document.createElement("span");
    span.textContent = item.class_name;

    label.append(checkbox, span);
    container.appendChild(label);
  });
}

// ساخت حساب معلم
async function createTeacher(event) {
  event.preventDefault();

  const form = document.getElementById("teacherForm");
  const button = document.getElementById("createTeacherButton");
  const message = document.getElementById("teacherFormMessage");

  const fullName = document.getElementById("teacherName").value.trim();
  const username = document.getElementById("teacherUsername").value.trim().toLowerCase();
  const password = document.getElementById("teacherPassword").value;

  const classIds = Array.from(
    document.querySelectorAll('input[name="teacherClass"]:checked')
  ).map(input => input.value);

  message.textContent = "";

  if (classIds.length === 0) {
    message.textContent = "حداقل یک کلاس انتخاب کنید.";
    return;
  }

  if (!/^[a-z0-9._-]{4,30}$/.test(username)) {
    message.textContent =
      "نام کاربری باید ۴ تا ۳۰ کاراکتر انگلیسی، عدد یا نقطه باشد.";
    return;
  }

  if (password.length < 8) {
    message.textContent = "رمز عبور باید حداقل ۸ کاراکتر باشد.";
    return;
  }

  button.disabled = true;
  button.textContent = "در حال ساخت حساب...";

  try {
    const { data, error } = await supabase.functions.invoke(
      "create-teacher",
      {
        body: {
          full_name: fullName,
          username,
          password,
          class_ids: classIds
        }
      }
    );

    if (error) {
      throw error;
    }

    if (!data || !data.success) {
      throw new Error(data?.error || "ساخت حساب ناموفق بود.");
    }

    message.textContent =
      "حساب معلم با موفقیت ساخته شد. نام کاربری: " + data.username;

    form.reset();

    await loadTeachersList();
    await loadDashboard();

  } catch (error) {
    console.error(error);

    let errorMessage = error.message || "خطا در ساخت حساب.";

    try {
      if (error.context) {
        const response = await error.context.json();
        if (response.error) errorMessage = response.error;
      }
    } catch {}

    message.textContent = errorMessage;

  } finally {
    button.disabled = false;
    button.textContent = "ساخت حساب معلم";
  }
}

// نمایش فهرست معلمان
async function loadTeachersList() {
  const container = document.getElementById("teachersList");

  container.textContent = "در حال دریافت معلمان...";

  const { data: teachers, error } = await supabase
    .from("profiles")
    .select("id, full_name, username, is_active")
    .eq("role", "teacher")
    .order("full_name");

  if (error) {
    container.textContent = "خطا در دریافت فهرست معلمان";
    console.error(error);
    return;
  }

  if (!teachers || teachers.length === 0) {
    container.textContent = "هنوز معلمی ثبت نشده است.";
    return;
  }

  const { data: assignments, error: assignmentError } = await supabase
    .from("teacher_classes")
    .select("teacher_id, class_id");

  if (assignmentError) {
    container.textContent = "خطا در دریافت کلاس‌های معلمان";
    console.error(assignmentError);
    return;
  }

  const { data: classes } = await supabase
    .from("classes")
    .select("id, class_name");

  const classNames = new Map(
    (classes || []).map(item => [item.id, item.class_name])
  );

  container.replaceChildren();

  teachers.forEach(teacher => {
    const card = document.createElement("div");
    card.className = "teacher-card";

    const name = document.createElement("h4");
    name.textContent = teacher.full_name;

    const username = document.createElement("p");
    username.textContent = "نام کاربری: " + (teacher.username || "ثبت نشده");

    const teacherClassNames = (assignments || [])
      .filter(item => item.teacher_id === teacher.id)
      .map(item => classNames.get(item.class_id))
      .filter(Boolean);

    const classText = document.createElement("p");
    classText.textContent =
      "کلاس‌ها: " + (teacherClassNames.join("، ") || "بدون کلاس");

    const status = document.createElement("p");
    status.textContent = teacher.is_active ? "وضعیت: فعال" : "وضعیت: غیرفعال";

    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.textContent = teacher.is_active
      ? "غیرفعال کردن حساب"
      : "فعال کردن حساب";

    toggleButton.addEventListener("click", async () => {
      await toggleTeacherStatus(teacher.id, !teacher.is_active);
    });

    card.append(name, username, classText, status, toggleButton);
    container.appendChild(card);
  });
}

// فعال یا غیرفعال کردن حساب معلم
async function toggleTeacherStatus(teacherId, active) {
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: active })
    .eq("id", teacherId)
    .eq("role", "teacher");

  if (error) {
    alert("تغییر وضعیت انجام نشد: " + error.message);
    return;
  }

  await loadTeachersList();
  await loadDashboard();
}

// نمایش کلاس‌ها
async function loadClassesList() {
  const container = document.getElementById("classesList");

  const { data, error } = await supabase
    .from("classes")
    .select("id, class_name")
    .order("class_name");

  if (error) {
    container.textContent = "خطا در دریافت کلاس‌ها";
    return;
  }

  container.replaceChildren();

  (data || []).forEach(item => {
    const p = document.createElement("p");
    p.textContent = item.class_name;
    container.appendChild(p);
  });
}

initializeAdmin();
