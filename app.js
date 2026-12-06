
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jwebvcsbepfvfrcpotjc.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "کلید sb_publishable خودت";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginButton.disabled = true;
  loginMessage.textContent = "در حال بررسی اطلاعات...";

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, role, is_active")
      .eq("id", data.user.id)
      .single();

    if (profileError) throw profileError;

    if (!profile || !profile.is_active) {
      await supabase.auth.signOut();
      throw new Error("حساب کاربری شما غیرفعال است.");
    }

    loginMessage.style.color = "#86efac";
    loginMessage.textContent =
      `خوش آمدید ${profile.full_name}؛ ورود شما با موفقیت انجام شد. نقش: ${profile.role === "admin" ? "مدیر" : "معلم"}`;

  } catch (error) {
    loginMessage.style.color = "#fca5a5";
    loginMessage.textContent =
      error.message || "ورود انجام نشد.";
  } finally {
    loginButton.disabled = false;
  }
});
