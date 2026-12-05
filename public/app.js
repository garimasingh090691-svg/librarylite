function cell(value) {
  const td = document.createElement('td');
  td.textContent = value == null ? '' : String(value);
  return td;
}

function actionButton(label, handler) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = label;
  btn.addEventListener('click', handler);
  return btn;
}

function showLoadError(message) {
  const td = document.createElement('td');
  td.colSpan = 7;
  td.textContent = message;
  const tr = document.createElement('tr');
  tr.append(td);
  document.getElementById('books').replaceChildren(tr);
}

async function errorMessage(res) {
  try {
    const body = await res.json();
    const msg = body && (body.error || body.message);
    if (typeof msg === 'string' && msg) return msg;
  } catch (_) {}
  return `Request failed (${res.status})`;
}

async function loadBooks() {
  let books;
  try {
    const res = await fetch('/api/books');
    if (!res.ok) {
      showLoadError('Could not load books: ' + (await errorMessage(res)));
      return;
    }
    books = await res.json();
  } catch (_) {
    showLoadError('Could not load books. Please try again.');
    return;
  }
  if (!Array.isArray(books)) {
    showLoadError('Could not load books: unexpected response from server.');
    return;
  }
  const rows = books.map((b) => {
    const tr = document.createElement('tr');
    tr.append(cell(b.id), cell(b.title), cell(b.author), cell(b.isbn), cell(b.year));
    tr.append(cell(b.status === 'borrowed' ? 'Borrowed by ' + (b.borrower == null ? '' : b.borrower) : 'Available'));
    const actions = document.createElement('td');
    actions.append(
      b.status === 'borrowed'
        ? actionButton('Return', () => returnBook(b.id))
        : actionButton('Borrow', () => borrowBook(b.id))
    );
    tr.append(actions);
    return tr;
  });
  document.getElementById('books').replaceChildren(...rows);
}

async function borrowBook(id) {
  const borrower = prompt('Borrower name?');
  if (borrower == null) return;
  const trimmed = borrower.trim();
  if (!trimmed) {
    alert('Borrower name is required.');
    return;
  }
  try {
    const res = await fetch(`/api/books/${id}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ borrower: trimmed }),
    });
    if (!res.ok) {
      alert('Could not borrow book: ' + (await errorMessage(res)));
      return;
    }
  } catch (_) {
    alert('Could not borrow book. Please try again.');
    return;
  }
  loadBooks();
}

async function returnBook(id) {
  await fetch(`/api/books/${id}/return`, { method: 'POST' });
  loadBooks();
}

document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  await fetch('/api/books', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  e.target.reset();
  loadBooks();
});

loadBooks();
