function cell(value) {
  const td = document.createElement('td');
  td.textContent = value == null ? '' : String(value);
  return td;
}

function actionButton(label, handler) {
  const btn = document.createElement('button');
  btn.textContent = label;
  btn.addEventListener('click', handler);
  return btn;
}

async function loadBooks() {
  const res = await fetch('/api/books');
  const books = await res.json();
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
  await fetch(`/api/books/${id}/borrow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ borrower }),
  });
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
