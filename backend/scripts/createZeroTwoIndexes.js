const mongoose = require("mongoose");
require("dotenv").config();

async function main() {
  if (!process.env.DB_URL) throw new Error("DB_URL must be configured.");
  await mongoose.connect(process.env.DB_URL);
  const collection = mongoose.connection.db.collection("zero_two_chunks");
  const vectorIndex = process.env.AI_VECTOR_INDEX || "zero_two_vector_index";
  const dimensions = Number(process.env.AI_EMBEDDING_DIMENSIONS || 3072);

  await collection.createIndex({ content: "text" }, { name: "zero_two_text" });
  const indexes = await collection.listSearchIndexes(vectorIndex).toArray();
  if (!indexes.length) {
    await collection.createSearchIndex({
      name: vectorIndex,
      type: "vectorSearch",
      definition: {
        fields: [{ type: "vector", path: "embedding", numDimensions: dimensions, similarity: "cosine" }],
      },
    });
    console.log(`Created Atlas Vector Search index: ${vectorIndex}`);
  } else {
    console.log(`Atlas Vector Search index already exists: ${vectorIndex}`);
  }
  console.log("Created MongoDB text index: zero_two_text");
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(`Index setup failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
