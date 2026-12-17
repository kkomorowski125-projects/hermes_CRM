"""Podgląd Hermesa bez serwera: statyczne pliki z nagłówkiem no-store, żeby przeglądarka
zawsze brała najnowszy index.html (zwykły http.server pozwala jej trzymać starą wersję).
Użycie: python3 tools/podglad.py [port]   (domyślnie 8132)"""
import http.server, os, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8132
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = lambda *a, **k: NoCache(*a, directory=root, **k)
print(f'Hermes: http://localhost:{port}')
http.server.ThreadingHTTPServer(('', port), handler).serve_forever()
