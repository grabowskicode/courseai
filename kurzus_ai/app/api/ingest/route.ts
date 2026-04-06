import { NextResponse } from "next/server";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { ChromaClient } from "chromadb";

export async function POST(req: Request) {
  try {
    const { text, fileName } = await req.json();

    if (!text || !fileName) {
      return NextResponse.json({ error: "Hiányzó adatok" }, { status: 400 });
    }

    // 1. Szeletelés
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
    const chunks = await splitter.splitText(text);

    // 2. Kapcsolódás (Fixen a 127.0.0.1-re, hogy elkerüljük a localhost zavarait)
    const client = new ChromaClient({
      host: "0.0.0.0",
      port: 8000,
    });

    // 3. GYÓGYÍR: Létrehozunk egy "üres" embedding funkciót, hogy az SDK ne panaszkodjon
    const dummyIndexer = {
      generate: async (texts: string[]) => [], // Nem csinál semmit, a Python szerver fogja generálni
    };

    const collection = await client.getOrCreateCollection({
      name: "kurzus_adatbazis",
      embeddingFunction: dummyIndexer as any,
    });

    // 4. Adatok mentése
    const timestamp = Date.now();
    await collection.add({
      ids: chunks.map(
        (_, i) => `${fileName.replace(/\s+/g, "_")}_${timestamp}_${i}`,
      ),
      metadatas: chunks.map(() => ({ source: fileName })),
      documents: chunks,
    });

    return NextResponse.json({
      success: true,
      message: `${fileName} sikeresen feldolgozva!`,
      chunks: chunks.length,
    });
  } catch (error: any) {
    console.error("Hiba történt a backendben:", error);
    return NextResponse.json(
      { error: "Hiba a mentés során. Ellenőrizd a konzolt!" },
      { status: 500 },
    );
  }
}
