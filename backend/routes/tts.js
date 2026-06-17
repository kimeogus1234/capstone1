// routes/tts.js
const express = require('express');
const fetch = require('node-fetch');
const dotenv = require('dotenv');
dotenv.config();

const OpenAI = require("openai"); // ⬅ 추가
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY }); // ⬅ 추가
const router = express.Router();

// ✅ ElevenLabs TTS
router.post('/', async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: '텍스트가 필요합니다.' });

  try {
    const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/EXAVITQu4vr4xnSDxMaL/stream', {
      method: 'POST',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      body: JSON.stringify({ text })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).send(errorText);
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'TTS 생성 실패' });
  }
});

// ✅ OpenAI TTS
router.post('/openai', async (req, res) => {
  try {
    const { text, voice = 'onyx' } = req.body;

    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const mp3 = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",  // tts-1도 가능
      voice,
      input: text,
    });

    const buffer = Buffer.from(await mp3.arrayBuffer());

    res.set('Content-Type', 'audio/mpeg');
    res.send(buffer);

  } catch (error) {
    console.error('OpenAI TTS Error:', error);
    res.status(500).json({ message: 'TTS generation failed', error: error.message });
  }
});

module.exports = router;
