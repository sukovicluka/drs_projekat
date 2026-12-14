#!/bin/sh
set -e

# Primena migracija i početnih podataka pre pokretanja servera
flask db upgrade
python seed.py

# Jedan worker sa više niti (potrebno zbog WebSocket-a u threading režimu)
exec gunicorn --worker-class gthread --workers 1 --threads 50 --bind 0.0.0.0:5000 wsgi:app
