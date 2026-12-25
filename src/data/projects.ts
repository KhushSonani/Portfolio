function project(details: {
  name: string
  repoUrl: string
  summary: string
  highlights: string[]
  stack: string[]
  demoUrl?: string
  screenshot?: string
}) {
  const { demoUrl = details.repoUrl, screenshot = '', ...rest } = details
  return { ...rest, demoUrl, screenshot }
}

export const projects = [
  project({
    name: 'RideSync',
    repoUrl: 'https://github.com/KhushSonani/RideSync',
    screenshot: '',
    summary: 'Riders and drivers share a live map, from the first request to the final drop-off.',
    highlights: [
      'Socket.IO tracks each ride through acceptance, arrival, OTP verification and completion.',
      'Drivers within 5 km get push alerts. Only one can accept, and a cancellation restarts dispatch.',
      'Rotating JWT refresh tokens protect rider and driver sessions.',
      'The app reconnects and restores the ride when it returns to the foreground.',
    ],
    stack: [
      'React Native',
      'Expo',
      'Expo Router',
      'NativeWind',
      'Node.js',
      'Express',
      'MongoDB',
      'Mongoose',
      'Socket.IO',
      'JWT',
      'Google Maps',
      'Places',
      'Geocoding',
      'Cloudinary',
      'Expo Push',
    ],
  }),
  project({
    name: 'YouTube-RAG-Assistant',
    repoUrl: 'https://github.com/KhushSonani/youtube-rag-assistant',
    screenshot: '',
    summary:
      'Ask a question while watching a video. Each answer uses only the transcript and links back to the exact moments that support it.',
    highlights: [
      'Transcript ingestion uses translation fallback, two cache layers and exponential backoff.',
      'Overlapping 500-character chunks go into a separate FAISS index for each video.',
      'Multi-query retrieval and maximal marginal relevance (MMR) select distinct passages.',
      'Server-sent events stream the answer with clickable timestamp citations.',
    ],
    stack: [
      'Python',
      'FastAPI',
      'LangChain',
      'FAISS',
      'HuggingFace MiniLM',
      'Groq',
      'Llama-3.3-70B',
      'Chrome extension',
    ],
  }),
]
