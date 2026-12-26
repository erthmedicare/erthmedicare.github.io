// Empty = trial mode: nothing is sent or saved, and no password box is shown.
// Filled = real accounts. Both values are public by design (the publishable key only, never the secret / service_role key).
window.ERTH_CONFIG={
  url:'',            // https://PROJECT.supabase.co
  key:'',            // sb_publishable_...
  turnstile:'',      // Cloudflare Turnstile site key (stops robots signing up)
  region:'',         // where the data is kept, shown in the privacy text, e.g. ألمانيا
  privacyVersion:'draft-1',
  ackVersion:'ack-draft-1'
};
