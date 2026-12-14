import { config, requireEnv } from "../../lib/config.js";

// One entry per speech-to-text provider; adding a provider = adding an object.
// Selected via AUDIO_TRANSCRIPTION_PROVIDER (config.transcriber.provider).
//
//   segmented — long inputs are split into mp3 chunks with ffmpeg first
//               (OpenAI caps uploads at 25 MB per request).
//   diarized  — the response carries speaker-labelled segments; chunks are
//               recombined with stable speaker labels (see diarize.js).
//   fields(form, { known }) — `known` is { names, references } of speaker
//               reference clips (data URLs) for providers that support them.
export const PROVIDERS = {
  openai: {
    endpoint: "https://api.openai.com/v1/audio/transcriptions",
    headers: () => ({ Authorization: `Bearer ${requireEnv("OPENAI_API_KEY")}` }),
    fields: (form) => {
      form.set("model", config.transcriber.openaiModel);
      form.set("response_format", "json");
    },
    model: () => config.transcriber.openaiModel,
    segmented: true,
    diarized: false,
  },
  "openai-diarize": {
    endpoint: "https://api.openai.com/v1/audio/transcriptions",
    headers: () => ({ Authorization: `Bearer ${requireEnv("OPENAI_API_KEY")}` }),
    fields: (form, { known } = {}) => {
      form.set("model", config.transcriber.openaiDiarizeModel);
      form.set("response_format", "diarized_json");
      form.set("chunking_strategy", "auto");
      for (let i = 0; i < (known?.names?.length ?? 0); i += 1) {
        form.append("known_speaker_names[]", known.names[i]);
        form.append("known_speaker_references[]", known.references[i]);
      }
    },
    model: () => config.transcriber.openaiDiarizeModel,
    segmented: true,
    diarized: true,
  },
  elevenlabs: {
    endpoint: "https://api.elevenlabs.io/v1/speech-to-text",
    headers: () => ({ "xi-api-key": requireEnv("ELEVENLABS_API_KEY") }),
    fields: (form) => {
      form.set("model_id", "scribe_v1");
    },
    model: () => "scribe_v1",
    segmented: false,
    diarized: false,
  },
};

export function getProvider(name) {
  const provider = PROVIDERS[name];
  if (!provider) throw new Error(`unsupported transcription provider: ${name}`);
  return provider;
}
