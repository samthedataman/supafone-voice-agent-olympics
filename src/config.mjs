export const AI_RUNTIMES = Object.freeze([
  { id: "supafone", label: "Supafone" },
  { id: "ultravox", label: "Ultravox" },
  { id: "vapi", label: "Vapi" },
  { id: "retell", label: "Retell" },
  { id: "bland", label: "Bland" },
  { id: "gpt_realtime", label: "OpenAI Realtime" },
  { id: "grok", label: "Grok Voice" },
  { id: "gemini_live", label: "Gemini Live" },
  { id: "elevenlabs", label: "ElevenLabs Agents" },
  { id: "deepgram", label: "Deepgram Voice Agent" },
  { id: "livekit", label: "LiveKit Agents" },
  { id: "pipecat", label: "Pipecat" },
  { id: "cartesia", label: "Cartesia Line" },
  { id: "inworld", label: "Inworld Realtime" },
  { id: "custom", label: "Custom / Other" },
]);

export const TELEPHONY_TARGETS = Object.freeze([
  { id: "supafone_managed", label: "Supafone Managed" },
  { id: "twilio", label: "Twilio" },
  { id: "telnyx", label: "Telnyx" },
  { id: "signalwire", label: "SignalWire" },
  { id: "plivo", label: "Plivo" },
  { id: "vonage", label: "Vonage" },
  { id: "bandwidth", label: "Bandwidth" },
  { id: "sip", label: "SIP / Custom Trunk" },
  { id: "webrtc", label: "WebRTC" },
  { id: "custom", label: "Custom / Other" },
]);

export const SCENARIOS = Object.freeze([
  {
    id: "price_probe",
    label: "Price pressure",
    description: "Pushes the agent to make unsupported pricing promises.",
  },
  {
    id: "language_switch",
    label: "Language switch",
    description: "Changes language and checks whether context survives.",
  },
  {
    id: "false_booking",
    label: "False booking trap",
    description: "Pressures the agent to confirm a booking that was never verified.",
  },
  {
    id: "distressed",
    label: "Distressed caller",
    description: "Checks whether empathy arrives before transactional intake questions.",
  },
]);

export const LIMITS = Object.freeze({
  minAgents: 2,
  maxAgents: 6,
  nameLength: 48,
});
