
"""
pipeline.py
------------
Orchestrates the full RAG flow:

  INGEST:  PDF(s) -> load -> split into chunks -> embed -> upsert to Pinecone
  QUERY:   question -> embed -> similarity search in Pinecone -> return top chunks

  ASK:     question -> retrieve top chunks -> generate a grounded answer
           using Groq's hosted LLM API

This file wires together the loader, splitter, embedder, vector store,
and generator modules into one end-to-end pipeline.
"""

from typing import Dict, Optional

from config import config
from loaders.pdf_loader import PDFLoader
from splitters.text_splitter import TextSplitter
from embeddings.sentence_transformer import SentenceTransformerEmbedder
from vectorstores.pinecone_store import PineconeStore
from generators.groq_generator import GroqGenerator


class RAGPipeline:

    def __init__(self):
        config.validate()

        self.embedder = SentenceTransformerEmbedder(
            model_name=config.EMBEDDING_MODEL_NAME
        )

        self.splitter = TextSplitter(
            chunk_size=config.CHUNK_SIZE,
            chunk_overlap=config.CHUNK_OVERLAP
        )

        self.store = PineconeStore(
            api_key=config.PINECONE_API_KEY,
            index_name=config.PINECONE_INDEX_NAME,
            dimension=self.embedder.dimension,
            cloud=config.PINECONE_CLOUD,
            region=config.PINECONE_REGION,
        )

        self.generator = GroqGenerator(
            api_key=config.GROQ_API_KEY,
            model=config.GROQ_MODEL
        )

    def ingest(
        self,
        source: str,
        namespace: Optional[str] = None,
        original_filename: Optional[str] = None,
        document_id: Optional[str] = None
    ) -> int:
        """
        Ingest a PDF file or directory of PDFs into Pinecone.

        Args:
            source: PDF file path or directory path.
            namespace: User-specific Pinecone namespace.
            original_filename: Original uploaded PDF filename.

        Returns:
            Number of chunks upserted.
        """

        print(f"[1/4] Loading PDF(s) from: {source}")

        loader = PDFLoader(
            source,
            original_filename=original_filename,
            document_id=document_id
        )
        documents = loader.load()

        print(f"      -> loaded {len(documents)} page(s) of text")

        print("[2/4] Splitting into chunks...")

        chunks = self.splitter.split_documents(documents)

        print(f"      -> created {len(chunks)} chunk(s)")

        if not chunks:
            return 0

        print("[3/4] Generating embeddings...")

        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.embedder.embed_documents(texts)

        print("[4/4] Upserting to Pinecone...")

        count = self.store.upsert(
            chunks,
            embeddings,
            namespace=namespace
        )

        print(
            f"      -> upserted {count} vector(s) "
            f"into index '{config.PINECONE_INDEX_NAME}'"
        )

        return count

    def query(
        self,
        question: str,
        top_k: int = None,
        namespace: Optional[str] = None,
        source_filter: Optional[str] = None
    ):
        """
        Retrieve the most relevant chunks for a question.

        Args:
            question: Natural language query.
            top_k: Number of chunks to retrieve.
            namespace: User-specific Pinecone namespace.
            source_filter: Optional PDF filename to restrict retrieval.

        Returns:
            List of matching chunks.
        """

        top_k = top_k or config.TOP_K

        query_embedding = self.embedder.embed_query(question)

        matches = self.store.query(
            query_embedding,
            top_k=top_k,
            namespace=namespace,
            source_filter=source_filter
        )

        return matches

    def ask(
        self,
        question: str,
        top_k: int = None,
        namespace: Optional[str] = None,
        source_filter: Optional[str] = None,
        response_language: str = "English"
    ) -> Dict:
        """
        Full RAG flow:
        Retrieve relevant chunks and generate a grounded answer.

        Args:
            question: Natural language question.
            top_k: Number of chunks to retrieve.
            namespace: User-specific Pinecone namespace.
            source_filter: Optional PDF filename to restrict retrieval.

        Returns:
            {
                "answer": str,
                "sources": [...]
            }
        """

        matches = self.query(
            question,
            top_k=top_k,
            namespace=namespace,
            source_filter=source_filter
        )

        answer = self.generator.generate(
            question,
            matches,
            
        )

        return {
            "answer": answer,
            "sources": matches
        }

def ingest(
    self,
    source: str,
    namespace: Optional[str] = None,
    original_filename: Optional[str] = None,
    document_id: Optional[str] = None
) -> int:

    print(f"[1/4] Loading PDF(s) from: {source}")

    loader = PDFLoader(
        source,
        original_filename=original_filename,
        document_id=document_id
    )

    documents = loader.load()

    print(f"      -> loaded {len(documents)} page(s) of text")

    print("[2/4] Splitting into chunks...")

    chunks = self.splitter.split_documents(documents)

    print(f"      -> created {len(chunks)} chunk(s)")

    if not chunks:
        return 0

    print("[3/4] Generating embeddings...")

    texts = [chunk["text"] for chunk in chunks]
    embeddings = self.embedder.embed_documents(texts)

    print("[4/4] Upserting to Pinecone...")

    count = self.store.upsert(
        chunks,
        embeddings,
        namespace=namespace
    )

    print(f"      -> upserted {count} vector(s)")

    return count
