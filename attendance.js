
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jwebvcsbepfvfrcpotjc.supabase.co";

const SUPABASE_KEY = "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const form = document.getElementById("attendanceForm");
const nameInput = document.getElementById("studentName");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");

const params = new URLSearchParams(window.location.search);
const token = params.get("token");

if (!token) {
  message.textContent = "لینک ثبت حضور معتبر نیست.";
  submitButton.disabled = true;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const studentName = nameInput.value.trim();

  if (!token) return;

  if (studentName.length < 3) {
    message.textContent = "نام و نام خانوادگی را کامل وارد کنید.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "در حال ثبت...";
  message.textContent = "";

  try {
    const { data, error } = await supabase.rpc("submit_attendance", {
      p_token: token,
      p_student_name: studentName
    });

    if (error) throw error;

    if (data === "success") {
      message.textContent = "حضور شما با موفقیت ثبت شد.";
      form.reset();
    } else if (data === "already_registered") {
      message.textContent = "حضور شما قبلاً ثبت شده است.";
    } else if (data === "session_closed_or_invalid") {
      message.textContent = "این لینک معتبر نیست یا مهلت ثبت حضور تمام شده است.";
    } else {
      message.textContent = "لطفاً نام و نام خانوادگی را درست وارد کنید.";
    }

  } catch (error) {
    console.error(error);
    message.textContent = "خطا در ثبت حضور؛ دوباره تلاش کنید.";
  }

  submitButton.disabled = false;
  submitButton.textContent = "ثبت حضور";
});
