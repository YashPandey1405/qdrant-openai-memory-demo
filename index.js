import "dotenv/config";
import { Memory } from "mem0ai/oss";
import { OpenAI } from "openai";

// OpenAI client
const client = new OpenAI();

// Memory setup with Qdrant
const mem = new Memory({
  version: "v1.1",
  vectorStore: {
    provider: "qdrant",
    config: {
      collectionName: process.env.COLLECTION_NAME || "memory-llm-practice",
      embeddingModelDims: 1536,
      host: process.env.QDRANT_HOST || "localhost",
      port: Number(process.env.QDRANT_PORT) || 6333,
      apiKey: process.env.QDRANT_API_KEY,
      protocol: process.env.QDRANT_PROTOCOL || "http",
    },
  },
});

async function chat(query = "") {
  // 1️⃣ Search relevant memories
  const relevantMemories = await mem.search(query, { userId: "yash" });
  const memoryString = relevantMemories.results
    .map((m) => m.memory || m.content)
    .join("\n");

  // 2️⃣ Build system prompt
  const systemPrompt = `
    You are a helpful AI assistant. Use the following relevant memories to answer.
    If no relevant memories are found, answer based on your knowledge.

    Relevant Memories:
    ${memoryString}
  `;

  // 3️⃣ Get response from model
  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: query },
    ],
  });

  const answer = response.choices[0].message.content;

  // 4️⃣ Store conversation back into memory
  await mem.add(
    [
      { role: "user", content: query },
      { role: "assistant", content: answer },
    ],
    { userId: "yash" }
  );

  console.log(`Q: ${query}\nA: ${answer}\n`);
}

// Example run
await chat(
  "My Name is Yash Pandey , I Live In Rohini New Delhi, I Am An Full-Stack Developer By Profession."
);
await chat("What's my name?");
await chat("Where do I live?");
await chat("What is My Profession?");
