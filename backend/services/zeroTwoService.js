const crypto = require("crypto");
const mongoose = require("mongoose");
const Company = require("../models/Company");
const InterviewExperience = require("../models/InterviewExperience");

const COLLECTION = "zero_two_chunks";
const TEXT_INDEX = "zero_two_text";
const DEFAULT_VECTOR_INDEX = "zero_two_vector_index";
const MAX_QUESTION_LENGTH = 800;

function getApiKey() {
  return process.env.AI_API_KEY || process.env.GOOGLE_API_KEY;
}

function getConfig() {
  if (process.env.AI_PROVIDER !== "gemini") {
    throw new Error("Zero Two currently requires AI_PROVIDER=gemini.");
  }
  if (!getApiKey()) {
    throw new Error("AI_API_KEY must be configured for Zero Two.");
  }
  return {
    chatModel: process.env.AI_MODEL || "gemini-3.5-flash-lite",
    embeddingModel: process.env.AI_EMBEDDING_MODEL || "gemini-embedding-001",
    vectorIndex: process.env.AI_VECTOR_INDEX || DEFAULT_VECTOR_INDEX,
  };
}

function sourceHash(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function driveText(drive) {
  const criteria = drive.criteria || {};
  return [
    `Campus drive: ${drive.name}`,
    `Role: ${drive.role}`,
    `Package: ${drive.package}`,
    `Deadline: ${new Date(drive.deadline).toLocaleDateString("en-IN")}`,
    "Eligibility criteria:",
    `10th percentage: ${criteria.minTenthPercentage ?? 0}%`,
    `12th percentage: ${criteria.minTwelfthPercentage ?? 0}%`,
    `UG CGPA: ${criteria.minUgCgpa ?? 0}`,
    `PG CGPA: ${criteria.minPgCgpa ?? 0}`,
    `Maximum active backlogs: ${criteria.maxBacklogs ?? 0}`,
    `Description: ${drive.description}`,
  ].join("\n");
}

async function publicKnowledge() {
  const [drives, experiences] = await Promise.all([
    Company.find({}).sort({ deadline: 1 }).lean(),
    InterviewExperience.find({}).select("name content createdAt").sort({ createdAt: -1 }).lean(),
  ]);

  return [
    ...drives.map((drive) => ({
      sourceId: String(drive._id),
      sourceType: "drive",
      sourceTitle: `${drive.name} — ${drive.role}`,
      sourceUrl: "/drives",
      content: driveText(drive),
    })),
    ...experiences.map((experience) => ({
      sourceId: String(experience._id),
      sourceType: "experience",
      sourceTitle: `${experience.name}'s interview experience`,
      sourceUrl: `/experiences/${experience._id}`,
      content: `Interview experience by ${experience.name}:\n${experience.content}`,
    })),
  ];
}

async function loadLangChain() {
  const [googleGenAi, textSplitters, prompts] = await Promise.all([
    import("@langchain/google-genai"),
    import("@langchain/textsplitters"),
    import("@langchain/core/prompts"),
  ]);
  return {
    ChatGoogleGenerativeAI: googleGenAi.ChatGoogleGenerativeAI,
    GoogleGenerativeAIEmbeddings: googleGenAi.GoogleGenerativeAIEmbeddings,
    RecursiveCharacterTextSplitter: textSplitters.RecursiveCharacterTextSplitter,
    ChatPromptTemplate: prompts.ChatPromptTemplate,
  };
}

async function ensureTextIndex(collection) {
  await collection.createIndex({ content: "text" }, { name: TEXT_INDEX });
}

async function syncKnowledge(collection, Embeddings, RecursiveCharacterTextSplitter, config) {
  const sources = await publicKnowledge();
  const embeddings = new Embeddings({
    apiKey: getApiKey(),
    modelName: config.embeddingModel,
  });
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 700, chunkOverlap: 100 });

  for (const source of sources) {
    const hash = sourceHash(source.content);
    const current = await collection.findOne({ sourceId: source.sourceId, sourceHash: hash });
    if (current) continue;

    await collection.deleteMany({ sourceId: source.sourceId });
    const documents = await splitter.createDocuments([source.content]);
    const values = documents.map((document) => document.pageContent);
    const vectors = await embeddings.embedDocuments(values);

    if (vectors.length !== values.length) {
      throw new Error("Zero Two could not create embeddings for the knowledge base.");
    }

    await collection.insertMany(
      values.map((content, index) => ({
        sourceId: source.sourceId,
        sourceType: source.sourceType,
        sourceTitle: source.sourceTitle,
        sourceUrl: source.sourceUrl,
        sourceHash: hash,
        chunk: index,
        content,
        embedding: vectors[index],
        updatedAt: new Date(),
      })),
    );
  }

  for (const type of ["drive", "experience"]) {
    const ids = sources.filter((source) => source.sourceType === type).map((source) => source.sourceId);
    if (ids.length) {
      await collection.deleteMany({ sourceType: type, sourceId: { $nin: ids } });
    } else {
      await collection.deleteMany({ sourceType: type });
    }
  }
}

