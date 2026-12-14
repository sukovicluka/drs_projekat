# Pokretanje servera tokom razvoja: python run.py
# Kreiranje aplikacije je unutar main bloka jer procesi pokrenuti sa "spawn"
# ponovo učitavaju ovaj fajl, a ne smeju ponovo da pokreću server.

if __name__ == "__main__":
    import os

    from app import create_app
    from app.extensions import socketio

    app = create_app()
    socketio.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
        allow_unsafe_werkzeug=True,
    )
