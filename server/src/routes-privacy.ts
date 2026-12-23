// Publiczna polityka prywatności. Google wymaga jej adresu, zanim ekran zgody przejdzie w stan „In production”.
import type { FastifyInstance } from 'fastify';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const page = (contact: string) => {
  const who = contact ? `<a href="mailto:${esc(contact)}">${esc(contact)}</a>` : 'administratora, od którego masz dostęp do Hermesa';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Polityka prywatności · Hermes CRM</title>
<style>body{margin:0;background:#F6F6F4;color:#3D3F4C;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}main{max-width:680px;margin:0 auto;padding:48px 20px 72px}h1{color:#17181F;font:500 32px/1.2 Georgia,"Times New Roman",serif}h2{color:#17181F;font-size:18px;margin:32px 0 8px}ul{padding-left:20px}li{margin:6px 0}a{color:#4E54AA}</style></head><body><main>
<h1>Polityka prywatności</h1>
<p>Hermes CRM to narzędzie do prowadzenia sprzedaży. Ta strona opisuje, jakie dane przetwarza i co robi z danymi z konta Google.</p>
<h2>Jakie dane przechowujemy</h2>
<ul><li>Konto: imię i nazwisko, email i zaszyfrowane (nieodwracalnie) hasło.</li>
<li>Dane sprzedażowe wpisane przez zespół: firmy, kontakty, szanse, spotkania i notatki.</li>
<li>Dane z formularzy i z rezerwacji spotkań, które ktoś sam wysłał.</li>
<li>Ciasteczko sesji, potrzebne do logowania.</li></ul>
<h2>Dane z konta Google</h2>
<p>Połączenie konta jest dobrowolne. Hermes używa wtedy:</p>
<ul><li><b>Adresu email i podstawowych danych profilu</b> do logowania i rozpoznania konta.</li>
<li><b>Kalendarza</b> do pokazania zajętych godzin, zapisania w CRM spotkań z klientami oraz tworzenia i zmiany wydarzeń. Z pozostałych wydarzeń i z wydarzeń oznaczonych jako prywatne zapisujemy tylko godziny, bez nazw.</li>
<li><b>Gmaila</b> do wysyłania wiadomości, które napiszesz w Hermesie, i do zapisania w historii kontaktu korespondencji z klientami, czyli osobami i firmami z leadem, szansą albo projektem w CRM. Przy pozostałych wiadomościach sprawdzamy tylko nagłówki (między innymi nadawcę i odbiorców) i zapisujemy sam identyfikator. Załączników nie pobieramy.</li></ul>
<p>Spotkania i korespondencję zapisane w CRM widzi cały zespół Twojej firmy w Hermesie.</p>
<p>Korzystanie przez Hermes CRM z informacji otrzymanych z interfejsów API Google i ich przekazywanie innym aplikacjom jest zgodne z <a href="https://developers.google.com/terms/api-services-user-data-policy">zasadami dotyczącymi danych użytkownika w usługach Google API</a>, w tym z wymaganiami ograniczonego użycia (Limited Use). Nie sprzedajemy tych danych, nie używamy ich do reklam ani do trenowania ogólnych modeli AI.</p>
<h2>Komu przekazujemy dane</h2>
<ul><li>Dostawcy serwera, na którym działa Hermes.</li>
<li>Google, gdy połączysz konto.</li>
<li>Anthropic, jeśli administrator włączył asystenta AI: treść pytania i dane z CRM potrzebne do odpowiedzi.</li>
<li>Systemom, które administrator sam podłączył, na przykład przez webhooki.</li></ul>
<h2>Jak długo i jak bezpiecznie</h2>
<ul><li>Dane trzymamy, dopóki firma korzysta z Hermesa albo do ich usunięcia. W kopiach zapasowych mogą pozostać do czasu ich wygaśnięcia.</li>
<li>Tokeny dostępu do Google są w bazie zaszyfrowane.</li>
<li>Konto Google odłączysz w Profilu i ustawieniach. Hermes cofa wtedy dostęp i usuwa tokeny. Wpisy zapisane wcześniej w historii CRM zostają, a ich usunięcie wykona administrator. Dostęp cofniesz też na <a href="https://myaccount.google.com/connections">stronie konta Google</a>.</li></ul>
<h2>Twoje prawa i kontakt</h2>
<p>Możesz poprosić o dostęp do swoich danych, ich poprawienie, przeniesienie, ograniczenie przetwarzania lub usunięcie, wnieść sprzeciw oraz złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych. W sprawie danych napisz do: ${who}.</p>
</main></body></html>`;
};

export default async function privacyRoutes(app: FastifyInstance) {
  app.get('/prywatnosc', async (_req, reply) => reply.type('text/html; charset=utf-8').send(page(app.cfg.privacyContact)));
}
