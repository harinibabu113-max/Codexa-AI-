
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from rag.retrieve import retrieve_chunks

app = FastAPI(title="Codexa RAG API")


class SearchRequest(BaseModel):
    query: str
    document_id: str | None = None
    top_k: int = 3


@app.get("/health")
def health():
    return {"status": "RAG API is running"}


@app.post("/retrieve")
def retrieve(request: SearchRequest):
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    try:
        results = retrieve_chunks(
            request.query,
            document_id=request.document_id,
            top_k=max(1, min(request.top_k, 10))
        )

        return {"results": results}

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
