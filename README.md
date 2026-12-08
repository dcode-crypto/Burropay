# Cobros CoDi (Pey falso)

    python -m venv .venv
    source .venv/bin/activate      # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn app.main:app --reload  # abre http://127.0.0.1:8000/docs
    python -m pytest

Modo real: en .env pon PEY_API_KEY y PEY_MODO=real. Los cobros se guardan en cobros.db. Pendiente: webhook.
