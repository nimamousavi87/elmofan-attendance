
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

function getIranianDate() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);

  const get = type => parts.find(p => p.type === type).value;

  const isoDate = `${get("year")}-${get("month")}-${get("day")}`;

  const persianDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);

  return { isoDate, persianDate };
}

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
  setupSessionForm();
  setupCopyButton();

  const date = getIranianDate();
  document.getElementById("sessionDate").value = date.persianDate;

  await loadTeacherClasses();
  await loadTeacherStats();
  await loadTeacherSessions();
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
      const button = document.getElementById("teacherLogout");
      button.disabled = true;

      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("خطا در خروج: " + error.message);
        button.disabled = false;
        return;
      }

      window.location.replace("index.html");
    });
}

// دریافت تمام کلاس‌های هنرستان برای همه معلمان
async function loadTeacherClasses() {
  const select = document.getElementById("classSelect");
  const countElement = document.getElementById("myClassCount");

  select.innerHTML = '<option value="">در حال دریافت کلاس‌ها...</option>';

  const { data, error } = await supabase
    .from("classes")
    .select("id, class_name, grade, field")
    .order("grade")
    .order("field");

  select.innerHTML = '<option value="">انتخاب کلاس</option>';

  if (error) {
    select.innerHTML = '<option value="">خطا در دریافت کلاس‌ها</option>';
    countElement.textContent = "0";
    console.error("خطای دریافت کلاس‌ها:", error);
    return;
  }

  if (!data || data.length === 0) {
    select.innerHTML = '<option value="">کلاسی ثبت نشده است</option>';
    countElement.textContent = "0";
    return;
  }

  data.forEach(item => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.class_name;
    select.appendChild(option);
  });

  countElement.textContent = data.length;
}

function setupSessionForm() {
  const form = document.getElementById("sessionForm");

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = document.getElementById("createSessionButton");
    const message = document.getElementById("sessionMessage");
    const classId = document.getElementById("classSelect").value;
    const title = document.getElementById("sessionTitle").value.trim();

    if (!classId || !title) {
      message.textContent = "لطفاً کلاس و عنوان جلسه را وارد کنید.";
      return;
    }

    button.disabled = true;
    button.textContent = "در حال ساخت جلسه...";
    message.textContent = "";

    try {
      const date = getIranianDate();

      const { data, error } = await supabase
        .from("attendance_sessions")
        .insert({
          class_id: classId,
          teacher_id: currentUser.id,
          session_date: date.isoDate,
          persian_date: date.persianDate,
          title: title,
          is_open: true
        })
        .select("id, public_token, title, persian_date")
        .single();

      if (error) throw error;

      if (!data.public_token) {
        throw new Error("شناسه اختصاصی جلسه ساخته نشد.");
      }

      const link = new URL(
        `attendance.html?token=${encodeURIComponent(data.public_token)}`,
        window.location.href
      ).href;

      document.getElementById("generatedLink").value = link;
      document.getElementById("generatedLinkBox").hidden = false;

      message.textContent = "جلسه با موفقیت ساخته شد.";
      form.reset();

      document.getElementById("sessionDate").value =
        getIranianDate().persianDate;

      await loadTeacherStats();
      await loadTeacherSessions();

    } catch (error) {
      console.error(error);
      message.textContent = "خطا در ساخت جلسه: " + error.message;
    } finally {
      button.disabled = false;
      button.textContent = "ساخت لینک حضور و غیاب";
    }
  });
}

function setupCopyButton() {
  document.getElementById("copyLinkButton")
    .addEventListener("click", async () => {
      const link = document.getElementById("generatedLink").value;

      try {
        await navigator.clipboard.writeText(link);
        alert("لینک کپی شد.");
      } catch {
        document.getElementById("generatedLink").select();
        alert("لینک را به صورت دستی کپی کنید.");
      }
    });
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

  const date = getIranianDate();

  const { count: todayCount, error: todayError } = await supabase
    .from("attendance_sessions")
    .select("*", { count: "exact", head: true })
    .eq("teacher_id", currentUser.id)
    .eq("session_date", date.isoDate);

  if (!todayError) {
    document.getElementById("myTodaySessions").textContent =
      todayCount ?? 0;
  }
}

async function loadTeacherSessions() {
  const container = document.getElementById("sessionsList");
  const history = document.getElementById("historyList");

  const { data, error } = await supabase
    .from("attendance_sessions")
    .select(`
      id,
      title,
      persian_date,
      is_open,
      classes (
        class_name
      )
    `)
    .eq("teacher_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "خطا در دریافت جلسات.";
    history.textContent = "خطا در دریافت سوابق.";
    console.error(error);
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "هنوز جلسه‌ای ایجاد نکرده‌اید.";
    history.textContent = "سابقه‌ای وجود ندارد.";
    return;
  }

  const renderSessions = data.map(session => {
    const item = document.createElement("div");
    item.className = "content-card";

    const title = document.createElement("strong");
    title.textContent = session.title;

    const className = document.createElement("p");
    className.textContent =
      session.classes?.class_name || "کلاس نامشخص";

    const date = document.createElement("p");
    date.textContent = session.persian_date || "";

    const status = document.createElement("p");
    status.textContent = session.is_open ? "باز" : "بسته";

    item.append(title, className, date, status);
    return item;
  });

  container.replaceChildren(...renderSessions);
  history.replaceChildren(...renderSessions.map(item => item.cloneNode(true)));
}

initializeTeacher();