function mergeWithRrf(vectorResults, textResults) {
  const merged = new Map();
  const append = (items) => {
    items.forEach((item, index) => {
      const key = String(item._id);
      const record = merged.get(key) || { ...item, score: 0 };
      record.score += 1 / (60 + index + 1);
      merged.set(key, record);
    });
  };
  append(vectorResults);
  append(textResults);
  return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

async function lexicalSearch(collection, question) {
  try {
    return await collection
      .find(
        { $text: { $search: question } },
        { projection: { score: { $meta: "textScore" }, content: 1, sourceTitle: 1, sourceUrl: 1, sourceType: 1 } },
      )
      .sort({ score: { $meta: "textScore" } })
      .limit(8)
      .toArray();
  } catch (_) {
    const keywords = question.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    const candidates = await collection.find({}, { projection: { content: 1, sourceTitle: 1, sourceUrl: 1, sourceType: 1 } }).limit(100).toArray();
    return candidates
      .map((candidate) => ({
        ...candidate,
        score: keywords.filter((word) => candidate.content.toLowerCase().includes(word)).length,
      }))
      .filter((candidate) => candidate.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }
}

async function vectorSearch(collection, embeddings, question, indexName) {
  try {
    const vector = await embeddings.embedQuery(question);
    return await collection
      .aggregate([
        {
          $vectorSearch: {
            index: indexName,
            path: "embedding",
            queryVector: vector,
            numCandidates: 80,
            limit: 8,
          },
        },
        { $project: { content: 1, sourceTitle: 1, sourceUrl: 1, sourceType: 1 } },
      ])
      .toArray();
  } catch (_) {
    return [];
  }
}

function formatHistory(history) {
  if (!Array.isArray(history)) return "No earlier messages.";
  return history
    .slice(-6)
    .map((item) => `${item.role === "assistant" ? "Zero Two" : "User"}: ${String(item.content || "").slice(0, 500)}`)
    .join("\n");
}

function responseText(message) {
  if (typeof message.content === "string") return message.content;
  if (Array.isArray(message.content)) return message.content.map((part) => part.text || "").join("").trim();
  return "I could not prepare an answer right now.";
}

async function askZeroTwo(question, history = []) {
  const cleanQuestion = String(question || "").trim();
  if (!cleanQuestion || cleanQuestion.length > MAX_QUESTION_LENGTH) {
    throw new Error(`Please ask a question between 1 and ${MAX_QUESTION_LENGTH} characters.`);
  }
  if (!mongoose.connection?.db) throw new Error("Database connection is not ready.");

  const config = getConfig();
  const { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings, RecursiveCharacterTextSplitter, ChatPromptTemplate } = await loadLangChain();
  const collection = mongoose.connection.db.collection(COLLECTION);
  await ensureTextIndex(collection);
  await syncKnowledge(collection, GoogleGenerativeAIEmbeddings, RecursiveCharacterTextSplitter, config);

  const embeddings = new GoogleGenerativeAIEmbeddings({ apiKey: getApiKey(), modelName: config.embeddingModel });
  const [vectorResults, textResults] = await Promise.all([
    vectorSearch(collection, embeddings, cleanQuestion, config.vectorIndex),
    lexicalSearch(collection, cleanQuestion),
  ]);
  const results = mergeWithRrf(vectorResults, textResults);
  const context = results.length
    ? results.map((result, index) => `[${index + 1}] ${result.sourceTitle}\n${result.content}`).join("\n\n")
    : "No matching CampusFlow records were found.";

  const model = new ChatGoogleGenerativeAI({
    apiKey: getApiKey(),
    model: config.chatModel,
    temperature: 0.2,
    maxOutputTokens: 600,
  });
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", "You are Zero Two, CampusFlow's helpful placement assistant. Answer only from the supplied context about public campus drives and public interview experiences. Do not invent deadlines, eligibility, companies, or results. Never reveal student applications, roll numbers, resumes, emails, or coordinator-only shortlist data. If the context does not answer the question, say so and suggest checking Campus Drives or Interview Stories. Keep answers clear and concise."],
    ["human", "Conversation so far:\n{history}\n\nQuestion: {question}\n\nRetrieved CampusFlow context:\n{context}"],
  ]);
  const answer = await prompt.pipe(model).invoke({
    question: cleanQuestion,
    history: formatHistory(history),
    context,
  });

  const sources = [...new Map(results.map((result) => [result.sourceUrl, { title: result.sourceTitle, url: result.sourceUrl, type: result.sourceType }])).values()];
  return { answer: responseText(answer), sources };
}

module.exports = { askZeroTwo };
