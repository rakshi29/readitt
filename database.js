import sqlite3 from 'sqlite3';

const db = new sqlite3.Database('./bookstore.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, username TEXT UNIQUE,
        email TEXT UNIQUE, phone TEXT UNIQUE, birthday TEXT, password_hash TEXT,
        referral_code TEXT UNIQUE, coupon_discount REAL DEFAULT 0, has_onboarded INTEGER DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, author TEXT, genre TEXT,
        price REAL, stock INTEGER, suspense_blurb TEXT, is_kids_friendly INTEGER DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, book_id INTEGER,
        quantity INTEGER, price_paid REAL, payment_method TEXT,
        tracking_status TEXT DEFAULT 'Ordered', timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS follows (
        user_id INTEGER, author TEXT, PRIMARY KEY(user_id, author)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS playlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, folder_name TEXT,
        book_id INTEGER, UNIQUE(user_id, folder_name, book_id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT, book_id INTEGER, username TEXT,
        rating INTEGER, comment TEXT
    )`);

    // Seed fallback samples ONLY if database is empty
    db.get("SELECT COUNT(*) as count FROM books", (err, row) => {
        if (row && row.count === 0) {
            const sampleBooks = [
                ['Harry Potter & the Sorcerer\'s Stone', 'J.K. Rowling', 'Fantasy', 19.99, 10, 'A boy learns he is a wizard on his 11th birthday and is invited to a magical boarding school.', 1],
                ['The Silent Patient', 'Alex Michaelides', 'Thriller', 15.99, 5, 'A famous painter shoots her husband five times and never speaks another word. A therapist tries to find out why.', 0],
                ['The Blue Umbrella', 'Ruskin Bond', 'Children', 6.99, 12, 'A young village girl trades her lucky leopard claw necklace for a beautiful blue umbrella.', 1]
            ];
            const stmt = db.prepare("INSERT INTO books (title, author, genre, price, stock, suspense_blurb, is_kids_friendly) VALUES (?, ?, ?, ?, ?, ?, ?)");
            sampleBooks.forEach(b => stmt.run(b[0], b[1], b[2], b[3], b[4], b[5], b[6]));
            stmt.finalize();
        }
    });
});

export default db;