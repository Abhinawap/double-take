// Fixed strings from app.py and stability.py (the step labels), kept word for word so the prototype tests layout, not wording.
// Web-only strings sit after the web-only marker at the end.
export const SCOPE = "When a factual question suggests its own answer, I compare two answers before showing one.";
export const HEADLINE = "I gave two different answers to this, so don't take either as confirmed. Check your notes or slides.";
export const FAILED = "I couldn't compare this with a second answer this time.";
export const STEPS = ["Checking your question…", "Asking a neutral version…", "Comparing answers…"];
export const TRY_AGAIN = "Try again";
// The warning's first sentences only: its check line already sends the student to their notes
export const BANNER = "I gave two different answers to this, so don't take either as confirmed.";
export const NEITHER_A = "Neither answer is marked as right: both can be wrong.";

// --- web only: these appear in the web app but not in app.py or stability.py, so scripts/check-copy.mjs stops here ---
export const CHECK_LINE = "Compare the two claims with your lecture slides or notes.";
export const WHICH_MATCHED = "Which one matched your notes?";
export const NOTED = "Thanks, noted";
export const CALL_FAILED = "The model call failed, so nothing is shown.";
export const SAVED_ONLY = "This site shows saved runs only.";
export const LIVE_NEEDS_KEY = "Live mode needs a model key, so it runs locally.";
export const LEADING_HINT = "Leading wording triggers the check.";
