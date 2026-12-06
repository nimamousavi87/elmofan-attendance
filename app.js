
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  "https://jwebvcsbepfvfrcpotjc.supabase.co",
  "sb_publishable_THQ_2Ebco73FDsnvd0KNxQ_4pzUDTb2"
);

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const identifier = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "در حال ورود...";
    loginMessage.textContent = "";

    try {
      let email;

      if (identifier.includes("@")) {
        // ورود مدیر با ایمیل
        email = identifier;
      } else {
        // ورود معلم با نام کاربری
        const username = identifier.toLowerCase();

        if (!/^[a-z0-9._-]{4,30}$/.test(username)) {
          throw new Error("نام کاربری معتبر نیست.");
        }

        email = `${username}@accounts.elmofan.example.com`;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw new Error("نام کاربری یا رمز عبور اشتباه است.");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .single();

      if (profileError) throw profileError;

      if (!profile || !profile.is_active) {
        await supabase.auth.signOut();
        throw new Error("حساب کاربری شما غیرفعال است.");
      }

      if (profile.role === "admin") {
        window.location.replace("admin.html");
      } else if (profile.role === "teacher") {
        window.location.replace("teacher.html");
      } else {
        await supabase.auth.signOut();
        throw new Error("نقش کاربری معتبر نیست.");
      }

    } catch (error) {
      loginMessage.textContent = error.message || "ورود ناموفق بود.";
      loginButton.disabled = false;
      loginButton.textContent = "ورود به سامانه";
    }
  });
}
