import { parentPort, workerData } from 'worker_threads';
import sqlite3 from 'sqlite3';

const db = new sqlite3.Database('./bookstore.db');

db.serialize(() => {
    db.run("BEGIN IMMEDIATE TRANSACTION");

    // Extract the discountRate passed from the main thread
    const { userId, bookId, quantity, paymentMethod, discountRate } = workerData;

    db.get("SELECT stock, price, title FROM books WHERE id = ?", [bookId], (err, book) => {
        if (err || !book) {
            db.run("ROLLBACK");
            parentPort.postMessage({ success: false, error: "Book missing from catalog register." });
            return;
        }

        if (book.stock < quantity) {
            db.run("ROLLBACK");
            parentPort.postMessage({ success: false, error: `"${book.title}" went out of stock. Only ${book.stock} units remain.` });
            return;
        }

        db.run("UPDATE books SET stock = stock - ? WHERE id = ?", [quantity, bookId], (err) => {
            if (err) {
                db.run("ROLLBACK");
                parentPort.postMessage({ success: false, error: "Stock processing execution error." });
                return;
            }

            // Secure Backend Math: Apply the 10% or 15% coupon discount natively
            const rawTotal = book.price * quantity;
            const finalPricePaid = rawTotal - (rawTotal * (discountRate / 100));

            db.run("INSERT INTO orders (user_id, book_id, quantity, price_paid, payment_method) VALUES (?, ?, ?, ?, ?)", 
                [userId, bookId, quantity, finalPricePaid, paymentMethod], 
                function(err) {
                    if (err) {
                        db.run("ROLLBACK");
                        parentPort.postMessage({ success: false, error: "Invoice processing execution error." });
                    } else {
                        db.run("COMMIT");
                        parentPort.postMessage({ success: true, title: book.title });
                    }
                }
            );
        });
    });
});