
import os
from pathlib import Path

import chromadb
from google import genai
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
CHROMA_DIR = BASE_DIR / "data" / "chroma"

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
collection = chroma_client.get_or_create_collection(
    name="codexa_documents"
)


def retrieve_chunks(query, document_id=None, top_k=3):
    response = client.models.embed_content(
        model="gemini-embedding-001",
        contents=query
    )

    query_embedding = response.embeddings[0].values

    where = {"document_id": document_id} if document_id else None

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, max(collection.count(), 1)),
        where=where,
        include=["documents", "metadatas", "distances"]
    )

    retrieved = []

    for document, metadata, distance in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0]
    ):
        retrieved.append({
            "text": document,
            "metadata": metadata,
            "distance": distance
        })

    return retrieved


if __name__ == "__main__":
    question = input("Enter your search query: ")
    results = retrieve_chunks(question)

    for index, result in enumerate(results, start=1):
        print(f"\n--- Result {index} ---")
        print(result["text"])
        print("Distance:", result["distance"])
