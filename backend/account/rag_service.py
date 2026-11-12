"""
Backwards-compatibility shim. Core RAG architecture is located in the dedicated `rag/` app.
"""
from rag.retriever import RAGRetriever
from rag.generator import RAGGenerator

retrieve_context = RAGRetriever.retrieve
generate_rag_answer = RAGGenerator.generate
