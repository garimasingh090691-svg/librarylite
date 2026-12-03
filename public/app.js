async function loadBooks() {
  const res = await fetch('/api/books');
  const books = await res.json();
  const rows = books.map((b) => `
    <tr>
      <td>${b.id}</td>
      <td>${b.title}</td>
      <td>${b.author}</td>
      <td>${b.isbn}</td>
      <td>${b.year}</td>
      <td>${b.status === 'borrowed' ? 'Borrowed by ' + b.borrower : 'Available'}</td>
      <td>
        ${b.status === 'borrowed'
          ? `<button onclick="returnBook(${b.id})">Return</button>`
          : `<button onclick="borrowBook(${b.id})">Borrow</button>`}
      </td>
    </tr>`);
  document.getElementById('books').innerHTML = rows.join('');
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
