const express = require("express");
const cors = require("cors");
const Sentiment = require("sentiment");

const app = express();
const sentiment = new Sentiment();

app.use(cors());
app.use(express.json());

app.post("/chat", (req, res) => {
  const userMessage = req.body.message.toLowerCase();

  const result = sentiment.analyze(userMessage);
  const score = result.score;

  let reply = "I'm here for you. Tell me more ❤️";

  // ========= CRISIS DETECTION =========
const crisisKeywords = [
  "suicide",
  "kill myself",
  "end my life",
  "i want to die",
  "self harm",
  "cut myself",
  "hurting myself",
  "can't live anymore",
  "life is not worth it"
];

if (matches(crisisKeywords)) {
  reply =
    "I'm really glad you told me what you're feeling. You matter, and your life is important ❤️\n\n" +
    "I can't replace real human help, but I strongly encourage you to talk to someone right now:\n\n" +
    "• If you are in immediate danger, contact your local emergency number.\n" +
    "• If possible, reach out to a trusted friend, family member, teacher, or counselor.\n\n" +
    "You’re not alone, and you deserve support. If you're comfortable, tell me what’s making you feel this way.";
  
  return res.json({
    reply,
    crisis: true
  });
}


  // ========== Emotion Keyword Libraries ==========
  const griefKeywords = [
    "died","passed away","funeral","lost someone","loss","death","gone"
  ];

  const lonelinessKeywords = [
    "alone","no one","nobody","lonely","isolated","by myself"
  ];

  const stressKeywords = [
    "stress","stressed","overwhelmed","pressure","panic","panic attack",
    "anxiety","anxious","too much"
  ];

  const sadnessKeywords = [
    "sad","cry","crying","hurt","depressed","empty","pain"
  ];

  const happyKeywords = [
    "happy","excited","good news","great","proud","feeling good"
  ];

  function matches(list) {
    return list.some(word => userMessage.includes(word));
  }

  // ========== Emotion Logic ==========
  if (matches(griefKeywords)) {
    reply = "I’m really sorry you’re going through this 💛 Losing someone important is incredibly painful. If you’d like, you can share more about what happened — I’m here to listen.";
  }

  else if (matches(lonelinessKeywords)) {
    reply = "Feeling alone can hurt deeply 🤍 Even if it doesn’t feel like it, you matter. What do you wish you had more of right now — support, friends, understanding?";
  }

  else if (matches(stressKeywords)) {
    reply = "It sounds like things feel overwhelming 🌿 Let’s take a breath together. What’s causing the most stress right now?";
  }

  else if (matches(sadnessKeywords)) {
    reply = "Thank you for trusting me with that. It’s okay to feel this way 🤍 What do you think might help you even a little right now?";
  }

  else if (matches(happyKeywords)) {
    reply = "That’s wonderful to hear! 😊 I’m really happy for you. What made you feel this way?";
  }

  // ========== Sentiment Backup (if no emotion detected) ==========
  else {
    if (score <= -3)
      reply = "I can sense you're going through something really heavy 💛 You don’t have to face it alone. Want to talk more about it?";
    else if (score < 0)
      reply = "That sounds tough. I’m here with you — want to share a bit more?";
    else if (score === 0)
      reply = "Thank you for sharing. How are you feeling about it?";
    else if (score > 2)
      reply = "That sounds really positive 😊 Tell me more!";
    else
      reply = "I’m listening. What else is on your mind?";
  }

  res.json({
    reply,
    sentimentScore: score
  });
});



app.listen(3000, () => console.log("Server running on port 3000"));
