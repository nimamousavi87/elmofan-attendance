

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jwebvcsbepfvfrcpotjc.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "کلید sb_publishable خودت را اینجا قرار بده";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("Elm o Fan Attendance: Supabase initialized");
