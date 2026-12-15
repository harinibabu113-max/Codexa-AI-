import sys
import os
from pathlib import Path

import chromadb
from google import genai
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
EXTRACTED_DIR = DATA_DIR / "extracted"
CHROMA_DIR = DATA_DIR / "chroma"

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))

collection = chroma_client.get_or_create_collection(
    name="codexa_documents"
)


def chunk_text(text, chunk_size=1000, overlap=200):
    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        start += chunk_size - overlap

    return chunks


def create_embedding(text):
    response = client.models.embed_content(
        model="gemini-embedding-001",
        contents=text
    )
    return response.embeddings[0].values


def ingest_document(document_id):
    file_path = EXTRACTED_DIR / f"{document_id}.txt"

    if not file_path.exists():
        raise FileNotFoundError(f"Document not found: {file_path}")

    text = file_path.read_text(encoding="utf-8")
    chunks = chunk_text(text)

    for index, chunk in enumerate(chunks):
        embedding = create_embedding(chunk)

        collection.upsert(
            ids=[f"{document_id}_{index}"],
            documents=[chunk],
            embeddings=[embedding],
            metadatas=[{
                "document_id": document_id,
                "chunk_index": index
            }]
        )

    return len(chunks)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        document_id = sys.argv[1]

        try:
            count = ingest_document(document_id)
            print(f"Successfully stored {count} chunks in ChromaDB.")
        except Exception as error:
            print(f"Ingestion failed: {error}")
            sys.exit(1)
    else:
        print("Codexa RAG ingestion module ready.")
        print("Provide a document ID to ingest it.")