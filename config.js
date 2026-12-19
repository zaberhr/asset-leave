// Public settings. These two Supabase values are safe to publish (database security is enforced by RLS rules).
// NEVER put the secret / service_role key in this file.
const CFG = {
  url: "https://tplhvfvevzjitnszrcof.supabase.co",
  key: "sb_publishable_MQUwA4Wci6ubRIZ4auH9hw_5A0MiBwr",
  domain: "assetleave.app",     // employees log in with ID; the app turns it into ID@assetleave.app behind the scenes
  salt: "#AsL26!"               // added to the 4-digit PIN to meet Supabase's 6-character minimum. Do not change after users register.
};
